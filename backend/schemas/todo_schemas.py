from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TagOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    created_at: datetime


class CommentCreate(BaseModel):
    text: str


class TodoDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    description: str | None = None
    estimated_hours: int | None = None
    difficulty: str | None = None


class TodoDetailCreate(BaseModel):
    description: str | None = None
    estimated_hours: int | None = None
    difficulty: str | None = None


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    avatar: str | None = None
    bio: str | None = None
    phone: str | None = None
    timezone: str | None = None


class ProfileCreate(BaseModel):
    avatar: str | None = None
    bio: str | None = None
    phone: str | None = None
    timezone: str | None = "Asia/Kolkata"


class TodoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    priority: int
    is_done: bool
    created_at: datetime
    detail: TodoDetailOut | None = None
    comments: list[CommentOut] = []
    tags: list[TagOut] = []


class TodoCreate(BaseModel):
    title: str
    priority: int = 1
    description: str | None = None
    estimated_hours: int | None = None
    difficulty: str | None = None
    tag_names: list[str] = []


class TagsAttach(BaseModel):
    tag_names: list[str]
