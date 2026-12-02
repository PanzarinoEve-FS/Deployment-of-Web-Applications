// The frame every result card shares: what kind it is, a title, the details,
// and buttons along the bottom.
import type { ReactNode } from 'react'
import { toText } from '../../../utils/format'

interface CardShellProps {
  kind: string
  title: unknown
  subtitle?: ReactNode
  badge?: ReactNode
  buttons?: ReactNode
  children?: ReactNode
}

export default function CardShell({ kind, title, subtitle, badge, buttons, children }: CardShellProps) {
  return (
    <article className={`card card-${kind.toLowerCase()}`}>
      <header className="card-header">
        <div className="card-kind-row">
          <span className="card-kind">{kind}</span>
          {badge && <span className="badge">{badge}</span>}
        </div>
        <h3 className="card-title">{toText(title) || 'Untitled'}</h3>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
      </header>
      {children && <div className="card-body">{children}</div>}
      {buttons && <footer className="card-buttons">{buttons}</footer>}
    </article>
  )
}
