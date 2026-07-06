from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.orm import Base
from database.models.todo_tags import todo_tags

if TYPE_CHECKING:
    from database.models.comment import Comment
    from database.models.tag import Tag
    from database.models.todoDeatails import TodoDetail
    from database.models.user import User


class Todo(Base):
    """ORM todos — separate from legacy `todos` table used by raw SQL API."""

    __tablename__ = "todos_orm"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    priority: Mapped[int] = mapped_column(Integer, default=1)
    is_done: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))

    user: Mapped["User"] = relationship(back_populates="todos")
    detail: Mapped[Optional["TodoDetail"]] = relationship(
        back_populates="todo",
        uselist=False,
        cascade="all, delete-orphan",
    )
    comments: Mapped[list["Comment"]] = relationship(
        back_populates="todo",
        cascade="all, delete-orphan",
    )
    tags: Mapped[list["Tag"]] = relationship(
        secondary=todo_tags,
        back_populates="todos",
    )
