// The login in this browser: { token, user }.
// The session itself is kept on the server, as a file (server/services/sessionService.ts),
// so the browser only saves the token in localStorage, not the user. That's what keeps
// a page reload from logging you out. No cookies are used: the token goes in the
// Authorization header (services/auth-header.ts).
// AuthService (services/auth.service.ts) saves it when you sign up or log in and clears
// it when you log out, and AuthProvider (context/AuthProvider.tsx) keeps it in step with
// the login it shows. Only the browser has localStorage, so this only runs there.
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

// The token saved from the last visit: { session, expired }.
// session is { token, user: null }, since only the token is saved. AuthProvider asks the
// server who it's for (GET /auth/me). session is null when nothing is saved, and a token
// that already ran out isn't kept (expired is then true, so the login page can say so).
export function restoreSession(): { session: Session | null; expired: boolean } {
  const token = asObject(readJSON(KEY))?.token
  if (typeof token !== 'string' || token === '') {
    clearSession()
    return { session: null, expired: false }
  }
  if (isExpired(token)) {
    clearSession()
    return { session: null, expired: true }
  }
  current = { token, user: null }
  return { session: current, expired: false }
}

// Keep the login for the requests, and save its token for the next page load.
export function saveSession(session: Session): void {
  current = session
  writeJSON(KEY, { token: session.token })
}

// Forget the login. keepSaved leaves the token in localStorage, so the next page
// load tries it again (for when the server can't be reached to check it).
export function clearSession({ keepSaved = false }: { keepSaved?: boolean } = {}): void {
  current = null
  if (!keepSaved) removeItem(KEY)
}

// The login right now, or null when no one is logged in.
export function getSession(): Session | null {
  return current
}

// What to do when the API turns the login's token down (a 401), like after the server
// forgot its logins. AuthProvider sets it to log out, so the page goes to Login, which
// says the login expired.
let onTokenRefused: (() => void) | null = null

export function setTokenRefusedHandler(handler: (() => void) | null): void {
  onTokenRefused = handler
}

// A request sent with this token got a 401 (api/explorer.ts). Only the login that's still
// in use ends: the answer to a request from an older login changes nothing.
export function tokenRefused(token: string): void {
  if (current?.token === token) onTokenRefused?.()
}
