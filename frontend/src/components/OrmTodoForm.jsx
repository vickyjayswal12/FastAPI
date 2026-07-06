import { useEffect, useState } from 'react'

const emptyTodo = {
  title: '',
  priority: 2,
  description: '',
  estimated_hours: '',
  difficulty: '',
  tag_names: '',
}

export default function OrmTodoForm({ onSubmit, submitLabel, initialValues, onCancel }) {
  const [form, setForm] = useState(initialValues || emptyTodo)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (initialValues) {
      setForm({
        ...emptyTodo,
        ...initialValues,
        tag_names: Array.isArray(initialValues.tag_names)
          ? initialValues.tag_names.join(', ')
          : initialValues.tag_names || '',
      })
    }
  }, [initialValues])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const payload = {
      title: form.title,
      priority: Number(form.priority),
      description: form.description || null,
      estimated_hours: form.estimated_hours ? Number(form.estimated_hours) : null,
      difficulty: form.difficulty || null,
      tag_names: form.tag_names
        ? form.tag_names.split(',').map((t) => t.trim()).filter(Boolean)
        : [],
    }
    const success = await onSubmit(payload)
    setLoading(false)
    if (success && !initialValues) {
      setForm(emptyTodo)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`todo-form ${initialValues ? 'todo-form-inline' : ''}`}>
      <div className="form-row">
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Task title"
          required
        />
        <select
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
        >
          <option value={1}>Low</option>
          <option value={2}>Medium</option>
          <option value={3}>High</option>
        </select>
      </div>
      <textarea
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="Description (One-to-One detail)"
        rows={2}
      />
      <div className="form-row">
        <input
          type="number"
          min="1"
          value={form.estimated_hours}
          onChange={(e) => setForm({ ...form, estimated_hours: e.target.value })}
          placeholder="Est. hours"
        />
        <input
          type="text"
          value={form.difficulty}
          onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
          placeholder="Difficulty (easy/medium/hard)"
        />
      </div>
      <input
        type="text"
        value={form.tag_names}
        onChange={(e) => setForm({ ...form, tag_names: e.target.value })}
        placeholder="Tags (comma separated) — Many-to-Many"
      />
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
