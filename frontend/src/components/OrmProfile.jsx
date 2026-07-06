import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createUserProfile, fetchUserProfile } from '../api/todos'

const emptyProfile = { avatar: '', bio: '', phone: '', timezone: 'Asia/Kolkata' }

export default function OrmProfile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)

  const loadProfile = async () => {
    if (!user?.id) return
    setError('')
    setLoading(true)
    try {
      const { response, data } = await fetchUserProfile(user.id)
      if (response.ok) {
        setProfile(data.data)
        setForm(data.data)
      } else if (response.status === 404) {
        setProfile(null)
        setForm(emptyProfile)
        setEditing(true)
      } else {
        setError(data.error || data.detail || 'Failed to load profile')
      }
    } catch {
      setError('Unable to load profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [user?.id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const { response, data } = await createUserProfile(user.id, form)
      if (response.ok) {
        setProfile(data.data)
        setEditing(false)
      } else {
        setError(data.error || data.detail || 'Failed to save profile')
      }
    } catch {
      setError('Unable to save profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading">Loading profile...</div>

  return (
    <section className="orm-profile card-panel">
      <div className="section-header">
        <h3>My Profile</h3>
        <span className="relation-badge">One-to-One</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {profile && !editing ? (
        <div className="profile-view">
          {profile.avatar && (
            <img src={profile.avatar} alt="Avatar" className="profile-avatar" />
          )}
          <p><strong>Bio:</strong> {profile.bio || '—'}</p>
          <p><strong>Phone:</strong> {profile.phone || '—'}</p>
          <p><strong>Timezone:</strong> {profile.timezone || '—'}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="profile-form">
          <label>
            Avatar URL
            <input
              type="url"
              value={form.avatar || ''}
              onChange={(e) => setForm({ ...form, avatar: e.target.value })}
              placeholder="https://..."
            />
          </label>
          <label>
            Bio
            <textarea
              value={form.bio || ''}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="About you"
              rows={2}
            />
          </label>
          <label>
            Phone
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label>
            Timezone
            <input
              type="text"
              value={form.timezone || ''}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : profile ? 'Update profile' : 'Create profile'}
          </button>
        </form>
      )}
    </section>
  )
}
