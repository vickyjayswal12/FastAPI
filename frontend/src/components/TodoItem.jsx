import { useEffect, useState } from 'react'
import TodoForm from './TodoForm'
import {
  addOrmComment,
  addOrmTags,
  addOrmTodoDetail,
  fetchOrmTodoById,
} from '../api/todos'

export default function TodoItem({
  todo,
  priorityLabel,
  isEditing,
  canEdit,
  canDelete,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  editingTodo,
  onRefresh,
}) {
  const [expanded, setExpanded] = useState(false)
  const [fullTodo, setFullTodo] = useState(null)
  const [commentText, setCommentText] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [detailForm, setDetailForm] = useState({
    description: '',
    estimated_hours: '',
    difficulty: 'medium',
  })
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const displayTodo = fullTodo || todo
  const taskLabel = displayTodo.task || displayTodo.title
  const description =
    displayTodo.description ?? displayTodo.detail?.description ?? null

  useEffect(() => {
    if (!expanded) {
      setFullTodo(null)
      return
    }
    let cancelled = false
    ;(async () => {
      const { response, data } = await fetchOrmTodoById(todo.id)
      if (!cancelled && response.ok) {
        setFullTodo(data.data)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [expanded, todo.id])

  if (isEditing && editingTodo) {
    return (
      <li className="todo-item editing orm-todo-item">
        <TodoForm
          initialValues={{
            task: editingTodo.task,
            priority: editingTodo.priority,
            description: editingTodo.description || '',
          }}
          onSubmit={onUpdate}
          submitLabel="Save changes"
          onCancel={onCancelEdit}
          showTags={false}
        />
      </li>
    )
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return
    setActionLoading(true)
    setActionError('')
    const { response, data } = await addOrmComment(todo.id, commentText.trim())
    setActionLoading(false)
    if (response.ok) {
      setCommentText('')
      onRefresh()
      const loaded = await fetchOrmTodoById(todo.id)
      if (loaded.response.ok) setFullTodo(loaded.data.data)
    } else {
      setActionError(data.error || 'Failed to add comment')
    }
  }

  const handleAddTags = async (e) => {
    e.preventDefault()
    const names = tagInput.split(',').map((t) => t.trim()).filter(Boolean)
    if (!names.length) return
    setActionLoading(true)
    setActionError('')
    const { response, data } = await addOrmTags(todo.id, names)
    setActionLoading(false)
    if (response.ok) {
      setTagInput('')
      onRefresh()
      setFullTodo(data.data)
    } else {
      setActionError(data.error || 'Failed to add tags')
    }
  }

  const handleAddDetail = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    setActionError('')
    const { response, data } = await addOrmTodoDetail(todo.id, {
      description: detailForm.description || null,
      estimated_hours: detailForm.estimated_hours ? Number(detailForm.estimated_hours) : null,
      difficulty: detailForm.difficulty || null,
    })
    setActionLoading(false)
    if (response.ok) {
      onRefresh()
      setFullTodo(data.data)
    } else {
      setActionError(data.error || 'Failed to add detail')
    }
  }

  const tags = fullTodo?.tags || []
  const comments = fullTodo?.comments || []
  const detail = fullTodo?.detail

  return (
    <li className={`todo-item orm-todo-item priority-${todo.priority}`}>
      <div className="todo-content">
        <div className="todo-top">
          <span className="todo-task">{taskLabel}</span>
          <span className={`priority-badge priority-${todo.priority}`}>{priorityLabel}</span>
        </div>
        {description && (
          <p className="todo-desc">
            <span className="relation-badge small">One-to-One</span>
            {description}
          </p>
        )}
        {expanded && tags.length > 0 && (
          <div className="tag-list">
            <span className="relation-badge small">Many-to-Many</span>
            {tags.map((tag) => (
              <span key={tag.id} className="tag-chip">{tag.name}</span>
            ))}
          </div>
        )}
        {expanded && comments.length > 0 && (
          <ul className="comment-list">
            <span className="relation-badge small">One-to-Many</span>
            {comments.map((c) => (
              <li key={c.id} className="comment-item">
                <span>{c.text}</span>
                <time>{new Date(c.created_at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        )}
        {expanded && detail && (detail.estimated_hours || detail.difficulty) && (
          <p className="text-muted orm-meta">
            {detail.estimated_hours && `${detail.estimated_hours}h`}
            {detail.difficulty && ` · ${detail.difficulty}`}
          </p>
        )}
      </div>

      <div className="todo-actions">
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Less' : 'More'}
        </button>
        {canEdit && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={onEdit}>
            Edit
          </button>
        )}
        {canDelete && (
          <button type="button" className="btn btn-sm btn-danger" onClick={onDelete}>
            Delete
          </button>
        )}
      </div>

      {expanded && (
        <div className="orm-expanded">
          {actionError && <div className="alert alert-error">{actionError}</div>}

          {!description && !detail && (
            <form onSubmit={handleAddDetail} className="orm-inline-form">
              <p className="form-label">Add detail (One-to-One)</p>
              <textarea
                value={detailForm.description}
                onChange={(e) => setDetailForm({ ...detailForm, description: e.target.value })}
                placeholder="Description"
                rows={2}
              />
              <div className="form-row">
                <input
                  type="number"
                  placeholder="Est. hours"
                  value={detailForm.estimated_hours}
                  onChange={(e) => setDetailForm({ ...detailForm, estimated_hours: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Difficulty"
                  value={detailForm.difficulty}
                  onChange={(e) => setDetailForm({ ...detailForm, difficulty: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-sm btn-primary" disabled={actionLoading}>
                Add detail
              </button>
            </form>
          )}

          <form onSubmit={handleAddComment} className="orm-inline-form">
            <p className="form-label">Add comment (One-to-Many)</p>
            <div className="form-row">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
              />
              <button type="submit" className="btn btn-sm btn-primary" disabled={actionLoading}>
                Comment
              </button>
            </div>
          </form>

          <form onSubmit={handleAddTags} className="orm-inline-form">
            <p className="form-label">Add tags (Many-to-Many)</p>
            <div className="form-row">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Python, Backend, FastAPI"
              />
              <button type="submit" className="btn btn-sm btn-primary" disabled={actionLoading}>
                Add tags
              </button>
            </div>
          </form>
        </div>
      )}
    </li>
  )
}
