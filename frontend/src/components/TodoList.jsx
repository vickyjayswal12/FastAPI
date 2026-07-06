import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  addOrmTags,
  createTodo,
  deleteTodo,
  fetchOrmTags,
  fetchTodos,
  updateTodo,
} from '../api/todos'
import OrmProfile from './OrmProfile'
import TodoForm from './TodoForm'
import TodoItem from './TodoItem'

const PRIORITY_LABELS = { 1: 'Low', 2: 'Medium', 3: 'High' }

function parseTagNames(tagsString) {
  if (!tagsString) return []
  return tagsString.split(',').map((t) => t.trim()).filter(Boolean)
}

export default function TodoList() {
  const { user, isAdmin } = useAuth()
  const [todos, setTodos] = useState([])
  const [allTags, setAllTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const loadTodos = useCallback(async () => {
    setError('')
    try {
      const [todosRes, tagsRes] = await Promise.all([
        fetchTodos(),
        fetchOrmTags(),
      ])
      if (todosRes.response.ok) {
        setTodos(todosRes.data.data || [])
      } else {
        setError(todosRes.data.detail || todosRes.data.error || 'Failed to load todos')
      }
      if (tagsRes.response.ok) {
        setAllTags(tagsRes.data.data || [])
      }
    } catch {
      setError('Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTodos()
  }, [loadTodos])

  const handleCreate = async (item) => {
    const { task, priority, description, tags } = item
    const { response, data } = await createTodo({ task, priority, description })
    if (!response.ok) {
      setError(data.error || data.detail || 'Failed to create todo')
      return false
    }

    const tagNames = parseTagNames(tags)
    if (tagNames.length && data.id) {
      const tagRes = await addOrmTags(data.id, tagNames)
      if (!tagRes.response.ok) {
        setError(tagRes.data.error || 'Task created but tags failed to save')
      }
    }

    await loadTodos()
    return true
  }

  const handleUpdate = async (item) => {
    const { response, data } = await updateTodo(editingId, {
      task: item.task,
      priority: item.priority,
      description: item.description,
    })
    if (response.ok) {
      setEditingId(null)
      await loadTodos()
      return true
    }
    setError(data.error || data.detail || 'Failed to update todo')
    return false
  }

  const handleDelete = async (id) => {
    const { response, data } = await deleteTodo(id)
    if (response.ok) {
      await loadTodos()
    } else {
      setError(data.error || data.detail || 'Failed to delete todo')
    }
  }

  const editingTodo = todos.find((t) => t.id === editingId)

  return (
    <div className="todo-page orm-page">
      <div className="todo-header">
        <div>
          <h2>Your Tasks</h2>
          <p className="text-muted">
            SQLAlchemy ORM — your tasks only ({user?.username})
            {isAdmin ? ' · full edit access' : ' · view & create'}
          </p>
        </div>
        <span className="todo-count">{todos.length} task{todos.length !== 1 ? 's' : ''}</span>
      </div>

      <OrmProfile />

      {allTags.length > 0 && (
        <section className="card-panel">
          <div className="section-header">
            <h3>All Tags</h3>
            <span className="relation-badge">Many-to-Many</span>
          </div>
          <div className="tag-list">
            {allTags.map((tag) => (
              <span key={tag.id} className="tag-chip">{tag.name}</span>
            ))}
          </div>
        </section>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <section className="card-panel">
        <div className="section-header">
          <h3>New Task</h3>
          <span className="relation-badge">One-to-Many</span>
        </div>
        <TodoForm onSubmit={handleCreate} submitLabel="Add task" />
      </section>

      {loading ? (
        <div className="loading">Loading tasks...</div>
      ) : todos.length === 0 ? (
        <div className="empty-state">
          <p>No tasks yet. Add your first one above.</p>
        </div>
      ) : (
        <ul className="todo-list">
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              priorityLabel={PRIORITY_LABELS[todo.priority] || 'Normal'}
              isEditing={editingId === todo.id}
              canEdit={isAdmin}
              canDelete={isAdmin}
              onEdit={() => setEditingId(todo.id)}
              onCancelEdit={() => setEditingId(null)}
              onUpdate={handleUpdate}
              onDelete={() => handleDelete(todo.id)}
              editingTodo={editingTodo}
              onRefresh={loadTodos}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
