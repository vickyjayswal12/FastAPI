import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  createOrmTodo,
  deleteOrmTodo,
  fetchOrmTags,
  fetchOrmTodos,
  updateOrmTodo,
} from '../api/todos'
import OrmProfile from './OrmProfile'
import OrmTodoForm from './OrmTodoForm'
import OrmTodoItem from './OrmTodoItem'

export default function OrmTodoList() {
  const { user, isAdmin } = useAuth()
  const [todos, setTodos] = useState([])
  const [allTags, setAllTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const loadTodos = useCallback(async () => {
    if (!user?.id) return
    setError('')
    try {
      const [todosRes, tagsRes] = await Promise.all([
        fetchOrmTodos(user.id),
        fetchOrmTags(),
      ])
      if (todosRes.response.ok) {
        setTodos(todosRes.data.data || [])
      } else {
        setError(todosRes.data.error || todosRes.data.detail || 'Failed to load ORM todos')
      }
      if (tagsRes.response.ok) {
        setAllTags(tagsRes.data.data || [])
      }
    } catch {
      setError('Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadTodos()
  }, [loadTodos])

  const handleCreate = async (payload) => {
    const { response, data } = await createOrmTodo(user.id, payload)
    if (response.ok) {
      await loadTodos()
      return true
    }
    setError(data.error || data.detail || 'Failed to create todo')
    return false
  }

  const handleUpdate = async (payload) => {
    const { response, data } = await updateOrmTodo(editingId, payload)
    if (response.ok) {
      setEditingId(null)
      await loadTodos()
      return true
    }
    setError(data.error || data.detail || 'Failed to update todo')
    return false
  }

  const handleDelete = async (id) => {
    const { response, data } = await deleteOrmTodo(id)
    if (response.ok) {
      await loadTodos()
    } else {
      setError(data.error || data.detail || 'Failed to delete todo')
    }
  }

    <div className="todo-page orm-page">
      <div className="todo-header">
        <div>
          <h2>ORM Tasks</h2>
          <p className="text-muted">
            SQLAlchemy — One-to-One, One-to-Many, Many-to-Many relationships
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
        <OrmTodoForm onSubmit={handleCreate} submitLabel="Add ORM task" />
      </section>

      {loading ? (
        <div className="loading">Loading ORM tasks...</div>
      ) : todos.length === 0 ? (
        <div className="empty-state">
          <p>No ORM tasks yet. Create your first one above.</p>
        </div>
      ) : (
        <ul className="todo-list">
          {todos.map((todo) => (
            <OrmTodoItem
              key={todo.id}
              todo={todo}
              isAdmin={isAdmin}
              isEditing={editingId === todo.id}
              onEdit={() => setEditingId(todo.id)}
              onCancelEdit={() => setEditingId(null)}
              onUpdate={handleUpdate}
              onDelete={() => handleDelete(todo.id)}
              onRefresh={loadTodos}
            />
          ))}
        </ul>
      )}
    </div>
  
}
