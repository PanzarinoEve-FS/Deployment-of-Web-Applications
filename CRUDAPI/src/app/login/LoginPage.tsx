'use client'

// The Login page: log in with a username (or email) and password (POST /auth/login).
// Afterwards you go back to the page you wanted, or to Search.
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { errorMessage } from '../../api/errors'
import Alert from '../../components/Alert'
import FormField from '../../components/FormField'
import { returnPath } from '../../components/RouteGuards'
import { useAuth } from '../../context/useAuth'

export default function LoginPage() {
  const { login, notice, clearNotice } = useAuth()
  // The page that sent you here (Profile adds ?from=/profile), to go back to afterwards.
  const from = returnPath(useSearchParams().get('from'))

  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.username.trim() || !form.password) {
      setError('Enter your username (or email) and your password.')
      return
    }

    setError('')
    clearNotice()
    setSubmitting(true)
    try {
      // The login and the next page show up together.
      await login(form.username.trim(), form.password, from ?? '/search')
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="page page-narrow">
      <div className="auth-card">
        <h1>Log in</h1>
        <p className="muted">Log in to see your profile. Searching works without a login.</p>

        {notice && <Alert type="info">{notice}</Alert>}
        {error && <Alert type="error">{error}</Alert>}

        <form onSubmit={handleSubmit} noValidate>
          <FormField
            label="Username or email"
            name="username"
            value={form.username}
            onChange={handleChange}
            autoComplete="username"
            autoCapitalize="off"
          />
          <FormField
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
          />
          <button type="submit" className="button button-primary button-wide" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          New here?{' '}
          <Link href={from ? `/register?from=${encodeURIComponent(from)}` : '/register'}>Create an account</Link>
        </p>
        <p className="demo-hint">
          Demo account: <code>eve</code> / <code>password123</code>
        </p>
      </div>
    </div>
  )
}
