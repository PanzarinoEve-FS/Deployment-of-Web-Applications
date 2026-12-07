// The Search page with the server calls mocked: what it sends after a reload,
// and that nothing else is sent while a POST, PUT or DELETE is on its way.
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import * as explorer from '../api/explorer'
import { renderWithAuth } from './helpers/renderWithAuth'
import { searchKey } from '../utils/storageKeys'
import SearchPage from '../app/search/SearchPage'

vi.mock('../api/explorer', () => ({ sendRequest: vi.fn() }))
const sendRequest = vi.mocked(explorer.sendRequest)

const listAnswer = {
  status: 200,
  statusText: 'OK',
  timeMs: 1,
  sizeBytes: 10,
  data: { message: 'Get all pallettes', count: 1, total: 1, data: [{ _id: 'a1', name: 'Ocean' }] },
}

const pages = { '/search': SearchPage }

beforeEach(() => {
  vi.clearAllMocks()
  sendRequest.mockResolvedValue(listAnswer)
})

describe('Search page', () => {
  test('the first visit sends the starting GET', async () => {
    renderWithAuth(pages, { path: '/search' })

    expect(await screen.findByRole('heading', { name: 'Ocean' })).toBeTruthy()
    expect(sendRequest.mock.calls[0][0]).toMatchObject({ method: 'GET', path: 'pallettes?page=1&limit=6' })
  })

  test('after a reload it sends the last GET that was really sent, not something half typed', async () => {
    localStorage.setItem(
      searchKey(3),
      JSON.stringify({
        method: 'GET',
        path: 'pallettes/half-typ',
        body: '',
        view: 'cards',
        history: [
          { method: 'DELETE', path: 'books/2', body: '', status: 200, at: 2 },
          { method: 'GET', path: 'colors?page=2&limit=6', body: '', status: 200, at: 1 },
        ],
      }),
    )
    renderWithAuth(pages, { path: '/search' })

    await waitFor(() => expect(sendRequest).toHaveBeenCalledTimes(1))
    expect(sendRequest.mock.calls[0][0]).toMatchObject({ method: 'GET', path: 'colors?page=2&limit=6' })
  })

  test('while a POST is on its way, the buttons are off and nothing else is sent', async () => {
    let finishPost = () => {}
    sendRequest.mockImplementation((request) => {
      if (request.method !== 'POST') return Promise.resolve(listAnswer)
      return new Promise((resolve) => {
        finishPost = () => resolve({ ...listAnswer, status: 201, statusText: 'Created', data: { message: 'Book created', data: { bookId: 7, bookname: 'dune' } } })
      })
    })
    const { container } = renderWithAuth(pages, { path: '/search' })
    await screen.findByRole('heading', { name: 'Ocean' })

    fireEvent.change(screen.getByLabelText('Method'), { target: { value: 'POST' } })
    fireEvent.change(screen.getByLabelText('Path and query string'), { target: { value: 'books' } })
    fireEvent.change(screen.getByLabelText(/^Body/), { target: { value: '{"bookname":"dune","author":"Frank Herbert"}' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(sendRequest).toHaveBeenCalledTimes(2))

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Sending…' }).disabled).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Books' }).disabled).toBe(true)
    expect(container.querySelector<HTMLFieldSetElement>('.history fieldset')?.disabled).toBe(true)
    expect(container.querySelector<HTMLFieldSetElement>('.response-panel fieldset')?.disabled).toBe(true)

    finishPost()
    expect(await screen.findByText('201 Created')).toBeTruthy()
    expect(sendRequest).toHaveBeenCalledTimes(2)
  })

  test('a password typed in the body is never saved in localStorage', async () => {
    renderWithAuth(pages, { path: '/search' })
    await screen.findByRole('heading', { name: 'Ocean' })

    fireEvent.change(screen.getByLabelText('Method'), { target: { value: 'POST' } })
    fireEvent.change(screen.getByLabelText('Path and query string'), { target: { value: 'auth/login' } })
    fireEvent.change(screen.getByLabelText(/^Body/), { target: { value: '{"username":"ada","password":"my-secret-pass"}' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(sendRequest).toHaveBeenCalledTimes(2))

    // It's still sent as typed, but what's saved has it blanked out.
    expect(sendRequest.mock.calls[1][0].body).toContain('my-secret-pass')
    await waitFor(() => expect(localStorage.getItem(searchKey(3))).toContain('auth/login'))
    expect(localStorage.getItem(searchKey(3))).not.toContain('my-secret-pass')
  })
})
