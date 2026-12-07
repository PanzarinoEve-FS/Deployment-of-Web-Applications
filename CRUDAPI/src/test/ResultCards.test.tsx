import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import ResultCards from '../components/search/ResultCards'
import type { Resource } from '../utils/paths'

const makeActions = () => ({ view: vi.fn(), edit: vi.fn(), load: vi.fn(), send: vi.fn(), remove: vi.fn() })

function renderCards(items: unknown[], resource: Resource, extra: { currentUserId?: number } = {}) {
  const actions = makeActions()
  render(<ResultCards items={items} resource={resource} actions={actions} {...extra} />)
  return actions
}

describe('ResultCards', () => {
  test('a pallette card shows its details, and its buttons send the right requests', () => {
    const ocean = { _id: 'a1', name: 'Ocean', Description: 'Blues', colorTypes: 'blue', hexcodes: ['#006994', '#40e0d0'], NumberofColors: 2 }
    const actions = renderCards([ocean], 'pallette')

    expect(screen.getByRole('heading', { name: 'Ocean' })).toBeTruthy()
    expect(screen.getByText('Blues')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'View' }))
    expect(actions.view).toHaveBeenCalledWith('pallettes/a1')

    fireEvent.click(screen.getByRole('button', { name: 'Colors' }))
    expect(actions.view).toHaveBeenCalledWith('colors?pallette=a1&page=1&limit=6')

    // NumberofColors isn't sent, since the server counts it from hexcodes.
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(actions.edit).toHaveBeenCalledWith('pallettes/a1', { name: 'Ocean', Description: 'Blues', colorTypes: 'blue', hexcodes: ['#006994', '#40e0d0'] })

    fireEvent.click(screen.getByRole('button', { name: 'Add color' }))
    expect(actions.load).toHaveBeenCalledWith('POST', 'colors', expect.objectContaining({ pallette: 'a1' }))

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(actions.remove).toHaveBeenCalledWith('pallettes/a1', 'the pallette "Ocean" and its colors')
  })

  test('a color card shows its populated pallette and opacity', () => {
    const actions = renderCards([{ _id: 'c1', name: 'Teal', colorType: ['blue', 'green'], hexcode: '#40E0D0', opacity: 80, pallette: { _id: 'a1', name: 'Ocean' } }], 'color')

    expect(screen.getByText('#40E0D0')).toBeTruthy()
    expect(screen.getByText('80%')).toBeTruthy()
    expect(screen.getByText('Ocean')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Pallette' }))
    expect(actions.view).toHaveBeenCalledWith('pallettes/a1')
  })

  test('only your own user card has Edit', () => {
    const users = [
      { id: 1, fname: 'Steve', lname: 'Smith', username: 'steve', email: 'steve@example.com' },
      { id: 3, fname: 'Ada', lname: 'Lovelace', username: 'ada', email: 'ada@example.com' },
    ]
    const actions = renderCards(users, 'user', { currentUserId: 3 })

    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(1)
    expect(screen.getByText('You')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(actions.edit).toHaveBeenCalledWith('users/3', { fname: 'Ada', lname: 'Lovelace', email: 'ada@example.com', username: 'ada' })
  })

  test('a live weather card can be saved to the database', () => {
    const live = { name: 'Orlando', latitude: 28.5, longitude: -81.4, temperature: 26.6, conditions: 'Clear sky' }
    const actions = renderCards([live], 'geo')

    expect(screen.getByText('26.6 °C')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Save to the database' }))
    expect(actions.send).toHaveBeenCalledWith('POST', 'geo-data', live)
  })

  test("odd data from the server doesn't crash the cards", () => {
    const odd = [{ _id: 'c9', name: { first: 'x' }, colorType: 'red', hexcode: 5, opacity: 'abc', pallette: { _id: 'a1' } }, null, 'just text', [1, 2]]
    renderCards(odd, 'color')

    expect(screen.getByText('{"first":"x"}')).toBeTruthy()
    expect(screen.getByText('just text')).toBeTruthy()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(4)
  })

  test('no items says so', () => {
    renderCards([], 'pallette')
    expect(screen.getByText('No results.')).toBeTruthy()
  })
})
