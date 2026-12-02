from sqlalchemy.orm import Session

from app.modules.firearms.repository import FirearmRepository


class FirearmService:
    def __init__(self, db: Session) -> None:
        self.repository = FirearmRepository(db)

    def list_firearms(self, **filters):
        return self.repository.list_published(**filters)

    def get_firearm(self, slug: str):
        return self.repository.get_published_by_slug(slug)
