import { describe, expect, test } from 'vitest'
import {
  HISTORY_SIZE,
  explorerReducer,
  hidePasswords,
  initialExplorerState,
  restoreExplorerState,
  savedPart,
  type ExplorerRequest,
  type ExplorerState,
} from '../reducers/explorerReducer'

const listResponse = {
  status: 200,
  statusText: 'OK',
  data: { message: 'Get all pallettes', data: [{ _id: 'a1', name: 'Ocean' }], pagination: { page: 1, totalPages: 2 } },
  timeMs: 12,
  sizeBytes: 100,
  at: 1,
}

describe('explorerReducer', () => {
  test('SEND_STARTED shows the request in the bar and starts loading', () => {
    const state = explorerReducer(initialExplorerState, {
      type: 'SEND_STARTED',
      request: { method: 'DELETE', path: 'colors/c1', body: '' },
    })
    expect(state).toMatchObject({ method: 'DELETE', path: 'colors/c1', loading: true, networkError: '' })
  })

  test('SEND_SUCCEEDED keeps the response, adds it to the history and remembers the list', () => {
    const request: ExplorerRequest = { method: 'GET', path: 'pallettes?page=1', body: '' }
    const state = explorerReducer({ ...initialExplorerState, cardPage: 3, loading: true }, { type: 'SEND_SUCCEEDED', request, response: listResponse })

    expect(state.loading).toBe(false)
    expect(state.cardPage).toBe(1)
    expect(state.response).toMatchObject({ status: 200, method: 'GET', path: 'pallettes?page=1' })
    expect(state.history[0]).toEqual({ method: 'GET', path: 'pallettes?page=1', body: '', status: 200, at: 1 })
    expect(state.lastList).toBe('pallettes?page=1')
  })

  test('a response that is not a list keeps the last list for "Back to results"', () => {
    const before = { ...initialExplorerState, lastList: 'pallettes?page=1' }
    const state = explorerReducer(before, {
      type: 'SEND_SUCCEEDED',
      request: { method: 'GET', path: 'pallettes/a1', body: '' },
      response: { ...listResponse, data: { data: { _id: 'a1' } } },
    })
    expect(state.lastList).toBe('pallettes?page=1')
  })

  test('SEND_FAILED shows why there was no response', () => {
    const state = explorerReducer({ ...initialExplorerState, loading: true }, {
      type: 'SEND_FAILED',
      request: { method: 'GET', path: 'colors', body: '' },
      message: 'Could not reach the server',
      at: 2,
    })
    expect(state).toMatchObject({ loading: false, response: null, networkError: 'Could not reach the server' })
    expect(state.history[0].status).toBeNull()
  })

  test(`the history keeps the newest ${HISTORY_SIZE} requests`, () => {
    let state = initialExplorerState
    for (let n = 1; n <= HISTORY_SIZE + 5; n += 1) {
      state = explorerReducer(state, {
        type: 'SEND_SUCCEEDED',
        request: { method: 'GET', path: `books/${n}`, body: '' },
        response: { ...listResponse, at: n },
      })
    }
    expect(state.history).toHaveLength(HISTORY_SIZE)
    expect(state.history[0].path).toBe(`books/${HISTORY_SIZE + 5}`)
  })

  test('a new request takes an old message away, unless it asks to keep it', () => {
    const before: ExplorerState = { ...initialExplorerState, notice: { type: 'success', text: 'Book deleted' } }
    const request: ExplorerRequest = { method: 'GET', path: 'books', body: '' }
    expect(explorerReducer(before, { type: 'SEND_STARTED', request }).notice).toBeNull()
    expect(explorerReducer(before, { type: 'SEND_STARTED', request, keepNotice: true }).notice).toEqual(before.notice)
  })

  test('loading the last list again can go back to the page of cards it was on', () => {
    const books = { ...listResponse, data: { data: Array.from({ length: 9 }, (_, i) => ({ bookId: i + 1 })) } }
    const request: ExplorerRequest = { method: 'GET', path: 'books', body: '' }
    let state = explorerReducer(initialExplorerState, { type: 'SEND_SUCCEEDED', request, response: books })
    state = explorerReducer(state, { type: 'SET_CARD_PAGE', page: 2 })
    expect(state.listCardPage).toBe(2)

    // Looking at one book starts its own page 1, but the list's page is remembered.
    state = explorerReducer(state, { type: 'SEND_SUCCEEDED', request: { method: 'GET', path: 'books/7', body: '' }, response: { ...listResponse, data: { data: { bookId: 7 } } } })
    expect(state.cardPage).toBe(1)
    expect(state.listCardPage).toBe(2)

    state = explorerReducer(state, { type: 'SEND_SUCCEEDED', request, response: books, restoreCardPage: true })
    expect(state.cardPage).toBe(2)
  })

  test('an unknown action is a mistake', () => {
    expect(() => explorerReducer(initialExplorerState, { type: 'NOPE' } as never)).toThrow('Unknown search action: NOPE')
  })
})

describe('passwords are never saved', () => {
  test('hidePasswords blanks every password in a JSON body, and in text that is not JSON', () => {
    expect(JSON.parse(hidePasswords('{"username":"ada","password":"secret123","nested":{"newPassword":"x"}}'))).toEqual({
      username: 'ada',
      password: '',
      nested: { newPassword: '' },
    })
    expect(hidePasswords('{"password": "secret123", oops')).toBe('{"password": "", oops')
    expect(hidePasswords('{"name":"Sunset"}')).toBe('{"name":"Sunset"}')
  })

  test('savedPart blanks the bar body and every history body', () => {
    const saved = savedPart({
      ...initialExplorerState,
      method: 'POST',
      path: 'auth/login',
      body: '{"username":"ada","password":"secret123"}',
      history: [{ method: 'PUT', path: 'users/3', body: '{"password":"another-secret"}', status: 200, at: 1 }],
    })
    expect(JSON.stringify(saved)).not.toContain('secret')
    expect(saved.method).toBe('POST')
    expect(saved.history[0].path).toBe('users/3')
  })
})

describe('restoreExplorerState', () => {
  test('brings back the saved bar, history and view', () => {
    const saved = {
      method: 'PUT',
      path: 'books/1',
      body: '{}',
      view: 'json',
      history: [{ method: 'GET', path: 'books', status: 200, at: 1 }],
    }
    expect(restoreExplorerState(saved)).toMatchObject(saved)
  })

  test('leaves out anything that does not look right', () => {
    const state = restoreExplorerState({
      method: 'PATCH',
      path: 5,
      view: 'table',
      history: [null, { method: 'GET', path: 'users' }, { method: 'TRACE', path: 'x' }],
    })
    expect(state.method).toBe('GET')
    expect(state.path).toBe(initialExplorerState.path)
    expect(state.view).toBe('cards')
    expect(state.history).toEqual([{ method: 'GET', path: 'users', body: '', status: null, at: 0 }])
    expect(restoreExplorerState('not an object')).toEqual(initialExplorerState)
  })
})
