import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import Pagination from '../components/Pagination'

describe('Pagination', () => {
  test('one page needs no buttons', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onPageChange={vi.fn()} />)
    expect(container.innerHTML).toBe('')
  })

  test('Prev, Next and the page buttons ask for that page', () => {
    const onPageChange = vi.fn()
    render(<Pagination page={2} totalPages={5} onPageChange={onPageChange} />)

    expect(screen.getByText('Page 2 of 5')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')

    fireEvent.click(screen.getByRole('button', { name: '‹ Prev' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
    fireEvent.click(screen.getByRole('button', { name: 'Page 5' }))
    expect(onPageChange.mock.calls).toEqual([[1], [3], [5]])
  })

  test('Prev is off on the first page, and Next is off on the last', () => {
    const { rerender } = render(<Pagination page={1} totalPages={3} onPageChange={vi.fn()} />)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '‹ Prev' }).disabled).toBe(true)

    rerender(<Pagination page={3} totalPages={3} onPageChange={vi.fn()} />)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next ›' }).disabled).toBe(true)
  })

  test('from a page past the end, Prev goes to the last page', () => {
    const onPageChange = vi.fn()
    render(<Pagination page={9} totalPages={4} onPageChange={onPageChange} />)
    fireEvent.click(screen.getByRole('button', { name: '‹ Prev' }))
    expect(onPageChange).toHaveBeenCalledWith(4)
  })
})
