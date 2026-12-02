'use client'

// One-click GET requests: each collection, and a menu of example query strings.
// The examples are buttons in a menu (not a <select>), so moving through them
// with the arrow keys doesn't send anything until one is picked.
import { useRef } from 'react'
import { COLLECTIONS, EXAMPLE_QUERIES } from '../../utils/examples'

interface QuickQueriesProps {
  onPick: (path: string) => void
  disabled: boolean
}

export default function QuickQueries({ onPick, disabled }: QuickQueriesProps) {
  const menuRef = useRef<HTMLDetailsElement>(null)

  function pickExample(path: string) {
    // Close the menu, then send the example.
    if (menuRef.current) menuRef.current.open = false
    onPick(path)
  }

  return (
    <div className="quick-queries">
      <span className="quick-label">GET</span>
      {COLLECTIONS.map(({ label, path }) => (
        <button key={path} type="button" className="chip" onClick={() => onPick(path)} disabled={disabled} title={`GET /${path}`}>
          {label}
        </button>
      ))}
      <details className="examples-menu" ref={menuRef}>
        <summary className="chip">Examples</summary>
        <ul>
          {EXAMPLE_QUERIES.map(({ label, path }) => (
            <li key={path}>
              <button type="button" onClick={() => pickExample(path)} disabled={disabled} title={`GET /${path}`}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
