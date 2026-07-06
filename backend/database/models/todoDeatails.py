from typing import TYPE_CHECKING, Optional

from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.orm import Base

if TYPE_CHECKING:
    from database.models.todo import Todo


class TodoDetail(Base):
    """One-to-One with Todo."""

    __tablename__ = "todo_details"

    id: Mapped[int] = mapped_column(primary_key=True)
    description: Mapped[Optional[str]] = mapped_column(Text)
    estimated_hours: Mapped[Optional[int]] = mapped_column(Integer)
    difficulty: Mapped[Optional[str]] = mapped_column(String(50))
    todo_id: Mapped[int] = mapped_column(ForeignKey("todos_orm.id"), unique=True)

    todo: Mapped["Todo"] = relationship(back_populates="detail")
