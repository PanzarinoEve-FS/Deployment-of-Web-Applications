'use client'

// One pallette in the list: its hex codes as swatches, its name and details,
// and buttons next to it. Edit opens the pallette's form right here, and × deletes it.
import type { SaveResult } from '../../hooks/useCollection'
import type { FromServer, Pallette } from '../../types/api'
import { EDITABLE_FIELDS } from '../../utils/fields'
import { formatDay, toText } from '../../utils/format'
import PalletteForm from '../forms/PalletteForm'
import { SwatchStrip } from '../search/cards/Swatch'
import EditPanel from './EditPanel'

interface PalletteListItemProps {
  pallette: FromServer<Pallette>
  editing: boolean
  onEdit: (id: string) => void
  onCancelEdit: () => void
  onSave: (id: string, fields: object) => Promise<SaveResult>
  onDelete: (id: string, label: string) => void
  onShowColors: (id: string) => void
}

export default function PalletteListItem({ pallette, editing, onEdit, onCancelEdit, onSave, onDelete, onShowColors }: PalletteListItemProps) {
  const id = typeof pallette._id === 'string' ? pallette._id : null
  const hexcodes = Array.isArray(pallette.hexcodes) ? pallette.hexcodes : []
  const name = toText(pallette.name) || 'Untitled pallette'
  const savedColors = Array.isArray(pallette.color) ? pallette.color.length : null
  const created = formatDay(pallette.created_at)

  return (
    <li className={`list-item${editing ? ' is-editing' : ''}`}>
      <div className="list-row">
        <div className="list-text">
          <h3 className="list-title">{name}</h3>
          {pallette.Description !== undefined && <p className="list-subtitle">{toText(pallette.Description)}</p>}
          {hexcodes.length > 0 && <SwatchStrip hexcodes={hexcodes} />}
          <p className="list-meta">
            {pallette.NumberofColors !== undefined && <span>{toText(pallette.NumberofColors)} hex codes</span>}
            {pallette.colorTypes !== undefined && <span>{toText(pallette.colorTypes)}</span>}
            {savedColors !== null && <span>{savedColors} colors saved in it</span>}
            {created && <span className="created-date">Created {created}</span>}
            {id && <code className="list-id">{id}</code>}
          </p>
        </div>

        {id && (
          <div className="list-actions">
            <button type="button" className="card-button" onClick={() => onShowColors(id)}>
              Colors
            </button>
            <button
              type="button"
              className="card-button"
              onClick={() => (editing ? onCancelEdit() : onEdit(id))}
              aria-expanded={editing}
            >
              {editing ? 'Close' : 'Edit'}
            </button>
            <button
              type="button"
              className="icon-button icon-button-danger"
              onClick={() => onDelete(id, `the pallette "${name}" and all of its colors`)}
              aria-label={`Delete ${name}`}
              title="Delete"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {editing && id && (
        <EditPanel route="pallettes" item={pallette} fields={EDITABLE_FIELDS.pallette}>
          {(whole) => (
            <PalletteForm pallette={whole} submitLabel="Save changes" onSubmit={(fields) => onSave(id, fields)} onCancel={onCancelEdit} />
          )}
        </EditPanel>
      )}
    </li>
  )
}
