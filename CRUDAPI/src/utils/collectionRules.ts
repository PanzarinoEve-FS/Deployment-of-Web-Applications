// The rules for a pallette and a color, the same as the server's models
// (server/models/Pallette.ts and Color.ts), so the Create and Edit forms
// catch most mistakes before they're sent. The server still checks everything.
import type { ServerResponse } from '../api/explorer'
import type { Color, FromServer, Pallette } from '../types/api'
import { asObject, toText } from './format'

// The 10 color types a color can have (1 or 2 of them).
export const COLOR_TYPES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'black', 'white', 'brown', 'beige']

// 6 hex digits, with or without the #.
const HEX = /^#?[0-9a-f]{6}$/i

// A message for each field that's wrong, like { name: 'Name is required' }.
export type FieldErrors = Partial<Record<string, string>>

// An _id from a populated pallette ({ _id, name }) or a plain _id string.
const idOf = (value: unknown): string => {
  const pallette = asObject(value)
  return pallette ? toText(pallette._id) : toText(value)
}

// --- Pallettes ---

// What the pallette form holds.
export interface PalletteFormValues {
  name: string
  Description: string
  colorTypes: string[]
  hexcodes: string[]
}

// A pallette saves its color types as one string, so the form splits it into the
// types to pick: "Red, White, Black" -> ['red', 'white', 'black']
export function splitColorTypes(text: unknown): string[] {
  const types = toText(text)
    .split(',')
    .map((type) => type.trim().toLowerCase())
    .filter(Boolean)
  return [...new Set(types)]
}

// A pallette from the server -> what the form starts with. A new pallette starts with one hex code.
export function palletteFormValues(pallette?: FromServer<Pallette> | null): PalletteFormValues {
  const hexcodes = Array.isArray(pallette?.hexcodes) ? pallette.hexcodes.map(toText) : []
  return {
    name: toText(pallette?.name),
    Description: toText(pallette?.Description),
    colorTypes: splitColorTypes(pallette?.colorTypes),
    hexcodes: hexcodes.length > 0 ? hexcodes : ['#ff4500'],
  }
}

// The color types to pick from: the 10, plus any other type an older pallette has
// (like "teal"), so saving it doesn't lose that one.
export function colorTypeChoices(picked: string[]): string[] {
  return [...COLOR_TYPES, ...picked.filter((type) => !COLOR_TYPES.includes(type))]
}

// Returns a message for each field that's wrong. Empty when it's all fine.
export function checkPalletteForm(form: PalletteFormValues): FieldErrors {
  const errors: FieldErrors = {}

  const name = form.name.trim()
  if (!name) errors.name = 'Name is required'
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters'
  else if (name.length > 30) errors.name = 'Name must be 30 characters or fewer'

  const description = form.Description.trim()
  if (!description) errors.Description = 'Description is required'
  else if (description.length > 255) errors.Description = 'Description must be 255 characters or fewer'

  // Any number of color types, but at least one.
  if (form.colorTypes.length === 0) errors.colorTypes = 'Pick at least one color type'
  else if (form.colorTypes.join(', ').length > 999) errors.colorTypes = 'Color types must be 999 characters or fewer'

  const hexcodes = form.hexcodes.map((code) => code.trim()).filter(Boolean)
  if (hexcodes.length === 0) errors.hexcodes = 'Add at least one hex code'
  else if (hexcodes.some((code) => !HEX.test(code))) errors.hexcodes = 'Every hex code needs 6 hex digits, like #ff4500'
  else if (hexcodes.length > 999) errors.hexcodes = 'A pallette can have 999 hex codes at most'

  return errors
}

// The form -> the body the server reads.
// The picked color types go back into one string, like "red, white, black".
// NumberofColors isn't sent, the server counts it.
export function palletteBody(form: PalletteFormValues) {
  return {
    name: form.name.trim(),
    Description: form.Description.trim(),
    colorTypes: form.colorTypes.join(', '),
    hexcodes: form.hexcodes.map((code) => code.trim()).filter(Boolean),
  }
}

// --- Colors ---

// What the color form holds. pallette is the pallette's _id.
export interface ColorFormValues {
  name: string
  colorType: string[]
  hexcode: string
  opacity: number
  pallette: string
}

// A color from the server -> what the form starts with.
export function colorFormValues(color?: FromServer<Color> | null): ColorFormValues {
  const raw = color?.colorType
  const types: unknown[] = Array.isArray(raw) ? raw : raw ? [raw] : []
  const opacity = Number(color?.opacity)
  return {
    name: toText(color?.name),
    colorType: types.map((type) => toText(type).toLowerCase()).filter((type) => COLOR_TYPES.includes(type)),
    hexcode: color?.hexcode ? toText(color.hexcode) : '#ff4500',
    opacity: color?.opacity !== undefined && Number.isFinite(opacity) ? opacity : 100,
    pallette: idOf(color?.pallette),
  }
}

// Returns a message for each field that's wrong. Empty when it's all fine.
export function checkColorForm(form: ColorFormValues): FieldErrors {
  const errors: FieldErrors = {}

  const name = form.name.trim()
  if (!name) errors.name = 'Name is required'
  else if (name.length > 20) errors.name = 'Name must be 20 characters or fewer'

  const types = form.colorType
  const goodTypes = types.every((type) => COLOR_TYPES.includes(type)) && new Set(types).size === types.length
  if (types.length < 1 || types.length > 2 || !goodTypes) errors.colorType = 'Pick 1 or 2 color types'

  if (!HEX.test(form.hexcode.trim())) errors.hexcode = 'Use 6 hex digits, like #ff4500'

  const opacity = Number(form.opacity)
  if (String(form.opacity).trim() === '' || !Number.isFinite(opacity) || opacity < 0 || opacity > 100) {
    errors.opacity = 'Opacity must be a number from 0 to 100'
  }

  if (!form.pallette) errors.pallette = 'Pick the pallette this color belongs to'

  return errors
}

// The form -> the body the server reads.
export function colorBody(form: ColorFormValues) {
  return {
    name: form.name.trim(),
    colorType: form.colorType,
    hexcode: form.hexcode.trim(),
    opacity: Number(form.opacity),
    pallette: form.pallette,
  }
}

// --- Server messages ---

// The server's field messages from a 400 (or a 409 for a taken name), for the form.
// A field in a list is named by its place, like "hexcodes.2", so it goes on "hexcodes".
export function formErrorsFrom(response: ServerResponse | null): FieldErrors {
  const errors: FieldErrors = {}
  const body = asObject(response?.data)
  const raw = asObject(body?.errors)
  if (raw) {
    for (const [key, message] of Object.entries(raw)) {
      const field = key.split('.')[0]
      if (!errors[field]) errors[field] = toText(message)
    }
  }
  if (response?.status === 409 && !errors.name) errors.name = toText(body?.message)
  return errors
}
