// Helpers for showing values from the API on the screen.
// Same as the CRUD app's (CRUDAPI/src/utils/format.ts).

/** One document from the API, like a color or a user: any JSON object. */
export type JsonObject = Record<string, unknown>;

/**
 * A 6-digit hex code in lowercase, with a #. Anything else gives null.
 * - "FF4500" → "#ff4500"
 * - "#ff4500" → "#ff4500"
 */
export function toHex(value: unknown): string | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(value ?? '').trim());
  return match ? `#${match[1].toLowerCase()}` : null;
}

/** Any value as text that's safe to show. Objects become JSON, and nothing becomes "". */
export function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * A date from the API in the phone's own format, like "11/19/2026, 7:41 PM".
 * Text that isn't a date stays as it is.
 */
export function formatDate(value: unknown): string {
  const date = new Date(toText(value));
  return Number.isNaN(date.getTime()) ? toText(value) : date.toLocaleString();
}

/** A user's initials, for the square on their card: "Ada Lovelace" → "AL". */
export function initials(user: { fname?: unknown; lname?: unknown }): string {
  const first = toText(user.fname).charAt(0);
  const last = toText(user.lname).charAt(0);
  return `${first}${last}`.toUpperCase() || '?';
}

/** A JSON object, or null for anything else (a list, text, a number or nothing). */
export function asObject(value: unknown): JsonObject | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as JsonObject) : null;
}
