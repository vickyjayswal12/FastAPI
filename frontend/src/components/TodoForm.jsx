import { useEffect, useState } from 'react'
import { generateTodoFromHint } from '../api/ai'

const emptyItem = { task: '', priority: 2, description: '', tags: '' }

export default function TodoForm({ onSubmit, submitLabel, initialValues, onCancel, showTags = true }) {
  const [item, setItem] = useState(initialValues || emptyItem)
  const [loading, setLoading] = useState(false)
  const [aiHint, setAiHint] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  useEffect(() => {
    if (initialValues) {
      setItem({
        ...emptyItem,
        ...initialValues,
        tags: initialValues.tags || '',
      })
    }
  }, [initialValues])

  const handleAiGenerate = async () => {
    const hint = aiHint.trim()
    if (!hint) {
      setAiError('Enter a short description first')
      return
    }

    setAiError('')
    setAiLoading(true)
    try {
      const { response, data } = await generateTodoFromHint(hint)
      if (!response.ok) {
        setAiError(data.error || data.detail || 'AI generation failed')
        return
      }

      const generated = data.data
      setItem({
        task: generated.title || '',
        description: generated.description || '',
        priority: generated.priority ?? 2,
        tags: Array.isArray(generated.tags) ? generated.tags.join(', ') : '',
      })
    } catch {
      setAiError('Unable to reach AI service')
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const success = await onSubmit(item)
    setLoading(false)
    if (success && !initialValues) {
      setItem(emptyItem)
      setAiHint('')
      setAiError('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`todo-form ${initialValues ? 'todo-form-inline' : ''}`}>
      {!initialValues && (
        <div className="ai-hint-section">
          <label className="ai-hint-label">Quick add with AI</label>
          <textarea
            value={aiHint}
            onChange={(e) => setAiHint(e.target.value)}
            placeholder='e.g. "buy groceries for dinner tomorrow" or "learn sqlalchemy relationships"'
            rows={2}
            className="ai-hint-input"
          />
          <div className="ai-hint-actions">
            <button
              type="button"
              className="btn btn-ai"
              onClick={handleAiGenerate}
              disabled={aiLoading || loading}
            >
              {aiLoading ? 'Generating...' : '✨ Generate title, description & tags'}
            </button>
          </div>
          {aiError && <p className="form-error">{aiError}</p>}
        </div>
      )}

      <div className="form-row">
        <input
          type="text"
          value={item.task}
          onChange={(e) => setItem({ ...item, task: e.target.value })}
          placeholder="What needs to be done?"
          required
        />
        <select
          value={item.priority}
          onChange={(e) => setItem({ ...item, priority: Number(e.target.value) })}
        >
          <option value={1}>Low</option>
          <option value={2}>Medium</option>
          <option value={3}>High</option>
        </select>
      </div>
      <textarea
        value={item.description || ''}
        onChange={(e) => setItem({ ...item, description: e.target.value })}
        placeholder="Description — One-to-One (TodoDetail)"
        rows={2}
      />
      {showTags && !initialValues && (
        <input
          type="text"
          value={item.tags || ''}
          onChange={(e) => setItem({ ...item, tags: e.target.value })}
          placeholder="Tags (comma separated) — Many-to-Many"
        />
      )}
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={loading || aiLoading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
