from fastapi import APIRouter, Depends
from controllers.toDoController2 import (getToDos, addToDo, getToDoById, updateToDoById, deleteToDoById, createUserProfile, getUserProfile, getOrmTodos, addOrmTodo, getOrmTodoById, updateOrmTodoById, deleteOrmTodoById, addOrmTodoDetail, addOrmComment, addOrmTags, getOrmTags, createUserProfile)
from middleware.auth import (authenticate, Authorization,AuthorizationWithAuthentication)

# router = APIRouter(dependencies=[Depends(authenticate), Depends(Authorization)])
router = APIRouter(dependencies=[Depends(AuthorizationWithAuthentication)])

router.get('/todos')(getToDos)

router.post('/todos')(addToDo)

router.get('/todo')(getToDoById)
router.put('/todos/{id}')(updateToDoById)
router.delete('/todos/{id}')(deleteToDoById)

# One-to-One: User -> Profile
router.post("/orm/users/{user_id}/profile")(createUserProfile)
router.get("/orm/users/{user_id}/profile")(getUserProfile)

# One-to-Many / Many-to-One: User <-> Todo
router.get("/orm/users/{user_id}/todos")(getOrmTodos)
router.post("/orm/users/{user_id}/todos")(addOrmTodo)

# Todo CRUD (same style as toDoRoutes)
router.get("/orm/todo")(getOrmTodoById)
router.put("/orm/todos/{id}")(updateOrmTodoById)
router.delete("/orm/todos/{id}")(deleteOrmTodoById)

# One-to-One: Todo -> Detail
router.post("/orm/todos/{id}/detail")(addOrmTodoDetail)

# One-to-Many: Todo -> Comments
router.post("/orm/todos/{id}/comments")(addOrmComment)

# Many-to-Many: Todo <-> Tags
router.post("/orm/todos/{id}/tags")(addOrmTags)
router.get("/orm/tags")(getOrmTags)

#if i want to protect only some routes then what should i do ?

# router = APIRouter()
# router.get('/todos', dependencies=[Depends(authenticate)])(getToDos)
# router.post('/todos', dependencies=[Depends(authenticate)])(addToDo)
# router.get('/todo', dependencies=[Depends(authenticate)])(getToDoById)
# router.put('/todos/{id}', dependencies=[Depends(authenticate)])(updateToDoById)
# router.delete('/todos/{id}', dependencies=[Depends(authenticate)])(deleteToDoById)