// Ready-made requests for the search page. Each path starts after the API's address.
import { SERVER_PAGE_SIZE } from '../config'
import type { JsonObject } from '../types/api'
import { resourceOf, routeOf, type Resource } from './paths'

const page1 = `page=1&limit=${SERVER_PAGE_SIZE}`

// A button that sends a GET.
export interface QuickQuery {
  label: string
  path: string
}

// The collections, one click away. The MongoDB ones ask for page 1, so the results come in pages.
export const COLLECTIONS: QuickQuery[] = [
  { label: 'Pallettes', path: `pallettes?${page1}` },
  { label: 'Colors', path: `colors?${page1}` },
  { label: 'Users', path: 'users' },
  { label: 'Books', path: 'books' },
  { label: 'Geo data', path: `geo-data?${page1}` },
  { label: 'My profile', path: 'auth/me' },
]

// Query strings from module 3: filter, sort, select and page, in any order.
export const EXAMPLE_QUERIES: QuickQuery[] = [
  { label: 'Pallettes by name, without the hex codes', path: `pallettes?sort=name&select=-hexcodes&${page1}` },
  { label: 'Blue or green colors, A to Z', path: `colors?colorType[in]=blue,green&sort=name&${page1}` },
  { label: 'Colors named Red', path: 'colors?name=Red' },
  { label: 'Dark shades (black in the type), A to Z', path: `colors?colorType=black&sort=name&${page1}` },
  { label: 'Live weather in Orlando (Open-Meteo)', path: 'geo-data?lat=28.5383&lon=-81.3792&name=Orlando' },
]

// Example bodies for POST and PUT, for each kind of resource.
const EXAMPLE_BODIES: Partial<Record<Resource, JsonObject>> = {
  pallette: {
    name: 'Sunset',
    Description: 'Warm sunset colors',
    colorTypes: 'red, orange',
    hexcodes: ['#ff4500', '#ffa500'],
  },
  color: {
    name: 'Sunset Red',
    colorType: ['red', 'orange'],
    hexcode: '#ff4500',
    opacity: 80,
    pallette: 'paste a pallette _id here',
  },
  user: {
    fname: 'Ada',
    lname: 'Lovelace',
    email: 'ada@example.com',
    username: 'ada',
    password: 'password123',
  },
  book: { bookname: 'dune', author: 'Frank Herbert' },
  geo: {
    name: 'Orlando',
    latitude: 28.5383,
    longitude: -81.3792,
    temperature: 26.6,
    humidity: 43,
    windSpeed: 9.7,
    weatherCode: 1,
    conditions: 'Mainly clear',
  },
}

// The example body for a path, or undefined when there isn't one.
export function exampleBodyFor(path: string): JsonObject | undefined {
  if (routeOf(path).toLowerCase() === 'auth/login') return { username: 'eve', password: 'password123' }
  return EXAMPLE_BODIES[resourceOf(path)]
}

// A new color for a pallette, for the "Add color" button on a pallette card.
export function newColorFor(palletteId: string): JsonObject {
  return { ...EXAMPLE_BODIES.color, name: 'New color', pallette: palletteId }
}
