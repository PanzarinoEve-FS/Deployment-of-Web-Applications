'use client'

// A color from /colors: a big swatch, its color types, and the pallette it belongs to.
import { EDITABLE_FIELDS, pickFields } from '../../../utils/fields'
import { asObject, formatDay, toHex, toText } from '../../../utils/format'
import CardButton from './CardButton'
import CardShell from './CardShell'
import Facts from './Facts'
import Swatch from './Swatch'
import type { CardProps } from './types'

export default function ColorCard({ item, actions }: CardProps) {
  const id = typeof item._id === 'string' ? item._id : null
  const types: unknown[] = Array.isArray(item.colorType) ? item.colorType : item.colorType ? [item.colorType] : []
  const hex = toHex(item.hexcode)
  const created = formatDay(item.created_at)

  // The pallette is the whole document when the server populated it, or just its _id.
  const pallette = asObject(item.pallette)
  const palletteId = pallette ? toText(pallette._id) : typeof item.pallette === 'string' ? item.pallette : null

  const buttons = id && (
    <>
      <CardButton onClick={() => actions.view(`colors/${id}`)}>View</CardButton>
      {palletteId && <CardButton onClick={() => actions.view(`pallettes/${palletteId}`)}>Pallette</CardButton>}
      <CardButton onClick={() => actions.edit(`colors/${id}`, pickFields(item, EDITABLE_FIELDS.color))}>Edit</CardButton>
      <CardButton danger onClick={() => actions.remove(`colors/${id}`, `the color "${toText(item.name) || id}"`)}>
        Delete
      </CardButton>
    </>
  )

  return (
    <CardShell kind="Color" title={item.name} subtitle={hex ? hex.toUpperCase() : toText(item.hexcode)} buttons={buttons}>
      {item.hexcode !== undefined && <Swatch hexcode={item.hexcode} opacity={item.opacity} size="large" />}
      {types.length > 0 && (
        <ul className="tags" aria-label="Color types">
          {types.map((type, index) => (
            <li key={`${toText(type)}-${index}`} className="tag">
              {toText(type)}
            </li>
          ))}
        </ul>
      )}
      <Facts
        items={[
          ['Opacity', item.opacity !== undefined ? `${toText(item.opacity)}%` : undefined],
          ['Pallette', pallette ? toText(pallette.name) || palletteId : palletteId],
          ['ID', id],
        ]}
      />
      {created && <p className="created-date">Created {created}</p>}
    </CardShell>
  )
}
