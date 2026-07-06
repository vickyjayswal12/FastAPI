from pydantic import BaseModel
from fastapi import Request, Response, status
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import joinedload

from database.models.todo import Todo
from database.models.todoDeatails import TodoDetail
from fastapi import Response, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload, selectinload

from database.models.comment import Comment
from database.models.profile import Profile
from database.models.tag import Tag
from database.models.user import User
from database.orm import SessionLocal
from schemas.todo_schemas import (
    CommentCreate,
    CommentOut,
    ProfileCreate,
    ProfileOut,
    TagOut,
    TagsAttach,
    TodoCreate,
    TodoDetailCreate,
    TodoOut,
)
from utils.logger import logger
def _get_db() -> Session:
    return SessionLocal()


def _todo_dict(todo: Todo) -> dict:
    return TodoOut.model_validate(todo).model_dump()


def _profile_dict(profile: Profile) -> dict:
    return ProfileOut.model_validate(profile).model_dump()


def _comment_dict(comment: Comment) -> dict:
    return CommentOut.model_validate(comment).model_dump()


class item(BaseModel):
    task: str
    priority: int
    description: str | None = None


class ToDo(BaseModel):
    item: item


def _get_db():
    return SessionLocal()



def _todo_to_row(todo: Todo) -> dict:
    """Map ORM model to legacy API shape (task, description)."""
    return {
        "id": todo.id,
        "task": todo.title,
        "priority": todo.priority,
        "description": todo.detail.description if todo.detail else None,
    }


async def getToDos(request: Request, response: Response):
    db = _get_db()
    try:
        user_id = request.state.user["id"]
        todos = (
            db.query(Todo)
            .options(joinedload(Todo.detail))
            .filter(Todo.user_id == user_id)
            .order_by(Todo.id.desc())
            .all()
        )
        response.status_code = status.HTTP_200_OK
        return {"data": [_todo_to_row(todo) for todo in todos]}
    except SQLAlchemyError as e:
        logger.error("getToDos error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def addToDo(ToDo: ToDo, request: Request, response: Response):
    db = _get_db()
    try:
        print("request :", dir(request))
        print("body :", await request.body())
        # print("bodyin json :", await request.json())
        print("headers :", request.headers)
        print("query :", request.query_params)
        print("path :", request.url.path)
        print("method :", request.method)
        print("cookies :", request.cookies)
        # print("files :", request.files)
        # print("form :", request.form)
        print("json :", await request.json())
        user_id = request.state.user["id"]
        todo = Todo(
            title=ToDo.item.task,
            priority=ToDo.item.priority,
            user_id=user_id,
        )
        if ToDo.item.description:
            todo.detail = TodoDetail(description=ToDo.item.description)

        db.add(todo)
        db.commit()
        db.refresh(todo)
        logger.info("Created todo id: %s", todo.id)
        response.status_code = status.HTTP_201_CREATED
        return {"id": todo.id, "item": ToDo.item}
    except IntegrityError:
        db.rollback()
        response.status_code = status.HTTP_409_CONFLICT
        return {"error": "ToDo with this id already exists"}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("addToDo error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def getToDoById(id: int, response: Response):
    db = _get_db()
    try:
        todo = (
            db.query(Todo)
            .options(joinedload(Todo.detail))
            .filter(Todo.id == id)
            .first()
        )
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "ToDo not found"}

        response.status_code = status.HTTP_200_OK
        return _todo_to_row(todo)
    except SQLAlchemyError as e:
        logger.error("getToDoById error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def updateToDoById(id: int, ToDo: ToDo, response: Response):
    db = _get_db()
    try:
        todo = (
            db.query(Todo)
            .options(joinedload(Todo.detail))
            .filter(Todo.id == id)
            .first()
        )
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "ToDo not found"}

        todo.title = ToDo.item.task
        todo.priority = ToDo.item.priority

        if ToDo.item.description:
            if not todo.detail:
                todo.detail = TodoDetail()
            todo.detail.description = ToDo.item.description
        elif todo.detail:
            todo.detail.description = None

        db.commit()
        db.refresh(todo)
        response.status_code = status.HTTP_200_OK
        return {"id": id, "item": ToDo.item}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("updateToDoById error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def deleteToDoById(id: int, response: Response):
    db = _get_db()
    try:
        todo = db.get(Todo, id)
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "ToDo not found"}

        db.delete(todo)
        db.commit()
        response.status_code = status.HTTP_200_OK
        return {"message": "ToDo deleted successfully"}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("deleteToDoById error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def createUserProfile(user_id: int, payload: ProfileCreate, response: Response):
    db = _get_db()
    try:
        user = db.get(User, user_id)
        if not user:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "User not found"}
        if user.profile:
            
            response.status_code = status.HTTP_409_CONFLICT
            return {"error": "Profile already exists"}

        user.profile = Profile(
            avatar=payload.avatar,
            bio=payload.bio,
            phone=payload.phone,
            timezone=payload.timezone,
        )
        db.commit()
        db.refresh(user.profile)
        response.status_code = status.HTTP_201_CREATED
        return {"data": _profile_dict(user.profile)}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("createUserProfile error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def getUserProfile(user_id: int, response: Response):
    db = _get_db()
    try:
        user = (
            db.query(User)
            .options(joinedload(User.profile))
            .filter(User.id == user_id)
            .first()
        )
        if not user or not user.profile:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Profile not found"}

        response.status_code = status.HTTP_200_OK
        return {"data": user.profile}
    except SQLAlchemyError as e:
        logger.error("getUserProfile error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def getOrmTodos(user_id: int, response: Response):
    db = _get_db()
    try:
        user = (
            db.query(User)
            .options(
                selectinload(User.todos).selectinload(Todo.tags),
                selectinload(User.todos).selectinload(Todo.comments),
                selectinload(User.todos).joinedload(Todo.detail),
            )
            .filter(User.id == user_id)
            .first()
        )
        if not user:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "User not found"}

        response.status_code = status.HTTP_200_OK
        return {"data": [_todo_dict(todo) for todo in user.todos]}
    except SQLAlchemyError as e:
        logger.error("getOrmTodos error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def addOrmTodo(user_id: int, payload: TodoCreate, response: Response, request: Request):
    db = _get_db()
    try:
        print("request :", request)
        user = db.get(User, user_id)
        if not user:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "User not found"}

        todo = Todo(title=payload.title, priority=payload.priority, user_id=user.id)

        if payload.description or payload.estimated_hours or payload.difficulty:
            todo.detail = TodoDetail(
                description=payload.description,
                estimated_hours=payload.estimated_hours,
                difficulty=payload.difficulty,
            )

        for name in payload.tag_names:
            tag = db.query(Tag).filter(Tag.name == name).first()
            if not tag:
                tag = Tag(name=name)
                db.add(tag)
            if tag not in todo.tags:
                todo.tags.append(tag)

        db.add(todo)
        db.commit()
        db.refresh(todo)
        response.status_code = status.HTTP_201_CREATED
        return {"data": _todo_dict(todo)}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("addOrmTodo error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def getOrmTodoById(id: int, response: Response):
    db = _get_db()
    try:
        todo = (
            db.query(Todo)
            .options(
                joinedload(Todo.user),
                joinedload(Todo.detail),
                selectinload(Todo.comments),
                selectinload(Todo.tags),
            )
            .filter(Todo.id == id)
            .first()
        )
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Todo not found"}

        response.status_code = status.HTTP_200_OK
        return {"data": _todo_dict(todo)}
    except SQLAlchemyError as e:
        logger.error("getOrmTodoById error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def updateOrmTodoById(id: int, payload: TodoCreate, response: Response):
    db = _get_db()
    try:
        todo = db.get(Todo, id)
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Todo not found"}

        todo.title = payload.title
        todo.priority = payload.priority

        if payload.description or payload.estimated_hours or payload.difficulty:
            if not todo.detail:
                todo.detail = TodoDetail()
            todo.detail.description = payload.description
            todo.detail.estimated_hours = payload.estimated_hours
            todo.detail.difficulty = payload.difficulty

        db.commit()
        db.refresh(todo)
        response.status_code = status.HTTP_200_OK
        return {"data": _todo_dict(todo)}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("updateOrmTodoById error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def deleteOrmTodoById(id: int, response: Response):
    db = _get_db()
    try:
        todo = db.get(Todo, id)
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Todo not found"}

        db.delete(todo)
        db.commit()
        response.status_code = status.HTTP_200_OK
        return {"message": "Todo deleted successfully"}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("deleteOrmTodoById error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def addOrmTodoDetail(id: int, payload: TodoDetailCreate, response: Response):
    db = _get_db()
    try:
        todo = db.get(Todo, id)
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Todo not found"}
        if todo.detail:
            response.status_code = status.HTTP_409_CONFLICT
            return {"error": "Detail already exists"}

        todo.detail = TodoDetail(
            description=payload.description,
            estimated_hours=payload.estimated_hours,
            difficulty=payload.difficulty,
        )
        db.commit()
        db.refresh(todo)
        response.status_code = status.HTTP_201_CREATED
        return {"data": _todo_dict(todo)}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("addOrmTodoDetail error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def addOrmComment(id: int, payload: CommentCreate, response: Response):
    db = _get_db()
    try:
        todo = db.get(Todo, id)
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Todo not found"}

        comment = Comment(text=payload.text, todo_id=todo.id)
        db.add(comment)
        db.commit()
        db.refresh(comment)
        response.status_code = status.HTTP_201_CREATED
        return {"data": _comment_dict(comment)}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("addOrmComment error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def addOrmTags(id: int, payload: TagsAttach, response: Response):
    db = _get_db()
    try:
        todo = db.get(Todo, id)
        if not todo:
            response.status_code = status.HTTP_404_NOT_FOUND
            return {"error": "Todo not found"}

        for name in payload.tag_names:
            tag = db.query(Tag).filter(Tag.name == name).first()
            if not tag:
                tag = Tag(name=name)
                db.add(tag)
            if tag not in todo.tags:
                todo.tags.append(tag)

        db.commit()
        db.refresh(todo)
        response.status_code = status.HTTP_200_OK
        return {"data": _todo_dict(todo)}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error("addOrmTags error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()


async def getOrmTags(response: Response):
    db = _get_db()
    try:
        tags = db.query(Tag).order_by(Tag.name).all()
        response.status_code = status.HTTP_200_OK
        return {"data": [TagOut.model_validate(tag).model_dump() for tag in tags]}
    except SQLAlchemyError as e:
        logger.error("getOrmTags error: %s", e)
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return {"error": str(e)}
    finally:
        db.close()

