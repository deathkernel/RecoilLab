from sqlalchemy.orm import Session

from app.modules.firearms.repository import FirearmRepository


class FirearmService:
    def __init__(self, db: Session) -> None:
        self.repository = FirearmRepository(db)

    def list_firearms(self):
        return self.repository.list_public_identity_records()
