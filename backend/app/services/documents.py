import base64
import binascii
import hashlib
import hmac
import re
from os import urandom
from pathlib import PurePosixPath

import httpx
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.core.config import settings

MAX_DOCUMENT_SIZE = 10 * 1024 * 1024
_FILE_SIGNATURES = {
    ".pdf": ("application/pdf", lambda data: data.startswith(b"%PDF-")),
    ".jpg": ("image/jpeg", lambda data: data.startswith(b"\xff\xd8\xff")),
    ".jpeg": ("image/jpeg", lambda data: data.startswith(b"\xff\xd8\xff")),
    ".png": ("image/png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
}


class DocumentValidationError(ValueError):
    pass


class EncryptionConfigurationError(RuntimeError):
    pass


class DocumentIntegrityError(RuntimeError):
    pass


class IPFSServiceError(RuntimeError):
    pass


def validate_document(filename: str, content_type: str | None, data: bytes) -> tuple[str, str]:
    cleaned_filename = filename.replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not cleaned_filename or len(cleaned_filename) > 255 or any(ord(char) < 32 for char in cleaned_filename):
        raise DocumentValidationError("Provide a valid filename of 255 characters or fewer")
    if not data:
        raise DocumentValidationError("The uploaded document is empty")
    if len(data) > min(MAX_DOCUMENT_SIZE, settings.document_max_size_bytes):
        raise DocumentValidationError("Document exceeds the configured upload limit")

    extension = PurePosixPath(cleaned_filename).suffix.lower()
    signature = _FILE_SIGNATURES.get(extension)
    if signature is None:
        raise DocumentValidationError("Only PDF, JPEG, and PNG documents are allowed")
    expected_type, matches_signature = signature
    if content_type not in {None, "", "application/octet-stream", expected_type}:
        raise DocumentValidationError("The file type does not match its filename")
    if not matches_signature(data):
        raise DocumentValidationError("The file contents do not match the declared file type")
    return cleaned_filename, expected_type


def encryption_key() -> bytes:
    encoded_key = settings.document_encryption_key
    try:
        key = base64.b64decode(encoded_key, validate=True)
    except (binascii.Error, ValueError):
        raise EncryptionConfigurationError(
            "DOCUMENT_ENCRYPTION_KEY must be a base64-encoded 32-byte key"
        ) from None
    if len(key) != 32:
        raise EncryptionConfigurationError(
            "DOCUMENT_ENCRYPTION_KEY must be a base64-encoded 32-byte key"
        )
    return key


def encrypt_document(data: bytes, key: bytes) -> bytes:
    initialization_vector = urandom(12)
    return initialization_vector + AESGCM(key).encrypt(initialization_vector, data, None)


def decrypt_document(encrypted_data: bytes, key: bytes) -> bytes:
    if len(encrypted_data) < 28:
        raise DocumentIntegrityError("Encrypted document is truncated")
    initialization_vector, ciphertext = encrypted_data[:12], encrypted_data[12:]
    try:
        return AESGCM(key).decrypt(initialization_vector, ciphertext, None)
    except InvalidTag:
        raise DocumentIntegrityError("Encrypted document failed authentication") from None


def encrypted_hash(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def verify_encrypted_hash(data: bytes, expected_hash: str) -> bool:
    return hmac.compare_digest(encrypted_hash(data), expected_hash)


def upload_to_ipfs(encrypted_data: bytes) -> str:
    try:
        with httpx.Client(timeout=settings.ipfs_timeout_seconds) as client:
            response = client.post(
                f"{settings.ipfs_api_url.rstrip('/')}/add",
                params={"pin": "true", "wrap-with-directory": "false"},
                files={"file": ("document.enc", encrypted_data, "application/octet-stream")},
            )
            response.raise_for_status()
            result = response.json()
    except (httpx.HTTPError, ValueError) as error:
        raise IPFSServiceError("Unable to upload the encrypted document to IPFS") from error

    cid = result.get("Hash") if isinstance(result, dict) else None
    if not isinstance(cid, str) or not (
        re.fullmatch(r"Qm[1-9A-HJ-NP-Za-km-z]{44}", cid) is not None
        or re.fullmatch(r"b[a-z2-7]{10,127}", cid) is not None
    ):
        raise IPFSServiceError("IPFS did not return a valid content identifier")
    return cid


def fetch_from_ipfs(cid: str) -> bytes:
    maximum_encrypted_size = min(MAX_DOCUMENT_SIZE, settings.document_max_size_bytes) + 28
    try:
        with httpx.Client(timeout=settings.ipfs_timeout_seconds) as client, client.stream(
            "POST",
            f"{settings.ipfs_api_url.rstrip('/')}/cat",
            params={"arg": cid},
        ) as response:
            response.raise_for_status()
            encrypted_data = bytearray()
            for chunk in response.iter_bytes():
                encrypted_data.extend(chunk)
                if len(encrypted_data) > maximum_encrypted_size:
                    raise IPFSServiceError("Retrieved document exceeds the configured upload limit")
            return bytes(encrypted_data)
    except httpx.HTTPError as error:
        raise IPFSServiceError("Unable to retrieve the encrypted document from IPFS") from error
