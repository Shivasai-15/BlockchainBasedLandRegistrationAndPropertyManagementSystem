import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env", override=False)


@dataclass(frozen=True)
class Settings:
    app_env: str = os.getenv("APP_ENV", "development")
    database_url: str = os.getenv(
        "DATABASE_URL", "postgresql+psycopg://land_registry:change-me-local-only@localhost:5432/land_registry"
    )
    jwt_secret_key: str = os.getenv("JWT_SECRET_KEY", "unsafe-development-secret-change-me")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "30"))
    document_encryption_key: str = os.getenv("DOCUMENT_ENCRYPTION_KEY", "")
    ipfs_api_url: str = os.getenv("IPFS_API_URL", "http://127.0.0.1:5001/api/v0")
    ipfs_timeout_seconds: float = float(os.getenv("IPFS_TIMEOUT_SECONDS", "20"))
    document_max_size_bytes: int = int(os.getenv("DOCUMENT_MAX_SIZE_BYTES", str(10 * 1024 * 1024)))
    public_app_url: str = os.getenv("PUBLIC_APP_URL", "http://localhost:5173")
    blockchain_rpc_url: str = os.getenv("BLOCKCHAIN_RPC_URL", "http://127.0.0.1:8545")
    blockchain_chain_id: int = int(os.getenv("BLOCKCHAIN_CHAIN_ID", "31337"))
    blockchain_contract_address: str = os.getenv("BLOCKCHAIN_CONTRACT_ADDRESS", "")
    blockchain_private_key: str = os.getenv("BLOCKCHAIN_PRIVATE_KEY", "")
    blockchain_abi_path: str = os.getenv("BLOCKCHAIN_ABI_PATH", "")
    blockchain_request_timeout_seconds: float = float(
        os.getenv("BLOCKCHAIN_REQUEST_TIMEOUT_SECONDS", "10")
    )
    blockchain_receipt_timeout_seconds: float = float(
        os.getenv("BLOCKCHAIN_RECEIPT_TIMEOUT_SECONDS", "30")
    )
    cors_origins: tuple[str, ...] = tuple(
        origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    )


settings = Settings()
