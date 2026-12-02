'use client'

// One color in the list: a swatch with its opacity, its name, hex code, types and
// pallette, and buttons next to it. Edit opens the color's form right here, and × deletes it.
import type { PalletteOption } from '../../api/collections'
import type { SaveResult } from '../../hooks/useCollection'
import type { OptionsStatus } from '../../hooks/usePalletteOptions'
import type { Color, FromServer } from '../../types/api'
import { EDITABLE_FIELDS } from '../../utils/fields'
import { asObject, formatDay, toHex, toText } from '../../utils/format'
import ColorForm from '../forms/ColorForm'
import Swatch from '../search/cards/Swatch'
import EditPanel from './EditPanel'

// The edit form also needs the pallette, to keep it in the dropdown.
const COLOR_FIELDS = [...EDITABLE_FIELDS.color, 'pallette']

interface ColorListItemProps {
  color: FromServer<Color>
  editing: boolean
  pallettes: PalletteOption[]
  pallettesStatus: OptionsStatus
  onEdit: (id: string) => void
  onCancelEdit: () => void
  onSave: (id: string, fields: object) => Promise<SaveResult>
  onDelete: (id: string, label: string) => void
}

export default function ColorListItem({ color, editing, pallettes, pallettesStatus, onEdit, onCancelEdit, onSave, onDelete }: ColorListItemProps) {
  const id = typeof color._id === 'string' ? color._id : null
  const name = toText(color.name) || 'Untitled color'
  const hex = toHex(color.hexcode)
  const types: unknown[] = Array.isArray(color.colorType) ? color.colorType : color.colorType !== undefined ? [color.colorType] : []
  const created = formatDay(color.created_at)

  // The pallette is the whole document when the server populated it, or just its _id.
  const pallette = asObject(color.pallette)
  const palletteName = pallette ? toText(pallette.name) || toText(pallette._id) : typeof color.pallette === 'string' ? color.pallette : ''

  return (
    <li className={`list-item${editing ? ' is-editing' : ''}`}>
      <div className="list-row">
        {color.hexcode !== undefined && (
          <div className="list-visual">
            <Swatch hexcode={color.hexcode} opacity={color.opacity} size="medium" />
          </div>
        )}
        <div className="list-text">
          <h3 className="list-title">{name}</h3>
          <p className="list-meta">
            {color.hexcode !== undefined && <code>{hex ? hex.toUpperCase() : toText(color.hexcode)}</code>}
            {color.opacity !== undefined && <span>{toText(color.opacity)}% opacity</span>}
            {palletteName && <span>in {palletteName}</span>}
            {created && <span className="created-date">Created {created}</span>}
          </p>
          {types.length > 0 && (
            <ul className="tags" aria-label="Color types">
              {types.map((type, index) => (
                <li key={`${toText(type)}-${index}`} className="tag">
                  {toText(type)}
                </li>
              ))}
            </ul>
          )}
          {id && <code className="list-id">{id}</code>}
        </div>

        {id && (
          <div className="list-actions">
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
              onClick={() => onDelete(id, `the color "${name}"`)}
              aria-label={`Delete ${name}`}
              title="Delete"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {editing && id && (
        <EditPanel route="colors" item={color} fields={COLOR_FIELDS}>
          {(whole) => (
            <ColorForm
              color={whole}
              pallettes={pallettes}
              pallettesStatus={pallettesStatus}
              submitLabel="Save changes"
              onSubmit={(fields) => onSave(id, fields)}
              onCancel={onCancelEdit}
            />
          )}
        </EditPanel>
      )}
    </li>
  )
}
