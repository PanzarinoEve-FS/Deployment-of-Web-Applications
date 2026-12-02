// A list of label and value pairs on a card. Missing values are left out, so a
// select that dropped a field doesn't leave an empty row.
import { toText } from '../../../utils/format'

export default function Facts({ items }: { items: Array<[string, unknown]> }) {
  const shown = items.filter(([, value]) => value !== undefined && value !== null && value !== '')
  if (shown.length === 0) return null

  return (
    <dl className="facts">
      {shown.map(([label, value]) => (
        <div key={label} className="fact">
          <dt>{label}</dt>
          <dd>{toText(value)}</dd>
        </div>
      ))}
    </dl>
  )
}
