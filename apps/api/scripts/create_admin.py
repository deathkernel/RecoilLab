"""Create the first RecoilLab administrator using a locally entered password.

Run from apps/api after applying migrations:
    python scripts/create_admin.py
"""
from getpass import getpass
from pathlib import Path
import re
import sys

API_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(API_ROOT))

from sqlalchemy import select  # noqa: E402

from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.entities import AdminUser  # noqa: E402


def main() -> None:
    email = input("Administrator email: ").strip().lower()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise SystemExit("Enter a valid email address.")

    full_name = input("Administrator display name: ").strip()
    if len(full_name) < 2:
        raise SystemExit("Display name must contain at least two characters.")

    password = getpass("Password (minimum 12 characters): ")
    confirmation = getpass("Confirm password: ")
    if len(password) < 12:
        raise SystemExit("Password must contain at least 12 characters.")
    if password != confirmation:
        raise SystemExit("Passwords do not match.")

    with SessionLocal.begin() as session:
        existing_admin = session.scalar(select(AdminUser.id).where(AdminUser.role == "admin").limit(1))
        if existing_admin is not None:
            raise SystemExit("An administrator already exists. Bootstrap is disabled after first setup.")
        if session.scalar(select(AdminUser.id).where(AdminUser.email == email)) is not None:
            raise SystemExit("An account with that email already exists.")

        session.add(
            AdminUser(
                email=email,
                full_name=full_name,
                password_hash=hash_password(password),
                role="admin",
                is_active=True,
            )
        )

    print("Administrator created successfully.")
    print("Admin authentication API: POST /api/v1/admin/auth/login")
    print("The web-based admin sign-in/dashboard has not been implemented yet.")
    print("Keep the password private; it is never written to the repository.")


if __name__ == "__main__":
    main()
