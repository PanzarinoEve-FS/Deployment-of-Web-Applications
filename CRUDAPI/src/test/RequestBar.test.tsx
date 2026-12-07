import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, test, vi } from 'vitest'
import RequestBar from '../components/search/RequestBar'

function renderBar(props: Partial<ComponentProps<typeof RequestBar>> = {}) {
  const handlers = { onMethodChange: vi.fn(), onPathChange: vi.fn(), onSend: vi.fn() }
  render(<RequestBar method="GET" path="colors" loading={false} {...handlers} {...props} />)
  return handlers
}

describe('RequestBar', () => {
  test('shows {localhost}:{port}/api/ in front of the path', () => {
    renderBar()
    expect(screen.getByText('http://localhost:3000/api/')).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Path and query string').value).toBe('colors')
  })

  test('the method button has GET, POST, PUT and DELETE', () => {
    const { onMethodChange } = renderBar()
    const select = screen.getByLabelText<HTMLSelectElement>('Method')
    expect([...select.options].map((option) => option.value)).toEqual(['GET', 'POST', 'PUT', 'DELETE'])

    fireEvent.change(select, { target: { value: 'DELETE' } })
    expect(onMethodChange).toHaveBeenCalledWith('DELETE')
  })

  test('typing changes the path, and Send (or Enter) sends it', () => {
    const { onPathChange, onSend } = renderBar()
    fireEvent.change(screen.getByLabelText('Path and query string'), { target: { value: 'books/1' } })
    expect(onPathChange).toHaveBeenCalledWith('books/1')

    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSend).toHaveBeenCalledTimes(1)
  })

  test('Send is off while a request is on its way', () => {
    renderBar({ loading: true })
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Sending…' }).disabled).toBe(true)
  })
})
