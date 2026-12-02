// Small helpers for showing values from the server on the screen.
import type { JsonObject, Pagination } from '../types/api'

// The words for the common status codes, for when the browser doesn't send them.
const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Payload Too Large',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  504: 'Gateway Timeout',
}

// 404 -> "404 Not Found"
export function statusLabel(status: number, statusText?: string): string {
  return `${status} ${statusText || STATUS_TEXT[status] || ''}`.trim()
}

// 201 -> "status-2xx", which colors it green. 4xx is orange and 5xx is red.
export function statusClass(status: number): string {
  return `status-${String(status).charAt(0)}xx`
}

// 1536 -> "1.5 KB"
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes)) return ''
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
}

// "FF4500" or "#ff4500" -> "#ff4500". Anything that isn't a 6-digit hex code -> null.
export function toHex(value: unknown): string | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(value ?? '').trim())
  return match ? `#${match[1].toLowerCase()}` : null
}

// Any value as text that's safe to show. React can't show an object, so it's turned into JSON.
export function toText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

// A date from the server in the user's own format, like "11/19/2026, 7:41 PM".
export function formatDate(value: unknown): string {
  const date = new Date(toText(value))
  return Number.isNaN(date.getTime()) ? toText(value) : date.toLocaleString()
}

// Just the day, like "Dec 2, 2026" for created_at. '' when it isn't a date.
export function formatDay(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

// "Ada Lovelace" -> "AL", for the round avatar on a user card.
export function initials(user: { fname?: unknown; lname?: unknown } | null | undefined): string {
  const first = toText(user?.fname).charAt(0)
  const last = toText(user?.lname).charAt(0)
  return `${first}${last}`.toUpperCase() || '?'
}

// A JSON object, or null for anything else (a list, text, a number or nothing).
export function asObject(value: unknown): JsonObject | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as JsonObject) : null
}

// The documents in a response body: a list for GET all, one document for the rest.
export function itemsOf(body: unknown): unknown[] {
  const data = asObject(body)?.data
  if (Array.isArray(data)) return data
  if (data !== undefined && data !== null) return [data]
  return []
}

// The "pagination" part of a response body, or null when it isn't there (no page=N).
export function paginationOf(body: unknown): Pagination | null {
  const { page, limit, totalPages, prev, next } = asObject(asObject(body)?.pagination) ?? {}
  if (typeof page !== 'number' || typeof totalPages !== 'number' || !Number.isFinite(totalPages)) return null
  return {
    page,
    limit: typeof limit === 'number' ? limit : 0,
    totalPages,
    prev: typeof prev === 'string' ? prev : null,
    next: typeof next === 'string' ? next : null,
  }
}
