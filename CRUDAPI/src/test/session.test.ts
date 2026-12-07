import { describe, expect, test } from 'vitest'
import { clearSession, getToken, restoreSession, saveSession, tokenExpiresAt } from '../api/session'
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
  test('saveSession keeps it for the requests and for the next page load', () => {
    const token = makeToken({ exp: inSeconds(3600) })
    saveSession({ token, user: ada })
    expect(getToken()).toBe(token)
    expect(restoreSession()).toEqual({ session: { token, user: ada }, expired: false })

    clearSession()
    expect(getToken()).toBeNull()
    expect(restoreSession()).toEqual({ session: null, expired: false })
  })

  test('a token that already ran out is not loaded, and says it expired', () => {
    saveSession({ token: makeToken({ exp: inSeconds(-60) }), user: ada })
    expect(restoreSession()).toEqual({ session: null, expired: true })
    expect(getToken()).toBeNull()
  })

  test('broken saved data is ignored', () => {
    localStorage.setItem('color-pallettes-session', '{not json')
    expect(restoreSession()).toEqual({ session: null, expired: false })
  })
})
