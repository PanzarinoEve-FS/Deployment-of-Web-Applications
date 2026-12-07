import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { initialExplorerState, type ExplorerResponse, type ExplorerState } from '../reducers/explorerReducer'
import ResponsePanel from '../components/search/ResponsePanel'

function renderPanel(state: Partial<ExplorerState>) {
  const handlers = {
    onViewChange: vi.fn(),
    onServerPage: vi.fn(),
    onCardPage: vi.fn(),
    onBack: vi.fn(),
    onPageThrough: vi.fn(),
  }
  const actions = { view: vi.fn(), edit: vi.fn(), load: vi.fn(), send: vi.fn(), remove: vi.fn() }
  render(<ResponsePanel state={{ ...initialExplorerState, ...state }} actions={actions} currentUserId={1} {...handlers} />)
  return handlers
}

const response = (path: string, status: number, data: unknown): ExplorerResponse => ({ method: 'GET', path, status, statusText: '', timeMs: 9, sizeBytes: 2048, data, at: 1 })

describe('ResponsePanel', () => {
  test('shows the status, time, size and message, and the server pages ask for another page', () => {
    const { onServerPage } = renderPanel({
      response: response('pallettes?page=1&limit=1', 200, {
        message: 'Get all pallettes',
        count: 1,
        total: 3,
        pagination: { page: 1, limit: 1, totalPages: 3, prev: null, next: '/pallettes?page=2&limit=1' },
        data: [{ _id: 'a1', name: 'Ocean' }],
      }),
    })

    expect(screen.getByText('200 OK')).toBeTruthy()
    expect(screen.getByText('9 ms')).toBeTruthy()
    expect(screen.getByText('2.0 KB')).toBeTruthy()
    expect(screen.getByText('Get all pallettes')).toBeTruthy()
    expect(screen.getByText('1 of 3 results')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    expect(onServerPage).toHaveBeenCalledWith(3)
  })

  test('splits a list into pages of cards when the server sends it all at once', () => {
    const users = Array.from({ length: 8 }, (_, index) => ({ id: index + 1, fname: `User${index + 1}`, lname: 'Test', username: `user${index + 1}` }))
    const state = { response: response('users', 200, { message: 'Get all users', count: 8, total: 8, data: users }) }
    const { onCardPage } = renderPanel(state)

    expect(screen.getByText('8 results, 6 to a page')).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(6)
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(onCardPage).toHaveBeenCalledWith(2)
  })

  test('page 2 of the cards shows the rest', () => {
    const users = Array.from({ length: 8 }, (_, index) => ({ id: index + 1, fname: `User${index + 1}` }))
    renderPanel({ cardPage: 2, response: response('users', 200, { count: 8, total: 8, data: users }) })
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  test('a GET all that stopped at the default limit offers pages', () => {
    const colors = Array.from({ length: 10 }, (_, index) => ({ _id: `c${index}`, name: `Color ${index}` }))
    const { onPageThrough } = renderPanel({ response: response('colors', 200, { count: 10, total: 105, data: colors }) })

    fireEvent.click(screen.getByRole('button', { name: 'See them all in pages' }))
    expect(onPageThrough).toHaveBeenCalled()
  })

  test('a 400 lists what is wrong with each field', () => {
    renderPanel({
      response: response('users', 400, { message: 'Validation failed', errors: { email: 'email is required' } }),
    })
    expect(screen.getByText('400 Bad Request')).toBeTruthy()
    expect(screen.getByText('Validation failed')).toBeTruthy()
    expect(screen.getByText('email is required')).toBeTruthy()
  })

  test('the JSON view shows the whole body', () => {
    renderPanel({ view: 'json', response: response('', 200, { message: 'Service is up' }) })
    expect(screen.getByLabelText('Response body').textContent).toContain('"message": "Service is up"')
  })

  test('no response at all shows why', () => {
    renderPanel({ networkError: 'Could not reach the server' })
    expect(screen.getByRole('alert').textContent).toContain('Could not reach the server')
  })

  test('"Back to results" shows after looking at one document', () => {
    const { onBack } = renderPanel({
      lastList: 'pallettes?page=1',
      response: response('pallettes/a1', 200, { message: 'Get pallette by ID', data: { _id: 'a1', name: 'Ocean' } }),
    })
    fireEvent.click(screen.getByRole('button', { name: '← Back to results' }))
    expect(onBack).toHaveBeenCalled()
  })
})
