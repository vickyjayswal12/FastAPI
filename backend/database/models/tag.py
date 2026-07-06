from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database.orm import Base
from database.models.todo_tags import todo_tags

if TYPE_CHECKING:
    from database.models.todo import Todo


class Tag(Base):
    """Many-to-Many with Todo."""

    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(50), unique=True)

    todos: Mapped[list["Todo"]] = relationship(
        secondary=todo_tags,
        back_populates="tags",
    )
