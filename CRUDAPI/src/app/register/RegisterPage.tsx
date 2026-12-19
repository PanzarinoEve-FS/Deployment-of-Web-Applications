'use client'

// The Register page: make an account (AuthService.signup, POST /auth/signup). The answer
// has a token, so you're logged in right away.
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { errorMessage, fieldErrors } from '../../api/errors'
import Alert from '../../components/Alert'
import FormField from '../../components/FormField'
import Link from '../../components/Link'
import { useAuth } from '../../context/useAuth'
import { useNavigate } from '../../hooks/useNavigate'
import type { FieldErrors } from '../../utils/collectionRules'
import { checkUserForm, type UserForm } from '../../utils/validation'

const EMPTY_FORM: UserForm = { fname: '', lname: '', email: '', username: '', password: '', confirmPassword: '' }

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    // A field's message goes away once it's changed.
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problems = checkUserForm(form)
    setErrors(problems)
    setError('')
    if (Object.keys(problems).length > 0) return

    setSubmitting(true)
    try {
      // Then Profile says welcome.
      await register(
        {
          fname: form.fname.trim(),
          lname: form.lname.trim(),
          email: form.email.trim(),
          username: form.username.trim(),
          password: form.password,
        },
        () => navigate('/profile', { replace: true, state: { welcome: true } }),
      )
    } catch (err) {
      // The server's 400 and 409 say which field was the problem.
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="page page-narrow">
      <div className="auth-card">
        <h1>Create an account</h1>
        <p className="muted">Your password is hashed on the server, and never sent back.</p>

        {error && <Alert type="error">{error}</Alert>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <FormField label="First name" name="fname" value={form.fname} onChange={handleChange} error={errors.fname} autoComplete="given-name" />
            <FormField label="Last name" name="lname" value={form.lname} onChange={handleChange} error={errors.lname} autoComplete="family-name" />
          </div>
          <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" />
          <FormField
            label="Username"
            name="username"
            value={form.username}
            onChange={handleChange}
            error={errors.username}
            hint="3 to 30 letters, numbers, dots, dashes or underscores"
            autoComplete="username"
            autoCapitalize="off"
          />
          <FormField
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            hint="At least 6 characters"
            autoComplete="new-password"
          />
          <FormField
            label="Confirm password"
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />
          <button type="submit" className="button button-primary button-wide" disabled={submitting}>
            {submitting ? 'Creating your account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
    </div>
  )
}
