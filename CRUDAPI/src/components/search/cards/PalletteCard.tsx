'use client'

// A pallette from /pallettes: its hex codes as swatches, and the colors in it
// when GET pallettes/:id filled them in.
import { SERVER_PAGE_SIZE } from '../../../config'
import { newColorFor } from '../../../utils/examples'
import { EDITABLE_FIELDS, pickFields } from '../../../utils/fields'
import { asObject, formatDay, toText } from '../../../utils/format'
import CardButton from './CardButton'
import CardShell from './CardShell'
import Facts from './Facts'
import Swatch, { SwatchStrip } from './Swatch'
import type { CardProps } from './types'

export default function PalletteCard({ item, actions }: CardProps) {
  const id = typeof item._id === 'string' ? item._id : null
  const hexcodes = Array.isArray(item.hexcodes) ? item.hexcodes : []
  const colors: unknown[] | null = Array.isArray(item.color) ? item.color : null
  const name = toText(item.name) || 'this pallette'
  const created = formatDay(item.created_at)

  const buttons = id && (
    <>
      <CardButton onClick={() => actions.view(`pallettes/${id}`)}>View</CardButton>
      <CardButton onClick={() => actions.view(`colors?pallette=${id}&page=1&limit=${SERVER_PAGE_SIZE}`)}>Colors</CardButton>
      <CardButton onClick={() => actions.load('POST', 'colors', newColorFor(id))}>Add color</CardButton>
      <CardButton onClick={() => actions.edit(`pallettes/${id}`, pickFields(item, EDITABLE_FIELDS.pallette))}>Edit</CardButton>
      <CardButton danger onClick={() => actions.remove(`pallettes/${id}`, `the pallette "${name}" and its colors`)}>
        Delete
      </CardButton>
    </>
  )

  return (
    <CardShell kind="Pallette" title={item.name} subtitle={toText(item.Description)} buttons={buttons}>
      {hexcodes.length > 0 && <SwatchStrip hexcodes={hexcodes} />}
      <Facts
        items={[
          ['Colors', item.NumberofColors],
          ['Types', item.colorTypes],
          ['ID', id],
        ]}
      />
      {created && <p className="created-date">Created {created}</p>}
      {colors && (
        <div className="card-section">
          <h4>
            {colors.length} {colors.length === 1 ? 'color' : 'colors'} in this pallette
          </h4>
          {colors.length === 0 ? (
            <p className="muted">No colors yet. Use Add color to make one.</p>
          ) : (
            <ul className="color-list">
              {colors.map((entry, index) => {
                const color = asObject(entry)
                return (
                  <li key={toText(color?._id) || index}>
                    <Swatch hexcode={color?.hexcode} opacity={color?.opacity} />
                    <span>{toText(color?.name)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </CardShell>
  )
}
