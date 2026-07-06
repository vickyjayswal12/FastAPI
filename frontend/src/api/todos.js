import { apiRequest } from './client'

async function parseResponse(response) {
  const data = await response.json()
  return { response, data }
}

/** CRUD via /todos — backed by SQLAlchemy ORM (toDoController2) */
export async function fetchTodos() {
  const response = await apiRequest('/todos')
  return parseResponse(response)
}

export async function fetchTodoById(id) {
  const response = await apiRequest(`/todo?id=${id}`)
  return parseResponse(response)
}

export async function createTodo(item) {
  const response = await apiRequest('/todos', {
    method: 'POST',
    body: JSON.stringify({ item }),
  })
  return parseResponse(response)
}

export async function updateTodo(id, item) {
  const response = await apiRequest(`/todos/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ item }),
  })
  return parseResponse(response)
}

export async function deleteTodo(id) {
  const response = await apiRequest(`/todos/${id}`, {
    method: 'DELETE',
  })
  return parseResponse(response)
}

// ORM relationship endpoints (comments, tags, detail, profile)
// Profile — One-to-One
export async function fetchUserProfile(userId) {
  const response = await apiRequest(`/orm/users/${userId}/profile`)
  return parseResponse(response)
}

export async function createUserProfile(userId, profile) {
  const response = await apiRequest(`/orm/users/${userId}/profile`, {
    method: 'POST',
    body: JSON.stringify(profile),
  })
  return parseResponse(response)
}

// Todos — One-to-Many / Many-to-One
export async function fetchOrmTodos(userId) {
  const response = await apiRequest(`/orm/users/${userId}/todos`)
  return parseResponse(response)
}

export async function createOrmTodo(userId, todo) {
  const response = await apiRequest(`/orm/users/${userId}/todos`, {
    method: 'POST',
    body: JSON.stringify(todo),
  })
  return parseResponse(response)
}

export async function fetchOrmTodoById(id) {
  const response = await apiRequest(`/orm/todo?id=${id}`)
  return parseResponse(response)
}

export async function updateOrmTodo(id, todo) {
  const response = await apiRequest(`/orm/todos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(todo),
  })
  return parseResponse(response)
}

export async function deleteOrmTodo(id) {
  const response = await apiRequest(`/orm/todos/${id}`, {
    method: 'DELETE',
  })
  return parseResponse(response)
}

// Detail — One-to-One
export async function addOrmTodoDetail(id, detail) {
  const response = await apiRequest(`/orm/todos/${id}/detail`, {
    method: 'POST',
    body: JSON.stringify(detail),
  })
  return parseResponse(response)
}

// Comments — One-to-Many
export async function addOrmComment(id, text) {
  const response = await apiRequest(`/orm/todos/${id}/comments`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  })
  return parseResponse(response)
}

// Tags — Many-to-Many
export async function addOrmTags(id, tagNames) {
  const response = await apiRequest(`/orm/todos/${id}/tags`, {
    method: 'POST',
    body: JSON.stringify({ tag_names: tagNames }),
  })
  return parseResponse(response)
}

export async function fetchOrmTags() {
  const response = await apiRequest('/orm/tags')
  return parseResponse(response)
}