// App settings in one place.

// Where the API is. server.ts runs the API and the pages together, so by default it's
// /api on this same site. Set NEXT_PUBLIC_API_URL in .env.local to use another one,
// like http://localhost:3000/api. Next.js reads it when the app is built.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/+$/, '')

// The API's whole address, like http://localhost:3000/api. A path like /api needs this
// site's address in front of it, and only the browser knows that.
export function apiRoot(): string {
  if (typeof window === 'undefined') return API_URL
  try {
    // The same address the browser sends the requests to.
    return new URL(API_URL || '/', window.location.origin).href.replace(/\/+$/, '')
  } catch {
    return API_URL
  }
}

// The address the search bar and the navbar show. Heroku's is so long that there'd be no
// room left to type, so a long one is shortened: …herokuapp.com/api
export function apiLabel(): string {
  return apiRoot().replace(/^https?:\/\/[^/]{20,}\.([^./]+\.[^./]+)(?=\/|$)/, '…$1')
}

// How many cards show on a page when the server sends every result at once (like /users).
export const CARDS_PER_PAGE = 6

// The page size the quick buttons ask the server for.
export const SERVER_PAGE_SIZE = 6

// How many pallettes or colors the Search Pallettes and Search Colors lists show on a page.
export const LIST_PAGE_SIZE = 10
