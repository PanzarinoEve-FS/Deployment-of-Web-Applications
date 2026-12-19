import { describe, expect, test } from 'vitest'
import { clearSession, getSession, restoreSession, saveSession, tokenExpiresAt } from '../api/session'
import { SESSION_KEY } from '../utils/storageKeys'
import { ada } from './helpers/ada'

// A JWT with this payload. The signature isn't checked on the client, so any text works.
const makeToken = (payload: object) => `header.${btoa(JSON.stringify(payload)).replace(/=+$/, '')}.signature`
const inSeconds = (seconds: number) => Math.floor(Date.now() / 1000) + seconds

describe('tokenExpiresAt', () => {
  test('reads exp from the token, in milliseconds', () => {
    expect(tokenExpiresAt(makeToken({ exp: 1800000000 }))).toBe(1800000000000)
  })

  test("is null for a token it can't read", () => {
    expect(tokenExpiresAt('not-a-token')).toBeNull()
    expect(tokenExpiresAt(makeToken({ sub: '1' }))).toBeNull()
  })
})

describe('the saved session', () => {
  // What's saved in localStorage, or null.
  const saved = () => JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')

  test('saveSession keeps the login for the requests, and saves only its token for the next page load', () => {
    const token = makeToken({ exp: inSeconds(3600) })
    saveSession({ token, user: ada })
    expect(getSession()).toEqual({ token, user: ada })
    // The server keeps the session, so the user isn't saved in the browser.
    expect(saved()).toEqual({ token })

    // After a reload only the token comes back, and the server says who it's for.
    expect(restoreSession()).toEqual({ session: { token, user: null }, expired: false })
    expect(getSession()).toEqual({ token, user: null })

    clearSession()
    expect(getSession()).toBeNull()
    expect(saved()).toBeNull()
    expect(restoreSession()).toEqual({ session: null, expired: false })
  })

  test('clearSession with keepSaved forgets the login for now, and the next page load tries the token again', () => {
    const token = makeToken({ exp: inSeconds(3600) })
    saveSession({ token, user: ada })

    clearSession({ keepSaved: true })

    expect(getSession()).toBeNull()
    expect(saved()).toEqual({ token })
    expect(restoreSession()).toEqual({ session: { token, user: null }, expired: false })
  })

  test('a token that already ran out is not loaded, and says it expired', () => {
    saveSession({ token: makeToken({ exp: inSeconds(-60) }), user: ada })
    expect(restoreSession()).toEqual({ session: null, expired: true })
    expect(getSession()).toBeNull()
    expect(saved()).toBeNull()
  })

  test('a login saved before the sessions moved to the server only brings back its token', () => {
    const token = makeToken({ exp: inSeconds(3600) })
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user: ada }))
    expect(restoreSession()).toEqual({ session: { token, user: null }, expired: false })
  })

  test('broken saved data is ignored', () => {
    for (const broken of ['{not json', JSON.stringify({ user: ada }), JSON.stringify({ token: '' }), JSON.stringify({ token: 7 }), '"token"']) {
      localStorage.setItem(SESSION_KEY, broken)
      expect(restoreSession()).toEqual({ session: null, expired: false })
      expect(saved()).toBeNull()
    }
  })
})
