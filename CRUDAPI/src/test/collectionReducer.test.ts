import { describe, expect, test } from 'vitest'
import { collectionReducer, initialCollectionState, type CollectionRequest } from '../reducers/collectionReducer'

const start = initialCollectionState('colors?sort=name&page=1&limit=10')
const listResponse = (data: unknown[], extra = {}) => ({
  status: 200,
  statusText: 'OK',
  timeMs: 7,
  sizeBytes: 10,
  data: { message: 'Get all colors', count: data.length, total: 12, pagination: { page: 2, limit: 10, totalPages: 2 }, data, ...extra },
})

describe('collectionReducer', () => {
  test('starts with the search in the bar and an empty list', () => {
    expect(start).toMatchObject({ method: 'GET', path: 'colors?sort=name&page=1&limit=10', listPath: 'colors?sort=name&page=1&limit=10', items: [] })
  })

  test('a list that came back is shown, and its search goes in the bar', () => {
    const request: CollectionRequest = { method: 'GET', path: 'colors?sort=name&page=2&limit=10' }
    const state = collectionReducer({ ...start, loadingList: true }, { type: 'LIST_RECEIVED', request, response: listResponse([{ _id: 'c1' }, { _id: 'c2' }]) })

    expect(state).toMatchObject({
      loadingList: false,
      listPath: request.path,
      path: request.path,
      count: 2,
      total: 12,
      pagination: { page: 2, totalPages: 2 },
      listError: null,
    })
    expect(state.items).toHaveLength(2)
    expect(state.lastRequest).toMatchObject({ method: 'GET', status: 200, message: 'Get all colors', timeMs: 7 })
  })

  test('a search the server turned down keeps the old list and says why', () => {
    const before = { ...start, items: [{ _id: 'c1' }], listPath: 'colors' }
    const state = collectionReducer(before, {
      type: 'LIST_RECEIVED',
      request: { method: 'GET', path: 'colors?opacity[gte]=abc' },
      response: { status: 400, statusText: 'Bad Request', timeMs: 3, sizeBytes: 10, data: { message: 'opacity[gte] must be a number (got "abc")' } },
    })
    expect(state.items).toEqual([{ _id: 'c1' }])
    expect(state.listPath).toBe('colors')
    expect(state.listError).toEqual({ message: 'opacity[gte] must be a number (got "abc")', errors: null })
  })

  test('an edit form stays open only while its item is still in the list', () => {
    const editing = { ...start, editingId: 'c2' }
    const request: CollectionRequest = { method: 'GET', path: 'colors' }
    expect(collectionReducer(editing, { type: 'LIST_RECEIVED', request, response: listResponse([{ _id: 'c2' }]) }).editingId).toBe('c2')
    expect(collectionReducer(editing, { type: 'LIST_RECEIVED', request, response: listResponse([{ _id: 'c9' }]) }).editingId).toBeNull()
  })

  test('a saved change shows a message and closes the edit form, and a failed one keeps it open', () => {
    const editing = { ...start, editingId: 'c1', sending: true }
    const request: CollectionRequest = { method: 'PUT', path: 'colors/c1' }

    const saved = collectionReducer(editing, { type: 'CHANGE_FINISHED', request, response: { status: 200, statusText: 'OK', timeMs: 5, sizeBytes: 10, data: { message: 'Color updated' } } })
    expect(saved).toMatchObject({ sending: false, editingId: null, notice: { type: 'success', text: 'PUT /colors/c1: 200 OK. Color updated' } })

    const turnedDown = collectionReducer(editing, {
      type: 'CHANGE_FINISHED',
      request,
      response: { status: 400, statusText: 'Bad Request', timeMs: 5, sizeBytes: 10, data: { message: 'Validation failed', errors: { opacity: 'opacity cannot be more than 100' } } },
    })
    expect(turnedDown.editingId).toBe('c1')
    expect(turnedDown.notice).toEqual({
      type: 'error',
      text: 'PUT /colors/c1: 400 Bad Request. Validation failed',
      errors: { opacity: 'opacity cannot be more than 100' },
    })
  })

  test('an unknown action is a mistake', () => {
    expect(() => collectionReducer(start, { type: 'NOPE' } as never)).toThrow('Unknown collection action: NOPE')
  })
})
