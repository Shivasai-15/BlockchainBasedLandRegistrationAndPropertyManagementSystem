import os
from pathlib import Path

test_database = Path(__file__).parent / "test_auth.db"
if test_database.exists():
    test_database.unlink()
os.environ["DATABASE_URL"] = f"sqlite+pysqlite:///{test_database.as_posix()}"
os.environ["JWT_SECRET_KEY"] = "test-secret-at-least-thirty-two-bytes-long"
os.environ["DOCUMENT_ENCRYPTION_KEY"] = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="

import pytest
from fastapi.testclient import TestClient

from app.db import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def reset_database() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if test_database.exists():
        test_database.unlink()


@pytest.fixture
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client
