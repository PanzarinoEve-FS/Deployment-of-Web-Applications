import { describe, expect, test } from 'vitest'
import { hasParam, normalizePath, resourceOf, routeOf, setPageParam, toRequestPath } from '../utils/paths'

describe('normalizePath', () => {
  test('keeps only what goes after {localhost}:{port}/', () => {
    expect(normalizePath('http://localhost:3000/colors?page=2')).toBe('colors?page=2')
    expect(normalizePath('localhost:3000/colors')).toBe('colors')
    expect(normalizePath('  /pallettes  ')).toBe('pallettes')
    expect(normalizePath('//users/1')).toBe('users/1')
  })

  test('drops any other address, so requests only go to this server', () => {
    expect(normalizePath('https://example.com/books')).toBe('books')
  })
})

describe('toRequestPath', () => {
  test('sends # as %23, so hex codes reach the server', () => {
    expect(toRequestPath('colors?hexcode=#ff4500')).toBe('colors?hexcode=%23ff4500')
  })
})

describe('routeOf and resourceOf', () => {
  test('routeOf drops the query string and the slash on the end', () => {
    expect(routeOf('pallettes/abc/?select=name')).toBe('pallettes/abc')
  })

  test('the first part of the path picks the card', () => {
    expect(resourceOf('pallettes?page=1')).toBe('pallette')
    expect(resourceOf('colors/123')).toBe('color')
    expect(resourceOf('users')).toBe('user')
    expect(resourceOf('auth/me')).toBe('user')
    expect(resourceOf('books/2')).toBe('book')
    expect(resourceOf('geo-data?lat=1&lon=2')).toBe('geo')
    expect(resourceOf('')).toBe('generic')
    expect(resourceOf('something-else')).toBe('generic')
  })
})

describe('hasParam', () => {
  test('finds a key in the query string, even when it is encoded', () => {
    expect(hasParam('colors?skip=5&limit=2', 'skip')).toBe(true)
    expect(hasParam('colors?opacity%5Bgte%5D=50', 'opacity[gte]')).toBe(true)
    expect(hasParam('colors?skipper=1', 'skip')).toBe(false)
    expect(hasParam('colors', 'skip')).toBe(false)
  })
})

describe('setPageParam', () => {
  test('changes page and keeps the rest just as it was typed', () => {
    expect(setPageParam('colors?opacity[gte]=50&page=1&limit=6', 2)).toBe('colors?opacity[gte]=50&page=2&limit=6')
  })

  test('adds page at the end when there is none', () => {
    expect(setPageParam('pallettes', 1)).toBe('pallettes?page=1')
    expect(setPageParam('colors?sort=-opacity', 3)).toBe('colors?sort=-opacity&page=3')
  })

  test("doesn't break on a query string that can't be decoded", () => {
    expect(setPageParam('colors?name=%E0%A4%A&page=1', 2)).toBe('colors?name=%E0%A4%A&page=2')
  })
})
