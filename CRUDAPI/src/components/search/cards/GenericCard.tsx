// Any other result: its fields as a list. Used for routes that don't have their own card.
import { asObject, toText } from '../../../utils/format'
import CardShell from './CardShell'
import Facts from './Facts'

const MAX_FIELDS = 12
const MAX_LENGTH = 120

// Long values are cut short on the card. The JSON view has the whole thing.
const shorten = (text: string) => (text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH)}…` : text)

export default function GenericCard({ item }: { item: unknown }) {
  const document = asObject(item)
  if (!document) {
    return <CardShell kind="Value" title={shorten(toText(item))} />
  }

  const entries = Object.entries(document)
  return (
    <CardShell kind="Result" title={document.name ?? document.title ?? document.message ?? 'Result'}>
      <Facts items={entries.slice(0, MAX_FIELDS).map(([key, value]): [string, unknown] => [key, shorten(toText(value))])} />
      {entries.length > MAX_FIELDS && <p className="muted">+{entries.length - MAX_FIELDS} more fields in the JSON view</p>}
    </CardShell>
  )
}
