'use client'

// A colored message box: 'success', 'error' or 'info'.
// Errors use role="alert", so screen readers read them out right away.
import type { ReactNode } from 'react'

export type AlertType = 'success' | 'error' | 'info'

interface AlertProps {
  type?: AlertType
  title?: ReactNode
  children?: ReactNode
  onClose?: () => void
}

export default function Alert({ type = 'info', title, children, onClose }: AlertProps) {
  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <div className="alert-text">
        {title && <strong className="alert-title">{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Close message">
          ×
        </button>
      )}
    </div>
  )
}
