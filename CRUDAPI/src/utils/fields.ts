// The fields a PUT body can change, for each kind of card. They match what each
// server controller reads from a body (and _id, __v, NumberofColors and the dates aren't sent).
import type { JsonObject } from '../types/api'

export const EDITABLE_FIELDS = {
  pallette: ['name', 'Description', 'colorTypes', 'hexcodes'],
  color: ['name', 'colorType', 'hexcode', 'opacity'],
  user: ['fname', 'lname', 'email', 'username'],
  book: ['bookname', 'author'],
}

// A copy with only these fields, and only the ones the item has:
// pickFields({ name: 'Red', opacity: 90, _id: '...' }, ['name', 'opacity']) -> { name: 'Red', opacity: 90 }
export function pickFields(item: JsonObject, fields: string[]): JsonObject {
  return Object.fromEntries(fields.filter((field) => item[field] !== undefined).map((field) => [field, item[field]]))
}
