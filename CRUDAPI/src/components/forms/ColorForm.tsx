'use client'

// The form to create or edit a color: its name, 1 or 2 color types, a hex code,
// the opacity, and the pallette it belongs to. The swatch at the top shows the
// color as you change it. onSubmit gets the body and returns { ok, errors }.
import { useId, useState, type FormEvent } from 'react'
import type { PalletteOption } from '../../api/collections'
import type { SaveResult } from '../../hooks/useCollection'
import type { OptionsStatus } from '../../hooks/usePalletteOptions'
import type { Color, FromServer } from '../../types/api'
import {
  checkColorForm,
  colorBody,
  colorFormValues,
  type ColorFormValues,
  type FieldErrors,
} from '../../utils/collectionRules'
import { asObject, toHex, toText } from '../../utils/format'
import FormField from '../FormField'
import Swatch from '../search/cards/Swatch'
import ColorTypePicker from './ColorTypePicker'

// The pallettes for the dropdown. A color's own pallette stays in the list,
// even when it isn't one of the pallettes that were loaded.
function palletteChoices(pallettes: PalletteOption[], current: unknown): PalletteOption[] {
  const own = asObject(current)
  if (!own || pallettes.some((pallette) => pallette._id === own._id)) return pallettes
  return [...pallettes, { _id: toText(own._id), name: toText(own.name) }]
}

interface ColorFormProps {
  color?: FromServer<Color>
  pallettes: PalletteOption[]
  pallettesStatus: OptionsStatus
  submitLabel: string
  onSubmit: (fields: ReturnType<typeof colorBody>) => Promise<SaveResult>
  onCancel?: () => void
}

export default function ColorForm({ color, pallettes, pallettesStatus, submitLabel, onSubmit, onCancel }: ColorFormProps) {
  const idPrefix = useId()
  const [form, setForm] = useState(() => colorFormValues(color))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const choices = palletteChoices(pallettes, color?.pallette)

  // Change one field, and take its message away.
  function setField<K extends keyof ColorFormValues>(name: K, value: ColorFormValues[K]) {
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problems = checkColorForm(form)
    setErrors(problems)
    if (Object.keys(problems).length > 0) return

    setSubmitting(true)
    const result = await onSubmit(colorBody(form))
    setSubmitting(false)
    if (!result.ok) setErrors(result.errors)
    // A new color was made, so the Create form starts over (and keeps the pallette).
    else if (!color?._id) setForm({ ...colorFormValues(null), pallette: form.pallette })
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit} noValidate>
      <div className="color-preview">
        <Swatch hexcode={form.hexcode} opacity={form.opacity} size="large" />
      </div>

      <FormField
        id={`${idPrefix}-name`}
        label="Name"
        name="name"
        value={form.name}
        onChange={(event) => setField('name', event.target.value)}
        error={errors.name}
        hint="Up to 20 characters"
      />

      <ColorTypePicker
        idPrefix={`${idPrefix}-types`}
        value={form.colorType}
        onChange={(types) => setField('colorType', types)}
        error={errors.colorType}
      />

      <div className={`form-field${errors.hexcode ? ' has-error' : ''}`}>
        <label htmlFor={`${idPrefix}-hexcode`}>Hex code</label>
        <div className="hex-input">
          <input
            type="color"
            value={toHex(form.hexcode) ?? '#000000'}
            onChange={(event) => setField('hexcode', event.target.value)}
            aria-label="Pick the color"
          />
          <input
            id={`${idPrefix}-hexcode`}
            type="text"
            value={form.hexcode}
            onChange={(event) => setField('hexcode', event.target.value)}
            aria-invalid={Boolean(errors.hexcode)}
            aria-describedby={errors.hexcode ? `${idPrefix}-hexcode-error` : undefined}
            spellCheck={false}
            autoCapitalize="off"
          />
        </div>
        {errors.hexcode && (
          <p id={`${idPrefix}-hexcode-error`} className="field-error">
            {errors.hexcode}
          </p>
        )}
      </div>

      <div className={`form-field${errors.opacity ? ' has-error' : ''}`}>
        <label htmlFor={`${idPrefix}-opacity`}>
          Opacity <span className="muted">{form.opacity}% (0 is see-through, 100 is solid)</span>
        </label>
        <input
          id={`${idPrefix}-opacity`}
          className="opacity-slider"
          type="range"
          min="0"
          max="100"
          step="1"
          value={form.opacity}
          onChange={(event) => setField('opacity', Number(event.target.value))}
        />
        {errors.opacity && <p className="field-error">{errors.opacity}</p>}
      </div>

      <FormField
        id={`${idPrefix}-pallette`}
        as="select"
        label="Pallette"
        name="pallette"
        value={form.pallette}
        onChange={(event) => setField('pallette', event.target.value)}
        error={errors.pallette || (pallettesStatus === 'error' ? "Couldn't load the pallettes. Is the server running?" : undefined)}
        disabled={pallettesStatus === 'loading'}
      >
        <option value="">{pallettesStatus === 'loading' ? 'Loading the pallettes…' : 'Pick a pallette'}</option>
        {choices.map((pallette) => (
          <option key={pallette._id} value={pallette._id}>
            {pallette.name || pallette._id}
          </option>
        ))}
      </FormField>

      <div className="button-row">
        <button type="submit" className="button button-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="button" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
