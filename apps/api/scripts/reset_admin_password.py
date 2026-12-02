"""Reset an existing RecoilLab administrator password locally.

Run from apps/api:
    python scripts/reset_admin_password.py

The new password is entered with terminal echo disabled and is never printed.
"""
from getpass import getpass
from pathlib import Path
import re
import sys

API_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(API_ROOT))

from sqlalchemy import func, select  # noqa: E402

from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.entities import AdminUser  # noqa: E402


def main() -> None:
    email = input("Administrator email: ").strip().lower()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise SystemExit("Enter a valid email address.")

    new_password = getpass("New password (minimum 12 characters): ")
    confirmation = getpass("Confirm new password: ")
    if len(new_password) < 12:
        raise SystemExit("Password must contain at least 12 characters.")
    if new_password != confirmation:
        raise SystemExit("Passwords do not match.")

    with SessionLocal.begin() as session:
        admin = session.scalar(
            select(AdminUser).where(
                func.lower(AdminUser.email) == email,
                AdminUser.role == "admin",
            )
        )
        if admin is None:
            raise SystemExit(
                "No administrator with that email was found. "
                "Check the email or run scripts/create_admin.py if no admin exists."
            )
        if not admin.is_active:
            raise SystemExit("This administrator account is inactive. Ask an editor to restore access.")

        admin.password_hash = hash_password(new_password)

    print("Administrator password updated successfully.")
    print("The new password was not printed or stored in the repository.")


if __name__ == "__main__":
    main()
