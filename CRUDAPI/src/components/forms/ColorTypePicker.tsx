'use client'

// Pick color types from the 10 the server knows. A color can have 1 or 2 (max={2}),
// and a pallette can have as many as it likes (max={Infinity}). Once max are picked,
// the others are off until one is unpicked.
import { COLOR_TYPES } from '../../utils/collectionRules'

// A dot of each type's color, next to its name.
const TYPE_COLORS: Record<string, string> = {
  red: '#e53935',
  orange: '#fb8c00',
  yellow: '#fdd835',
  green: '#43a047',
  blue: '#1e88e5',
  purple: '#8e24aa',
  black: '#212121',
  white: '#ffffff',
  brown: '#6d4c41',
  beige: '#e8dcc0',
}

interface ColorTypePickerProps {
  idPrefix: string
  value: string[]
  onChange: (types: string[]) => void
  error?: string
  max?: number
  hint?: string
  options?: string[]
}

export default function ColorTypePicker({ idPrefix, value, onChange, error, max = 2, hint = 'pick 1 or 2', options = COLOR_TYPES }: ColorTypePickerProps) {
  const full = value.length >= max

  function toggle(type: string) {
    onChange(value.includes(type) ? value.filter((picked) => picked !== type) : [...value, type])
  }

  return (
    <fieldset className={`form-field${error ? ' has-error' : ''}`} aria-describedby={error ? `${idPrefix}-error` : undefined}>
      <legend>
        Color types <span className="muted">{hint}</span>
      </legend>
      <div className="type-picker">
        {options.map((type) => {
          const picked = value.includes(type)
          return (
            <label key={type} className={`type-chip${picked ? ' is-picked' : ''}`}>
              <input type="checkbox" checked={picked} onChange={() => toggle(type)} disabled={!picked && full} />
              <span className="type-dot" style={{ backgroundColor: TYPE_COLORS[type] ?? 'transparent' }} aria-hidden="true" />
              {type}
            </label>
          )
        })}
      </div>
      {error && (
        <p id={`${idPrefix}-error`} className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
