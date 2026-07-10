from fastapi import APIRouter, Depends

from controllers.aiController import generateTodoFromHint
from middleware.auth import AuthorizationWithAuthentication

router = APIRouter(dependencies=[Depends(AuthorizationWithAuthentication)])

router.post("/ai/generate-todo")(generateTodoFromHint)
