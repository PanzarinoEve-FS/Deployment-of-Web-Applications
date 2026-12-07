'use client'

// The Search Colors page: every color in the database, searched with the search
// bar or the pallette dropdown. The Create form makes a new one, and Edit and ×
// next to each color change or delete it. The list loads again after every change.
import type { ChangeEvent } from 'react'
import CollectionShell from '../../components/collections/CollectionShell'
import ColorListItem from '../../components/collections/ColorListItem'
import ColorForm from '../../components/forms/ColorForm'
import Link from '../../components/Link'
import { LIST_PAGE_SIZE } from '../../config'
import { useCollection } from '../../hooks/useCollection'
import { usePalletteOptions } from '../../hooks/usePalletteOptions'
import type { Color, FromServer } from '../../types/api'
import type { QuickQuery } from '../../utils/examples'
import { asObject, toText } from '../../utils/format'
import { paramValue } from '../../utils/paths'

const page1 = `page=1&limit=${LIST_PAGE_SIZE}`
const QUERY = `colors?sort=name&${page1}`

// One-click searches, using the query strings from module 3.
const EXAMPLES: QuickQuery[] = [
  { label: 'A to Z', path: QUERY },
  { label: 'Blue or green', path: `colors?colorType[in]=blue,green&sort=name&${page1}` },
  { label: 'Dark shades', path: `colors?colorType=black&sort=name&${page1}` },
  { label: 'Most see-through first', path: `colors?sort=opacity,name&${page1}` },
  { label: 'Newest first', path: `colors?sort=-_id&${page1}` },
]

// Only plain objects can be list items.
const isDocument = (item: unknown): item is FromServer<Color> => asObject(item) !== null

export default function ColorsPage() {
  const collection = useCollection({ route: 'colors', defaultQuery: QUERY })
  const { pallettes, status: pallettesStatus } = usePalletteOptions()
  const { state } = collection

  // The dropdown shows which pallette the list is filtered to, if any.
  const filteredTo = paramValue(state.listPath, 'pallette') ?? ''
  const filterValue = pallettes.some((pallette) => pallette._id === filteredTo) ? filteredTo : ''

  // Pick a pallette to see only its colors, or "All pallettes" for every color.
  function filterByPallette(event: ChangeEvent<HTMLSelectElement>) {
    const id = event.target.value
    collection.search(id ? `colors?pallette=${id}&sort=name&${page1}` : QUERY)
  }

  const palletteFilter = (
    <>
      <label className="visually-hidden" htmlFor="pallette-filter">
        Show the colors in
      </label>
      <select
        id="pallette-filter"
        className="example-select"
        value={filterValue}
        onChange={filterByPallette}
        disabled={pallettesStatus !== 'ready' || state.loadingList}
      >
        <option value="">All pallettes</option>
        {pallettes.map((pallette) => (
          <option key={pallette._id} value={pallette._id}>
            {pallette.name || pallette._id}
          </option>
        ))}
      </select>
    </>
  )

  const createForm = (
    <section className="form-card" aria-labelledby="create-color-title">
      <h2 id="create-color-title">Create a color</h2>
      {pallettesStatus === 'ready' && pallettes.length === 0 ? (
        <p>
          A color has to belong to a pallette, so make a pallette first on <Link href="/pallettes">Search Pallettes</Link>.
        </p>
      ) : (
        <ColorForm pallettes={pallettes} pallettesStatus={pallettesStatus} submitLabel="Create color" onSubmit={collection.create} />
      )}
    </section>
  )

  return (
    <CollectionShell
      title="Search Colors"
      intro="Every color in the database. Search it with a query string or the pallette dropdown, make a new one with the Create form, or use Edit and × next to a color to change or delete it."
      route="colors"
      noun="color"
      collection={collection}
      examples={EXAMPLES}
      filters={palletteFilter}
      aside={createForm}
    >
      <ul className="entity-list">
        {state.items.filter(isDocument).map((color, index) => (
          <ColorListItem
            key={toText(color._id) || index}
            color={color}
            editing={state.editingId !== null && color._id === state.editingId}
            pallettes={pallettes}
            pallettesStatus={pallettesStatus}
            onEdit={collection.startEdit}
            onCancelEdit={collection.stopEdit}
            onSave={collection.update}
            onDelete={collection.remove}
          />
        ))}
      </ul>
    </CollectionShell>
  )
}
