// Helpers for the path typed in the search bar, like "pallettes?page=2&limit=6".
// The bar starts at the API's address (like http://localhost:3000/api/), so a path is
// everything after it.
import { apiRoot } from '../config'

// The kind of card that shows a result.
export type Resource = 'pallette' | 'color' | 'user' | 'book' | 'geo' | 'generic'

// The first part of the path decides which card shows the results.
const RESOURCES: Record<string, Resource> = {
  pallettes: 'pallette',
  colors: 'color',
  users: 'user',
  auth: 'user',
  books: 'book',
  'geo-data': 'geo',
}

// http:// or https:// (or any other scheme) at the start of an address.
const SCHEME = /^[a-z][a-z\d+.-]*:\/\//i

// True when text starts with start, and start isn't just the beginning of a longer word:
// "localhost:3000/api/colors" starts with "localhost:3000/api", but "localhost:3000/apis" doesn't.
function startsWithPart(text: string, start: string): boolean {
  return start !== '' && text.toLowerCase().startsWith(start.toLowerCase()) && /^(?:[/?#]|$)/.test(text.slice(start.length))
}

// The address is already shown in front of the search bar, so only the rest is kept:
// "http://localhost:3000/api/colors" -> "colors", "localhost:3000/colors" -> "colors",
// "/api/colors" -> "colors", "api/colors" -> "colors"
export function normalizePath(input: unknown): string {
  let path = String(input ?? '').trim()

  // The API's address with and without http://, and its host: "localhost:3000".
  const root = apiRoot()
  const withoutScheme = root.replace(SCHEME, '')
  const host = SCHEME.test(root) ? withoutScheme.split('/')[0] : ''
  const known = [root, withoutScheme, host].find((start) => startsWithPart(path, start))
  if (known) path = path.slice(known.length)
  // Any other http://host:port is dropped too, since requests only go to this server.
  else path = path.replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, '')
  path = path.replace(/^\/+/, '')

  // The API's own path ("api" for /api) is already in the address, so it comes off too.
  const apiPath = withoutScheme.slice(host.length).replace(/^\/+|\/+$/g, '')
  if (startsWithPart(path, apiPath)) path = path.slice(apiPath.length).replace(/^\/+/, '')
  return path
}

// The path that's sent. A # in a URL starts a fragment, which never reaches the server, so
// hex codes like hexcode=#ff4500 are sent as hexcode=%23ff4500.
export function toRequestPath(path: string): string {
  return normalizePath(path).replace(/#/g, '%23')
}

// The route without the query string: "pallettes/123"
export function routeOf(path: string): string {
  return normalizePath(path).split('?')[0].replace(/\/+$/, '')
}

// 'pallette', 'color', 'user', 'book', 'geo' or 'generic'.
export function resourceOf(path: string): Resource {
  const route = routeOf(path).toLowerCase()
  return RESOURCES[route.split('/')[0]] ?? 'generic'
}

// "colors?skip=2&limit=5" -> ["colors", ["skip=2", "limit=5"]]
function splitQuery(path: string): [string, string[]] {
  const start = path.indexOf('?')
  if (start === -1) return [path, []]
  return [path.slice(0, start), path.slice(start + 1).split('&').filter(Boolean)]
}

// Decodes one part of a query string, or leaves it as it is when it can't be decoded.
function decode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '))
  } catch {
    return text
  }
}

// The key of one part of the query string, decoded:
// "opacity%5Bgte%5D=50" -> "opacity[gte]"
function keyOf(part: string): string {
  return decode(part.split('=')[0])
}

// "colors?skip=5", "skip" -> true
export function hasParam(path: string, key: string): boolean {
  return splitQuery(normalizePath(path))[1].some((part) => keyOf(part) === key)
}

// The value of a key in the query string, or null when it isn't there:
// "colors?pallette=abc&page=1", "pallette" -> "abc"
export function paramValue(path: string, key: string): string | null {
  const part = splitQuery(normalizePath(path))[1].find((item) => keyOf(item) === key)
  if (part === undefined) return null
  return decode(part.includes('=') ? part.slice(part.indexOf('=') + 1) : '')
}

// Changes page=N in the query string, or adds it at the end, and leaves the rest:
// "colors?page=1&limit=6", 2 -> "colors?page=2&limit=6"
export function setPageParam(path: string, page: number): string {
  const [route, parts] = splitQuery(normalizePath(path))
  let found = false
  const next = parts.map((part) => {
    if (keyOf(part) !== 'page') return part
    found = true
    return `page=${page}`
  })
  if (!found) next.push(`page=${page}`)
  return `${route}?${next.join('&')}`
}
