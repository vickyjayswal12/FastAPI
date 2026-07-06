from sqlalchemy import Column, ForeignKey, Table

from database.orm import Base

todo_tags = Table(
    "todo_tags",
    Base.metadata,
    Column("todo_id", ForeignKey("todos_orm.id"), primary_key=True),
    Column("tag_id", ForeignKey("tags.id"), primary_key=True),
)
