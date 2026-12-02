'use client'

// The Profile page: see your account, change it (PUT /users/:id) or delete it (DELETE /users/:id).
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { errorMessage, fieldErrors } from '../../api/errors'
import { tokenExpiresAt } from '../../api/session'
import Alert, { type AlertType } from '../../components/Alert'
import FormField from '../../components/FormField'
import { useAuth } from '../../context/useAuth'
import type { NewUser, User } from '../../types/api'
import type { FieldErrors } from '../../utils/collectionRules'
import { formatDay, initials } from '../../utils/format'
import { checkUserForm, type UserForm } from '../../utils/validation'

const TEXT_FIELDS = ['fname', 'lname', 'email', 'username'] as const

// The form starts with the user's details. The password boxes start empty.
const toForm = (user: User): UserForm => ({
  fname: user.fname ?? '',
  lname: user.lname ?? '',
  email: user.email ?? '',
  username: user.username ?? '',
  password: '',
  confirmPassword: '',
})

export default function ProfilePage() {
  const { user } = useAuth()

  // RequireAuth only shows this page to someone who's logged in.
  if (!user) return null
  return <Profile user={user} />
}

function Profile({ user }: { user: User }) {
  const { token, updateProfile, deleteAccount } = useAuth()
  // Register sends you here with ?welcome=1.
  const welcome = useSearchParams().get('welcome') !== null

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(() => toForm(user))
  const [errors, setErrors] = useState<FieldErrors>({})
  // 'saving', 'deleting', or null
  const [busy, setBusy] = useState<'saving' | 'deleting' | null>(null)
  // Right after Register, say welcome.
  const [message, setMessage] = useState<{ type: AlertType; text: string } | null>(() =>
    welcome ? { type: 'success', text: `Welcome, ${user.fname}! Your account is ready.` } : null,
  )

  // The welcome is only for right after Register, not after a reload, so it comes off the address.
  useEffect(() => {
    if (welcome) window.history.replaceState(null, '', window.location.pathname)
  }, [welcome])

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current))
  }

  function startEditing() {
    setForm(toForm(user))
    setErrors({})
    setMessage(null)
    setEditing(true)
  }

  // Only the fields that changed are sent, like a PUT in Postman with just those fields.
  function changedFields(): Partial<NewUser> {
    const changes: Partial<NewUser> = {}
    for (const field of TEXT_FIELDS) {
      const value = form[field].trim()
      if (value !== (user[field] ?? '')) changes[field] = value
    }
    if (form.password) changes.password = form.password
    return changes
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problems = checkUserForm(form, { passwordRequired: false })
    setErrors(problems)
    if (Object.keys(problems).length > 0) return

    const changes = changedFields()
    if (Object.keys(changes).length === 0) {
      setEditing(false)
      setMessage({ type: 'info', text: 'Nothing changed.' })
      return
    }

    setBusy('saving')
    try {
      await updateProfile(changes)
      setEditing(false)
      setMessage({ type: 'success', text: 'Your profile was saved.' })
    } catch (err) {
      setErrors(fieldErrors(err))
      setMessage({ type: 'error', text: errorMessage(err) })
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete your account? This can't be undone.")) return
    setBusy('deleting')
    try {
      // This logs you out, and the login page says the account was deleted.
      await deleteAccount()
    } catch (err) {
      setMessage({ type: 'error', text: errorMessage(err) })
      setBusy(null)
    }
  }

  const expiresAt = token ? tokenExpiresAt(token) : null
  const created = formatDay(user.created_at)

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <h1>Profile</h1>
      </div>

      {message && (
        <Alert type={message.type} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <section className="profile-card" aria-label="Your account">
        <div className="profile-top">
          <span className="avatar avatar-large" aria-hidden="true">
            {initials(user)}
          </span>
          <div>
            <h2>
              {user.fname} {user.lname}
            </h2>
            <p className="muted">@{user.username}</p>
            {created && <p className="created-date">Created {created}</p>}
          </div>
        </div>

        {!editing && (
          <>
            <dl className="facts">
              <div className="fact">
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div className="fact">
                <dt>User ID</dt>
                <dd>{user.id}</dd>
              </div>
              {expiresAt && (
                <div className="fact">
                  <dt>Logged in until</dt>
                  <dd>{new Date(expiresAt).toLocaleString()}</dd>
                </div>
              )}
            </dl>
            <div className="button-row">
              <button type="button" className="button button-primary" onClick={startEditing}>
                Edit profile
              </button>
              <Link className="button" href="/search">
                Search the API
              </Link>
              <button type="button" className="button button-danger" onClick={handleDelete} disabled={busy === 'deleting'}>
                {busy === 'deleting' ? 'Deleting…' : 'Delete account'}
              </button>
            </div>
          </>
        )}

        {editing && (
          <form onSubmit={handleSave} noValidate className="profile-form">
            <div className="form-row">
              <FormField label="First name" name="fname" value={form.fname} onChange={handleChange} error={errors.fname} autoComplete="given-name" />
              <FormField label="Last name" name="lname" value={form.lname} onChange={handleChange} error={errors.lname} autoComplete="family-name" />
            </div>
            <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" />
            <FormField label="Username" name="username" value={form.username} onChange={handleChange} error={errors.username} autoComplete="username" autoCapitalize="off" />
            <FormField
              label="New password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              hint="Leave it empty to keep your password"
              autoComplete="new-password"
            />
            {form.password && (
              <FormField
                label="Confirm new password"
                name="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                autoComplete="new-password"
              />
            )}
            <div className="button-row">
              <button type="submit" className="button button-primary" disabled={busy === 'saving'}>
                {busy === 'saving' ? 'Saving…' : 'Save'}
              </button>
              <button type="button" className="button" onClick={() => setEditing(false)} disabled={busy === 'saving'}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="info-box" aria-label="How this page talks to the server">
        <h2>How this page talks to the server</h2>
        <ul>
          <li>
            <code>GET /api/auth/me</code> checks your login when the app loads
          </li>
          <li>
            <code>PUT /api/users/{user.id}</code> saves your changes (only the fields that changed)
          </li>
          <li>
            <code>DELETE /api/users/{user.id}</code> deletes your account
          </li>
        </ul>
        <p className="muted">Both need your login token, and the server only lets you change your own account.</p>
      </section>
    </div>
  )
}
