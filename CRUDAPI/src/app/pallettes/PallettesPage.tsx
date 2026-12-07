'use client'

// The Search Pallettes page: every pallette in the database, searched with the
// search bar. The Create form makes a new one, and Edit and × next to each
// pallette change or delete it. The list loads again after every change.
import CollectionShell from '../../components/collections/CollectionShell'
import PalletteListItem from '../../components/collections/PalletteListItem'
import PalletteForm from '../../components/forms/PalletteForm'
import { LIST_PAGE_SIZE } from '../../config'
import { useCollection } from '../../hooks/useCollection'
import { useNavigate } from '../../hooks/useNavigate'
import type { FromServer, Pallette } from '../../types/api'
import type { QuickQuery } from '../../utils/examples'
import { asObject, toText } from '../../utils/format'

const page1 = `page=1&limit=${LIST_PAGE_SIZE}`
const QUERY = `pallettes?sort=name&${page1}`

// One-click searches, using the query strings from module 3.
const EXAMPLES: QuickQuery[] = [
  { label: 'A to Z', path: QUERY },
  { label: 'Z to A', path: `pallettes?sort=-name&${page1}` },
  { label: 'Most hex codes first', path: `pallettes?sort=-NumberofColors,name&${page1}` },
  { label: 'Newest first', path: `pallettes?sort=-_id&${page1}` },
]

// Only plain objects can be list items.
const isDocument = (item: unknown): item is FromServer<Pallette> => asObject(item) !== null

export default function PallettesPage() {
  const navigate = useNavigate()
  const collection = useCollection({ route: 'pallettes', defaultQuery: QUERY })
  const { state } = collection

  // Colors next to a pallette opens Search Colors with only that pallette's colors.
  function showColors(id: string) {
    navigate('/colors', { state: { query: `colors?pallette=${id}&sort=name&${page1}` } })
  }

  const createForm = (
    <section className="form-card" aria-labelledby="create-pallette-title">
      <h2 id="create-pallette-title">Create a pallette</h2>
      <PalletteForm submitLabel="Create pallette" onSubmit={collection.create} />
    </section>
  )

  return (
    <CollectionShell
      title="Search Pallettes"
      intro="Every pallette in the database. Search it with a query string, make a new one with the Create form, or use Edit and × next to a pallette to change or delete it."
      route="pallettes"
      noun="pallette"
      collection={collection}
      examples={EXAMPLES}
      aside={createForm}
    >
      <ul className="entity-list">
        {state.items.filter(isDocument).map((pallette, index) => (
          <PalletteListItem
            key={toText(pallette._id) || index}
            pallette={pallette}
            editing={state.editingId !== null && pallette._id === state.editingId}
            onEdit={collection.startEdit}
            onCancelEdit={collection.stopEdit}
            onSave={collection.update}
            onDelete={collection.remove}
            onShowColors={showColors}
          />
        ))}
      </ul>
    </CollectionShell>
  )
}
