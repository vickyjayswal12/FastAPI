"""Run once to create SQLAlchemy ORM tables: python -m database.init_db"""

from database.orm import Base, engine
from database import models  # noqa: F401 — register all models on Base.metadata


def init_db():
    Base.metadata.create_all(bind=engine)
    print("SQLAlchemy ORM tables created.")


if __name__ == "__main__":
    init_db()
