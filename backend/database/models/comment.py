from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.orm import Base

if TYPE_CHECKING:
    from database.models.todo import Todo


class Comment(Base):
    """One-to-Many with Todo."""

    __tablename__ = "comments"

    id: Mapped[int] = mapped_column(primary_key=True)
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    todo_id: Mapped[int] = mapped_column(ForeignKey("todos_orm.id"))

    todo: Mapped["Todo"] = relationship(back_populates="comments")
