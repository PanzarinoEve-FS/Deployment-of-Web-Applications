// The Search Pallettes and Search Colors pages, with a fake server in place of
// the real one: the list, the search bar, the Create forms, and Edit and × on the list.
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import * as explorer from '../api/explorer'
import { createFakeServer } from './helpers/fakeServer'
import { renderWithAuth } from './helpers/renderWithAuth'
import ColorsPage from '../app/colors/ColorsPage'
import PallettesPage from '../app/pallettes/PallettesPage'
import type { Method } from '../types/api'

vi.mock('../api/explorer', () => ({ sendRequest: vi.fn() }))
const sendRequest = vi.mocked(explorer.sendRequest)

const pages = { '/pallettes': PallettesPage, '/colors': ColorsPage }

// The requests the page sent with this method, oldest first.
const sent = (method: Method) =>
  sendRequest.mock.calls.map(([request]) => ({ ...request, body: request.body ?? '' })).filter((request) => request.method === method)

// The list item with this title.
const itemNamed = async (name: string) => (await screen.findByRole('heading', { name, level: 3 })).closest('li') as HTMLElement

beforeEach(() => {
  vi.clearAllMocks()
  sendRequest.mockImplementation(createFakeServer().handle)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Search Pallettes', () => {
  test('lists the pallettes from the database, each with Edit and ×, under the search bar', async () => {
    renderWithAuth(pages, { path: '/pallettes' })

    expect(await itemNamed('Ocean')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Search Pallettes', level: 1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete Ocean' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(2)
    expect(screen.getByText('2 pallettes')).toBeTruthy()
    expect(sent('GET')[0].path).toBe('pallettes?sort=name&page=1&limit=10')

    // The search bar: the method button, {localhost}:{port}/api/ and Search.
    expect([...screen.getByLabelText<HTMLSelectElement>('Method').options].map((option) => option.value)).toEqual(['GET', 'POST', 'PUT', 'DELETE'])
    expect(screen.getByRole('button', { name: 'Search' })).toBeTruthy()
    // The nav between the two pages.
    expect(screen.getByRole('link', { name: 'Search Colors' })).toBeTruthy()
  })

  test('the Create form checks the fields, then POSTs, and the list loads again with the new pallette', async () => {
    renderWithAuth(pages, { path: '/pallettes' })
    await itemNamed('Ocean')
    const create = within(screen.getByRole('region', { name: 'Create a pallette' }))

    fireEvent.click(create.getByRole('button', { name: 'Create pallette' }))
    expect(create.getByText('Name is required')).toBeTruthy()
    expect(create.getByText('Description is required')).toBeTruthy()
    expect(create.getByText('Pick at least one color type')).toBeTruthy()
    expect(sent('POST')).toHaveLength(0)

    fireEvent.change(create.getByLabelText('Name'), { target: { value: 'Forest' } })
    fireEvent.change(create.getByLabelText('Description'), { target: { value: 'Greens and browns' } })
    fireEvent.click(create.getByLabelText('green'))
    fireEvent.click(create.getByLabelText('brown'))
    fireEvent.click(create.getByRole('button', { name: '+ Add a hex code' }))
    fireEvent.change(create.getByLabelText('Hex code 2'), { target: { value: '#228b22' } })
    fireEvent.click(create.getByRole('button', { name: 'Create pallette' }))

    expect(await itemNamed('Forest')).toBeTruthy()
    expect(JSON.parse(sent('POST')[0].body)).toEqual({
      name: 'Forest',
      Description: 'Greens and browns',
      colorTypes: 'green, brown',
      hexcodes: ['#ff4500', '#228b22'],
    })
    expect(screen.getByText('POST /pallettes: 201 Created. Pallette created')).toBeTruthy()
    // The Create form starts over for the next one.
    expect(create.getByLabelText<HTMLInputElement>('Name').value).toBe('')
  })

  test("the server's message for a taken name shows on the Name field", async () => {
    renderWithAuth(pages, { path: '/pallettes' })
    await itemNamed('Ocean')
    const create = within(screen.getByRole('region', { name: 'Create a pallette' }))

    fireEvent.change(create.getByLabelText('Name'), { target: { value: 'Ocean' } })
    fireEvent.change(create.getByLabelText('Description'), { target: { value: 'Again' } })
    fireEvent.click(create.getByLabelText('blue'))
    fireEvent.click(create.getByRole('button', { name: 'Create pallette' }))

    expect(await create.findByText('name "Ocean" is already taken')).toBeTruthy()
    expect(create.getByLabelText('Name').getAttribute('aria-invalid')).toBe('true')
  })

  test('the pallette form takes as many color types as you like (a color takes 1 or 2)', async () => {
    renderWithAuth(pages, { path: '/pallettes' })
    await itemNamed('Ocean')
    const create = within(screen.getByRole('region', { name: 'Create a pallette' }))

    expect(create.getByText('pick as many as you like')).toBeTruthy()
    for (const type of ['red', 'orange', 'yellow', 'black', 'white']) fireEvent.click(create.getByLabelText(type))

    expect(create.getAllByRole<HTMLInputElement>('checkbox').filter((box) => box.checked)).toHaveLength(5)
    expect(create.getAllByRole<HTMLInputElement>('checkbox').some((box) => box.disabled)).toBe(false)
  })

  test("editing a pallette starts with its color types picked, and keeps one that isn't one of the 10", async () => {
    const server = createFakeServer()
    server.db.pallettes[0].colorTypes = 'Blue, Teal'
    sendRequest.mockImplementation(server.handle)
    renderWithAuth(pages, { path: '/pallettes' })
    const ocean = await itemNamed('Ocean')

    fireEvent.click(within(ocean).getByRole('button', { name: 'Edit' }))
    expect(within(ocean).getByLabelText<HTMLInputElement>('blue').checked).toBe(true)
    expect(within(ocean).getByLabelText<HTMLInputElement>('teal').checked).toBe(true)
    fireEvent.click(within(ocean).getByLabelText('green'))
    fireEvent.click(within(ocean).getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent('PUT')).toHaveLength(1))
    expect(JSON.parse(sent('PUT')[0].body).colorTypes).toBe('blue, teal, green')
  })

  test('Edit opens the form with the pallette in it, and Save sends a PUT and updates the list', async () => {
    renderWithAuth(pages, { path: '/pallettes' })
    const ocean = await itemNamed('Ocean')

    fireEvent.click(within(ocean).getByRole('button', { name: 'Edit' }))
    const nameBox = within(ocean).getByLabelText<HTMLInputElement>('Name')
    expect(nameBox.value).toBe('Ocean')
    expect(within(ocean).getByLabelText<HTMLInputElement>('Hex code 2').value).toBe('#40e0d0')

    fireEvent.change(nameBox, { target: { value: 'Deep Ocean' } })
    fireEvent.click(within(ocean).getByRole('button', { name: 'Save changes' }))

    expect(await itemNamed('Deep Ocean')).toBeTruthy()
    expect(sent('PUT')[0].path).toBe('pallettes/a1')
    expect(JSON.parse(sent('PUT')[0].body)).toMatchObject({ name: 'Deep Ocean', hexcodes: ['#006994', '#40e0d0'] })
    // The edit form closed.
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull()
  })

  test('× asks first, then sends DELETE, and the pallette is gone from the list', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderWithAuth(pages, { path: '/pallettes' })

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Sunset' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Sunset' })).toBeNull())
    expect(window.confirm).toHaveBeenCalledWith('Delete the pallette "Sunset" and all of its colors? This can\'t be undone.')
    expect(sent('DELETE')[0].path).toBe('pallettes/a2')
    expect(screen.getByText('1 pallette')).toBeTruthy()
  })

  test('× does nothing when the delete is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderWithAuth(pages, { path: '/pallettes' })

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Sunset' }))

    expect(sent('DELETE')).toHaveLength(0)
    expect(screen.getByRole('heading', { name: 'Sunset' })).toBeTruthy()
  })

  test('the search bar searches with a query string, and only takes /pallettes paths', async () => {
    renderWithAuth(pages, { path: '/pallettes' })
    await itemNamed('Ocean')
    const pathBox = screen.getByLabelText('Path and query string')

    fireEvent.change(pathBox, { target: { value: 'books' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByRole('alert').textContent).toContain('This page searches /pallettes')
    expect(sent('GET')).toHaveLength(1)

    fireEvent.change(pathBox, { target: { value: 'pallettes?sort=name&page=2&limit=1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(await itemNamed('Sunset')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Ocean' })).toBeNull()
    expect(sent('GET').at(-1)?.path).toBe('pallettes?sort=name&page=2&limit=1')
    expect(screen.getByText('Page 2 of 2')).toBeTruthy()
  })

  test("Colors next to a pallette opens Search Colors with only that pallette's colors", async () => {
    renderWithAuth(pages, { path: '/pallettes' })
    const ocean = await itemNamed('Ocean')

    fireEvent.click(within(ocean).getByRole('button', { name: 'Colors' }))

    expect(await screen.findByRole('heading', { name: 'Search Colors', level: 1 })).toBeTruthy()
    expect(await itemNamed('Teal')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Ember' })).toBeNull()
    expect(sent('GET').some((request) => request.path === 'colors?pallette=a1&sort=name&page=1&limit=10')).toBe(true)
  })
})

describe('Search Colors', () => {
  test('lists the colors with their pallettes, and the dropdown searches one pallette', async () => {
    renderWithAuth(pages, { path: '/colors' })

    expect(await itemNamed('Teal')).toBeTruthy()
    expect(screen.getAllByText('in Ocean')).toHaveLength(2)
    expect(screen.getByText('80% opacity')).toBeTruthy()

    const filter = screen.getByLabelText<HTMLSelectElement>('Show the colors in')
    await waitFor(() => expect(filter.disabled).toBe(false))
    fireEvent.change(filter, { target: { value: 'a2' } })

    expect(await itemNamed('Ember')).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Teal' })).toBeNull())
    expect(sent('GET').at(-1)?.path).toBe('colors?pallette=a2&sort=name&page=1&limit=10')
  })

  test('the Create form needs 1 or 2 color types and a pallette, then POSTs the color', async () => {
    renderWithAuth(pages, { path: '/colors' })
    await itemNamed('Teal')
    const create = within(screen.getByRole('region', { name: 'Create a color' }))

    fireEvent.change(create.getByLabelText('Name'), { target: { value: 'Lagoon' } })
    fireEvent.click(create.getByRole('button', { name: 'Create color' }))
    expect(create.getByText('Pick 1 or 2 color types')).toBeTruthy()
    expect(create.getByText('Pick the pallette this color belongs to')).toBeTruthy()

    fireEvent.click(create.getByLabelText('blue'))
    fireEvent.click(create.getByLabelText('green'))
    // Two are picked, so a third can't be.
    expect(create.getByLabelText<HTMLInputElement>('red').disabled).toBe(true)
    fireEvent.change(create.getByLabelText('Hex code'), { target: { value: '#20b2aa' } })
    fireEvent.change(create.getByLabelText(/^Opacity/), { target: { value: '70' } })
    await waitFor(() => expect(create.getByLabelText<HTMLSelectElement>('Pallette').disabled).toBe(false))
    fireEvent.change(create.getByLabelText('Pallette'), { target: { value: 'a1' } })
    fireEvent.click(create.getByRole('button', { name: 'Create color' }))

    expect(await itemNamed('Lagoon')).toBeTruthy()
    expect(JSON.parse(sent('POST')[0].body)).toEqual({ name: 'Lagoon', colorType: ['blue', 'green'], hexcode: '#20b2aa', opacity: 70, pallette: 'a1' })
  })

  test('Edit a color: the form has its values, and Save sends a PUT and updates the list', async () => {
    renderWithAuth(pages, { path: '/colors' })
    const teal = await itemNamed('Teal')

    fireEvent.click(within(teal).getByRole('button', { name: 'Edit' }))
    expect(within(teal).getByLabelText<HTMLInputElement>('Name').value).toBe('Teal')
    expect(within(teal).getByLabelText<HTMLInputElement>('blue').checked).toBe(true)
    expect(within(teal).getByLabelText<HTMLSelectElement>('Pallette').value).toBe('a1')

    fireEvent.change(within(teal).getByLabelText(/^Opacity/), { target: { value: '30' } })
    fireEvent.click(within(teal).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('30% opacity')).toBeTruthy()
    expect(sent('PUT')[0].path).toBe('colors/c1')
    expect(JSON.parse(sent('PUT')[0].body)).toEqual({ name: 'Teal', colorType: ['blue', 'green'], hexcode: '#40e0d0', opacity: 30, pallette: 'a1' })
  })

  test("a search with select= still opens a whole color in the edit form", async () => {
    renderWithAuth(pages, { path: '/colors' })
    await itemNamed('Teal')

    // The fake server ignores select, so this search's list is made to leave the fields out.
    sendRequest.mockImplementationOnce(async () => ({
      status: 200,
      statusText: '',
      timeMs: 1,
      sizeBytes: 10,
      data: { message: 'Get all colors', count: 1, total: 1, data: [{ _id: 'c1', name: 'Teal' }] },
    }))
    fireEvent.change(screen.getByLabelText('Path and query string'), { target: { value: 'colors?select=name' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    const teal = await waitFor(async () => {
      const item = await itemNamed('Teal')
      expect(within(item).queryByText('80% opacity')).toBeNull()
      return item
    })

    fireEvent.click(within(teal).getByRole('button', { name: 'Edit' }))

    // The color picker and the hex code box both have it.
    expect(await within(teal).findAllByDisplayValue('#40e0d0')).toHaveLength(2)
    expect(sent('GET').at(-1)?.path).toBe('colors/c1')
  })
})
