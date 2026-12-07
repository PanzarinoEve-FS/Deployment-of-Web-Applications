import { describe, expect, test } from 'vitest'
import { authReducer, initialAuthState } from '../reducers/authReducer'
import { ada } from './helpers/ada'

describe('authReducer', () => {
  test('a saved session starts as checking, and no session starts as a guest', () => {
    expect(initialAuthState({ token: 't', user: ada })).toEqual({ status: 'checking', user: ada, token: 't', notice: null })
    expect(initialAuthState(null)).toEqual({ status: 'guest', user: null, token: null, notice: null })
  })

  test('LOGGED_IN, then USER_UPDATED, then LOGGED_OUT with a notice', () => {
    let state = authReducer(initialAuthState(null), { type: 'LOGGED_IN', token: 't', user: ada })
    expect(state).toEqual({ status: 'authenticated', user: ada, token: 't', notice: null })

    state = authReducer(state, { type: 'USER_UPDATED', user: { ...ada, lname: 'King' } })
    expect(state.user?.lname).toBe('King')

    state = authReducer(state, { type: 'LOGGED_OUT', notice: 'Your login has expired. Log in again.' })
    expect(state).toEqual({ status: 'guest', user: null, token: null, notice: 'Your login has expired. Log in again.' })

    expect(authReducer(state, { type: 'CLEAR_NOTICE' }).notice).toBeNull()
  })

  test('CHECKED keeps the token and uses the fresh user', () => {
    const state = authReducer(initialAuthState({ token: 't', user: ada }), { type: 'CHECKED', user: { ...ada, fname: 'Augusta' } })
    expect(state).toMatchObject({ status: 'authenticated', token: 't', user: { fname: 'Augusta' } })
  })
})
