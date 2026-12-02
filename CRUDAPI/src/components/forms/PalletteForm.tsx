'use client'

// The form to create or edit a pallette: its name, Description, color types (as many
// as you like) and hex codes. NumberofColors isn't on the form, since the server counts
// it from the hex codes. onSubmit gets the body and returns { ok, errors }, so the
// server's messages show next to their fields.
import { useId, useState, type FormEvent } from 'react'
import type { SaveResult } from '../../hooks/useCollection'
import type { FromServer, Pallette } from '../../types/api'
import {
  checkPalletteForm,
  colorTypeChoices,
  palletteBody,
  palletteFormValues,
  type FieldErrors,
  type PalletteFormValues,
} from '../../utils/collectionRules'
import FormField from '../FormField'
import ColorTypePicker from './ColorTypePicker'
import HexcodeListField from './HexcodeListField'

interface PalletteFormProps {
  pallette?: FromServer<Pallette>
  submitLabel: string
  onSubmit: (fields: ReturnType<typeof palletteBody>) => Promise<SaveResult>
  onCancel?: () => void
}

export default function PalletteForm({ pallette, submitLabel, onSubmit, onCancel }: PalletteFormProps) {
  const idPrefix = useId()
  const [start] = useState(() => palletteFormValues(pallette))
  const [form, setForm] = useState(start)
  // The 10 color types, plus any other type this pallette already had.
  const typeChoices = colorTypeChoices(start.colorTypes)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  // Change one field, and take its message away.
  function setField<K extends keyof PalletteFormValues>(name: K, value: PalletteFormValues[K]) {
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problems = checkPalletteForm(form)
    setErrors(problems)
    if (Object.keys(problems).length > 0) return

    setSubmitting(true)
    const result = await onSubmit(palletteBody(form))
    setSubmitting(false)
    if (!result.ok) setErrors(result.errors)
    // A new pallette was made, so the Create form starts over.
    else if (!pallette) setForm(palletteFormValues(null))
  }

  return (
    <form className="entity-form" onSubmit={handleSubmit} noValidate>
      <FormField
        id={`${idPrefix}-name`}
        label="Name"
        name="name"
        value={form.name}
        onChange={(event) => setField('name', event.target.value)}
        error={errors.name}
        hint="2 to 30 characters. No two pallettes can have the same name."
      />
      <FormField
        id={`${idPrefix}-description`}
        as="textarea"
        rows={3}
        label="Description"
        name="Description"
        value={form.Description}
        onChange={(event) => setField('Description', event.target.value)}
        error={errors.Description}
        hint="Up to 255 characters"
      />
      <ColorTypePicker
        idPrefix={`${idPrefix}-types`}
        value={form.colorTypes}
        onChange={(types) => setField('colorTypes', types)}
        error={errors.colorTypes}
        max={Infinity}
        hint="pick as many as you like"
        options={typeChoices}
      />
      <HexcodeListField
        idPrefix={`${idPrefix}-hexcodes`}
        hexcodes={form.hexcodes}
        onChange={(codes) => setField('hexcodes', codes)}
        error={errors.hexcodes}
      />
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
