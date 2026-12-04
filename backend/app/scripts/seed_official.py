import argparse
import os

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db import SessionLocal, create_tables
from app.models import User, UserRole


def main() -> None:
    parser = argparse.ArgumentParser(description="Create a development government-official account.")
    parser.add_argument("--name", required=True)
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    args = parser.parse_args()
    if settings.app_env != "development" or os.getenv("ALLOW_DEV_SEED") != "true":
        raise SystemExit("Seeding is allowed only with APP_ENV=development and ALLOW_DEV_SEED=true.")
    create_tables()
    with SessionLocal() as database:
        email = args.email.strip().lower()
        if database.scalar(select(User).where(User.email == email)):
            raise SystemExit("An account with this email already exists.")
        database.add(
            User(
                full_name=args.name.strip(),
                email=email,
                password_hash=hash_password(args.password),
                role=UserRole.GOVERNMENT,
            )
        )
        database.commit()
    print(f"Development official created for {email}.")


if __name__ == "__main__":
    main()
