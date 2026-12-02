'use client'

// The edit form for a list item. A search with select= can leave fields out,
// so this loads the whole document first when it needs to (hooks/useFullDocument.ts).
// children is a function that gets the whole document and returns the form.
import type { ReactNode } from 'react'
import type { CollectionRoute } from '../../hooks/useCollection'
import { useFullDocument } from '../../hooks/useFullDocument'
import type { JsonObject } from '../../types/api'
import Alert from '../Alert'

interface EditPanelProps {
  route: CollectionRoute
  item: JsonObject
  fields: string[]
  children: (document: JsonObject) => ReactNode
}

export default function EditPanel({ route, item, fields, children }: EditPanelProps) {
  const { status, document, message } = useFullDocument(route, item, fields)

  return (
    <div className="list-edit">
      {status === 'loading' && <p className="muted">Loading the whole {route.slice(0, -1)}…</p>}
      {status === 'error' && <Alert type="error">{message}</Alert>}
      {status === 'ready' && document && children(document)}
    </div>
  )
}
