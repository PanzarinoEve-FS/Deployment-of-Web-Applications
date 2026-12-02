'use client'

// The search bar, like Postman's: the method button on the side, the API's address
// ({localhost}:{port}/api/) in front, then the path and query string to send.
// The Pallettes and Colors pages call the button "Search".
import type { FormEvent } from 'react'
import { apiRoot } from '../../config'
import { METHODS } from '../../reducers/explorerReducer'
import type { Method } from '../../types/api'

interface RequestBarProps {
  method: Method
  path: string
  loading: boolean
  onMethodChange: (method: Method) => void
  onPathChange: (path: string) => void
  onSend: () => void
  submitLabel?: string
  busyLabel?: string
}

export default function RequestBar({
  method,
  path,
  loading,
  onMethodChange,
  onPathChange,
  onSend,
  submitLabel = 'Send',
  busyLabel = 'Sending…',
}: RequestBarProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSend()
  }

  function handleMethod(value: string) {
    const picked = METHODS.find((name) => name === value)
    if (picked) onMethodChange(picked)
  }

  return (
    <form className="request-bar" onSubmit={handleSubmit} role="search" aria-label="Send a request to the server">
      <label className="visually-hidden" htmlFor="request-method">
        Method
      </label>
      <select
        id="request-method"
        className={`method-select method-${method.toLowerCase()}`}
        value={method}
        onChange={(event) => handleMethod(event.target.value)}
      >
        {METHODS.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>

      <div className="url-field">
        {/* The API's whole address, worked out in the browser, like http://localhost:3000/api/ */}
        <span className="url-base">{apiRoot()}/</span>
        <label className="visually-hidden" htmlFor="request-path">
          Path and query string
        </label>
        <input
          id="request-path"
          value={path}
          onChange={(event) => onPathChange(event.target.value)}
          placeholder="pallettes?page=1&limit=6"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </div>

      <button type="submit" className="button button-primary send-button" disabled={loading}>
        {loading ? busyLabel : submitLabel}
      </button>
    </form>
  )
}
