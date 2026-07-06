import { useState } from 'react'
import OrmTodoForm from './OrmTodoForm'
import {
  addOrmComment,
  addOrmTags,
  addOrmTodoDetail,
} from '../api/todos'

const PRIORITY_LABELS = { 1: 'Low', 2: 'Medium', 3: 'High' }

export default function OrmTodoItem({
  todo,
  isAdmin,
  isEditing,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  onRefresh,
}) {
  const [commentText, setCommentText] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [detailForm, setDetailForm] = useState({
    description: '',
    estimated_hours: '',
    difficulty: 'medium',
  })
  const [expanded, setExpanded] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const priorityLabel = PRIORITY_LABELS[todo.priority] || 'Normal'

  if (isEditing) {
    return (
      <li className="todo-item editing orm-todo-item">
        <OrmTodoForm
          initialValues={{
            title: todo.title,
            priority: todo.priority,
            description: todo.detail?.description || '',
            estimated_hours: todo.detail?.estimated_hours || '',
            difficulty: todo.detail?.difficulty || '',
            tag_names: (todo.tags || []).map((t) => t.name).join(', '),
          }}
          onSubmit={onUpdate}
          submitLabel="Save changes"
          onCancel={onCancelEdit}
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
    } else {
      setActionError(data.error || 'Failed to add detail')
    }
  }

  return (
    <li className={`todo-item orm-todo-item priority-${todo.priority}`}>
      <div className="todo-content">
        <div className="todo-top">
          <span className="todo-task">{todo.title}</span>
          <span className={`priority-badge priority-${todo.priority}`}>{priorityLabel}</span>
          {todo.is_done && <span className="done-badge">Done</span>}
        </div>

        {todo.detail && (
          <div className="orm-detail">
            <span className="relation-badge small">One-to-One</span>
            <p>{todo.detail.description}</p>
            <p className="text-muted">
              {todo.detail.estimated_hours && `${todo.detail.estimated_hours}h`}
              {todo.detail.difficulty && ` · ${todo.detail.difficulty}`}
            </p>
          </div>
        )}

        {todo.tags?.length > 0 && (
          <div className="tag-list">
            <span className="relation-badge small">Many-to-Many</span>
            {todo.tags.map((tag) => (
              <span key={tag.id} className="tag-chip">{tag.name}</span>
            ))}
          </div>
        )}

        {todo.comments?.length > 0 && (
          <ul className="comment-list">
            <span className="relation-badge small">One-to-Many</span>
            {todo.comments.map((c) => (
              <li key={c.id} className="comment-item">
                <span>{c.text}</span>
                <time>{new Date(c.created_at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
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
        {isAdmin && (
          <>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onEdit}>
              Edit
            </button>
            <button type="button" className="btn btn-sm btn-danger" onClick={onDelete}>
              Delete
            </button>
          </>
        )}
      </div>

      {expanded && (
        <div className="orm-expanded">
          {actionError && <div className="alert alert-error">{actionError}</div>}

          {!todo.detail && (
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
                  placeholder="Hours"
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
