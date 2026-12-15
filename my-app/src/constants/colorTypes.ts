/**
 * The 10 color types the API knows, in the CRUD app's order, each with the dot shown on its chip.
 * A color has 1 or 2 of them. A pallette can have as many as it likes.
 */
export const COLOR_TYPES = [
  { value: 'red', dot: '#e53935' },
  { value: 'orange', dot: '#fb8c00' },
  { value: 'yellow', dot: '#fdd835' },
  { value: 'green', dot: '#43a047' },
  { value: 'blue', dot: '#1e88e5' },
  { value: 'purple', dot: '#8e24aa' },
  { value: 'black', dot: '#212121' },
  { value: 'white', dot: '#ffffff' },
  { value: 'brown', dot: '#6d4c41' },
  { value: 'beige', dot: '#e8dcc0' },
] as const;

/** One of the 10 types, like "red". */
export type ColorType = (typeof COLOR_TYPES)[number]['value'];

/** True for one of the 10 types. */
export function isColorType(value: string): value is ColorType {
  return COLOR_TYPES.some(type => type.value === value);
}

/** The color a new hex code starts as, like the CRUD app's. */
export const NEW_HEX = '#ff4500';

/** What "+ Add a hex code" adds: a middle grey. */
export const ADDED_HEX = '#808080';
