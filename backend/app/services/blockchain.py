import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path

from eth_account.signers.local import LocalAccount
from requests import RequestException
from web3 import Web3
from web3.contract.contract import ContractFunction
from web3.exceptions import TimeExhausted, TransactionNotFound, Web3Exception

from app.core.config import Settings, settings


class BlockchainError(RuntimeError):
    pass


class BlockchainConfigurationError(BlockchainError):
    pass


class BlockchainUnavailable(BlockchainError):
    pass


class BlockchainBroadcastUncertain(BlockchainError):
    pass


@dataclass(frozen=True)
class SignedTransaction:
    transaction_hash: str
    raw_transaction: bytes


@dataclass(frozen=True)
class TransactionReceipt:
    successful: bool
    block_number: int


class BlockchainClient:
    def __init__(self, config: Settings = settings) -> None:
        if not config.blockchain_private_key or not config.blockchain_contract_address:
            raise BlockchainConfigurationError(
                "Configure BLOCKCHAIN_PRIVATE_KEY and BLOCKCHAIN_CONTRACT_ADDRESS"
            )
        try:
            self.w3 = Web3(
                Web3.HTTPProvider(
                    config.blockchain_rpc_url,
                    request_kwargs={"timeout": config.blockchain_request_timeout_seconds},
                )
            )
            self.account: LocalAccount = self.w3.eth.account.from_key(config.blockchain_private_key)
            self.contract_address = Web3.to_checksum_address(config.blockchain_contract_address)
            artifact_path = (
                Path(config.blockchain_abi_path)
                if config.blockchain_abi_path
                else Path(__file__).resolve().parents[3]
                / "blockchain"
                / "artifacts"
                / "contracts"
                / "PropertyRegistry.sol"
                / "PropertyRegistry.json"
            )
            if not artifact_path.is_absolute():
                artifact_path = Path(__file__).resolve().parents[3] / artifact_path
            artifact = json.loads(artifact_path.read_text(encoding="utf-8"))
            abi = artifact.get("abi")
            if not isinstance(abi, list):
                raise TypeError("Contract artifact does not contain an ABI")
            if not self.w3.is_connected():
                raise BlockchainUnavailable("Unable to connect to the configured blockchain RPC")
            if self.w3.eth.chain_id != config.blockchain_chain_id:
                raise BlockchainConfigurationError(
                    "The blockchain RPC chain ID does not match BLOCKCHAIN_CHAIN_ID"
                )
            self.contract = self.w3.eth.contract(address=self.contract_address, abi=abi)
            if not self.contract.functions.isRegistrar(self.account.address).call():
                raise BlockchainConfigurationError(
                    "The configured blockchain signer is not an authorized contract registrar"
                )
        except BlockchainError:
            raise
        except (
            OSError,
            TypeError,
            ValueError,
            RequestException,
            Web3Exception,
            json.JSONDecodeError,
        ) as error:
            raise BlockchainUnavailable(
                "Unable to initialize the configured blockchain connection"
            ) from error

    @property
    def signer_address(self) -> str:
        return self.account.address

    def register_property(
        self, property_reference: bytes, owner_reference: bytes, document_hash: bytes
    ) -> ContractFunction:
        return self.contract.functions.registerProperty(
            property_reference, owner_reference, document_hash
        )

    def transfer_ownership(self, property_reference: bytes, owner_reference: bytes) -> ContractFunction:
        return self.contract.functions.transferOwnership(property_reference, owner_reference)

    def update_document_hash(self, property_reference: bytes, document_hash: bytes) -> ContractFunction:
        return self.contract.functions.updateDocumentHash(property_reference, document_hash)

    def verify_property(self, property_reference: bytes) -> tuple[bool, bytes, bytes]:
        try:
            registered, owner_reference, document_hash = self.contract.functions.verifyProperty(
                property_reference
            ).call()
            return registered, owner_reference, document_hash
        except (RequestException, Web3Exception, ValueError) as error:
            raise BlockchainUnavailable("Unable to verify property on the blockchain") from error

    def property_history(self, property_reference: bytes) -> list[bytes]:
        try:
            return list(self.contract.functions.getPropertyHistory(property_reference).call())
        except (RequestException, Web3Exception, ValueError) as error:
            raise BlockchainUnavailable("Unable to retrieve property history from the blockchain") from error

    def prepare_transaction(self, function: ContractFunction) -> SignedTransaction:
        try:
            transaction = function.build_transaction(
                {
                    "from": self.account.address,
                    "nonce": self.w3.eth.get_transaction_count(self.account.address, "pending"),
                    "chainId": self.w3.eth.chain_id,
                    "gasPrice": self.w3.eth.gas_price,
                    "gas": function.estimate_gas({"from": self.account.address}) * 120 // 100,
                }
            )
            signed = self.account.sign_transaction(transaction)
            raw_transaction = bytes(signed.raw_transaction)
            transaction_hash = Web3.to_hex(Web3.keccak(raw_transaction))
            return SignedTransaction(transaction_hash, raw_transaction)
        except (RequestException, Web3Exception, ValueError) as error:
            raise BlockchainUnavailable("Unable to prepare a blockchain transaction") from error

    def broadcast_transaction(self, signed_transaction: SignedTransaction) -> None:
        try:
            returned_hash = Web3.to_hex(
                self.w3.eth.send_raw_transaction(signed_transaction.raw_transaction)
            )
            if returned_hash != signed_transaction.transaction_hash:
                raise BlockchainBroadcastUncertain(
                    "The blockchain returned a different transaction hash than expected"
                )
        except BlockchainBroadcastUncertain:
            raise
        except (RequestException, Web3Exception, ValueError) as error:
            try:
                self.w3.eth.get_transaction(signed_transaction.transaction_hash)
            except TransactionNotFound:
                raise BlockchainBroadcastUncertain(
                    "The transaction broadcast outcome is not yet known"
                ) from error
            except (RequestException, Web3Exception, ValueError) as lookup_error:
                raise BlockchainBroadcastUncertain(
                    "The transaction broadcast outcome is not yet known"
                ) from lookup_error

    def wait_for_receipt(self, transaction_hash: str, timeout_seconds: float) -> TransactionReceipt | None:
        try:
            receipt = self.w3.eth.wait_for_transaction_receipt(
                transaction_hash, timeout=timeout_seconds
            )
        except (TimeExhausted, TransactionNotFound):
            return None
        except (RequestException, Web3Exception, ValueError) as error:
            raise BlockchainUnavailable("Unable to retrieve the blockchain transaction receipt") from error
        return TransactionReceipt(
            successful=bool(receipt["status"]),
            block_number=int(receipt["blockNumber"]),
        )


def opaque_reference(kind: str, identifier: str) -> bytes:
    return Web3.keccak(text=f"land-registry:{kind}:v1:{identifier}")


def document_manifest_hash(document_hashes: list[str]) -> bytes:
    if not document_hashes:
        raise ValueError("At least one encrypted document is required")
    if any(re.fullmatch(r"[0-9a-fA-F]{64}", value) is None for value in document_hashes):
        raise ValueError("Encrypted document hashes must be valid hexadecimal SHA-256 values")
    try:
        normalized_hashes = sorted(bytes.fromhex(value) for value in document_hashes)
    except ValueError as error:
        raise ValueError("Encrypted document hashes must be valid hexadecimal SHA-256 values") from error
    if any(len(value) != 32 for value in normalized_hashes):
        raise ValueError("Encrypted document hashes must be valid hexadecimal SHA-256 values")
    digest = hashlib.sha256(
        b"land-registry:encrypted-document-manifest:v1\0" + b"".join(normalized_hashes)
    ).digest()
    return digest
