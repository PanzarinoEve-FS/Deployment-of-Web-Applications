import { describe, expect, test } from 'vitest'
import { pageNumbers } from '../utils/pages'

describe('pageNumbers', () => {
  test('a few pages show every page', () => {
    expect(pageNumbers(1, 1)).toEqual([1])
    expect(pageNumbers(2, 4)).toEqual([1, 2, 3, 4])
  })

  test('many pages show the first, the last, and the ones around the current page', () => {
    expect(pageNumbers(6, 12)).toEqual([1, '…', 5, 6, 7, '…', 12])
    expect(pageNumbers(1, 105)).toEqual([1, 2, '…', 105])
    expect(pageNumbers(105, 105)).toEqual([1, '…', 104, 105])
  })

  test('a gap of one page shows that page instead of …', () => {
    expect(pageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5])
  })

  test('a page past the end counts as the last page', () => {
    expect(pageNumbers(9, 4)).toEqual([1, 2, 3, 4])
  })

  test('no pages means no buttons', () => {
    expect(pageNumbers(1, 0)).toEqual([])
  })
})
