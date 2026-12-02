'use client'

// A label, an input, and the message under it: the error when there is one, or a hint.
// as="textarea" or as="select" (with <option>s inside) changes the input.
// Pass an id when the same form can be on the page more than once.
import type { ChangeEvent, ReactNode } from 'react'

interface FormFieldProps {
  label: ReactNode
  name: string
  id?: string
  as?: 'input' | 'textarea' | 'select'
  type?: string
  value: string | number
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void
  error?: string
  hint?: string
  children?: ReactNode
  autoComplete?: string
  autoCapitalize?: string
  rows?: number
  disabled?: boolean
}

export default function FormField({ label, name, id, as = 'input', type = 'text', value, onChange, error, hint, children, ...inputProps }: FormFieldProps) {
  const fieldId = id ?? `field-${name}`
  const messageId = `${fieldId}-message`
  const message = error || hint
  const shared = {
    id: fieldId,
    name,
    value,
    onChange,
    'aria-invalid': Boolean(error),
    'aria-describedby': message ? messageId : undefined,
    ...inputProps,
  }

  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={fieldId}>{label}</label>
      {as === 'textarea' && <textarea {...shared} />}
      {as === 'select' && <select {...shared}>{children}</select>}
      {as === 'input' && <input type={type} {...shared} />}
      {message && (
        <p id={messageId} className={error ? 'field-error' : 'field-hint'}>
          {message}
        </p>
      )}
    </div>
  )
}
