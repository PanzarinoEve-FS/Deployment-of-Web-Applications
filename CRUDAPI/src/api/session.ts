// The login session: { token, user }.
// It's kept in memory for the requests, and in localStorage so a page reload
// doesn't log you out. AuthProvider (context/AuthProvider.tsx) is the only thing that changes it.
// Only the browser has localStorage, so this only runs there.
import type { Session, User } from '../types/api'
import { asObject } from '../utils/format'
import { readJSON, removeItem, writeJSON } from '../utils/storage'
import { SESSION_KEY as KEY } from '../utils/storageKeys'

let current: Session | null = null

// True when a value from the server or localStorage looks like a user: { id, username, ... }.
export function isUser(value: unknown): value is User {
  const user = asObject(value)
  return user !== null && typeof user.id === 'number' && typeof user.username === 'string'
}

// When the token runs out, in milliseconds (like Date.now()), or null if it can't be read.
// A JWT is 3 parts split by dots, and the middle one is JSON in base64url.
export function tokenExpiresAt(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload)) as { exp?: unknown }
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

function isExpired(token: string): boolean {
  const expiresAt = tokenExpiresAt(token)
  return expiresAt !== null && expiresAt <= Date.now()
}

// The saved session from the last visit: { session, expired }.
// session is null when there isn't one, and a token that already ran out isn't kept (expired is then true, so the login page can say so).
export function restoreSession(): { session: Session | null; expired: boolean } {
  const saved = asObject(readJSON(KEY))
  const token = saved?.token
  const user = saved?.user
  if (typeof token !== 'string' || !isUser(user)) {
    clearSession()
    return { session: null, expired: false }
  }
  if (isExpired(token)) {
    clearSession()
    return { session: null, expired: true }
  }
  current = { token, user }
  return { session: current, expired: false }
}

export function saveSession(session: Session): void {
  current = session
  writeJSON(KEY, session)
}

export function clearSession(): void {
  current = null
  removeItem(KEY)
}

export function getSession(): Session | null {
  return current
}

// The token every request sends (api/client.ts), or null when no one is logged in.
export function getToken(): string | null {
  return current?.token ?? null
}
