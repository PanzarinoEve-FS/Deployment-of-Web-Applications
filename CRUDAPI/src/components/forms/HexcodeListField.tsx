'use client'

// A pallette's hex codes: a color picker and a text box for each one, with
// buttons to add and remove them. A pallette needs at least one.
import { toHex } from '../../utils/format'

interface HexcodeListFieldProps {
  idPrefix: string
  hexcodes: string[]
  onChange: (hexcodes: string[]) => void
  error?: string
}

export default function HexcodeListField({ idPrefix, hexcodes, onChange, error }: HexcodeListFieldProps) {
  const update = (index: number, value: string) => onChange(hexcodes.map((code, i) => (i === index ? value : code)))
  const remove = (index: number) => onChange(hexcodes.filter((_, i) => i !== index))
  const add = () => onChange([...hexcodes, '#808080'])

  return (
    <fieldset className={`form-field${error ? ' has-error' : ''}`} aria-describedby={error ? `${idPrefix}-error` : undefined}>
      <legend>
        Hex codes <span className="muted">({hexcodes.length}, the server counts them for NumberofColors)</span>
      </legend>
      <ul className="hexcode-list">
        {hexcodes.map((code, index) => (
          // The position is the key: the codes have no ids, and the same code can be in the list twice.
          <li key={index} className="hexcode-row">
            <input
              type="color"
              value={toHex(code) ?? '#000000'}
              onChange={(event) => update(index, event.target.value)}
              aria-label={`Pick hex code ${index + 1}`}
            />
            <input
              type="text"
              value={code}
              onChange={(event) => update(index, event.target.value)}
              aria-label={`Hex code ${index + 1}`}
              aria-invalid={Boolean(code.trim()) && !toHex(code)}
              spellCheck={false}
              autoCapitalize="off"
            />
            <button
              type="button"
              className="icon-button"
              onClick={() => remove(index)}
              disabled={hexcodes.length === 1}
              aria-label={`Remove hex code ${index + 1}`}
              title="Remove"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="link-button" onClick={add}>
        + Add a hex code
      </button>
      {error && (
        <p id={`${idPrefix}-error`} className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
