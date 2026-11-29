from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.firearms.models import Firearm


class FirearmRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_public_identity_records(self, limit: int = 50) -> list[Firearm]:
        # Publication state and editorial review are introduced with the content workflow.
        statement = select(Firearm).order_by(Firearm.name.asc()).limit(limit)
        return list(self.db.scalars(statement).all())
