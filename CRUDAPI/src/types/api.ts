// The shapes the API sends back. It's the colors and pallettes API from
// Server-Side-Languages, with every route under /api (server.ts runs it).
// A search with select= can leave fields out, so the pages still check each
// field before they show it (see FromServer at the bottom).

// The 4 methods the search bar can send.
export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

// A JSON object from the server whose fields haven't been checked yet.
export type JsonObject = Record<string, unknown>

// A user (MongoDB). The password is never sent back.
// created_at and updated_at are ISO dates, like "2026-12-02T15:04:05.000Z".
export interface User {
  id: number
  fname: string
  lname: string
  email: string
  username: string
  created_at: string
  updated_at: string
}

// A login in the browser (api/session.ts): its token, and who it's for. Only the token
// is saved in localStorage. The server keeps the session, so after a page load user is
// null until GET /auth/me says who's logged in.
export interface Session {
  token: string
  user: User | null
}

// POST /auth/signup sends these, and PUT /users/:id any of them.
export interface NewUser {
  fname: string
  lname: string
  email: string
  username: string
  password: string
}

// A pallette (MongoDB). NumberofColors is counted by the server from hexcodes.
export interface Pallette {
  _id: string
  name: string
  Description: string
  colorTypes: string
  hexcodes: string[]
  NumberofColors: number
  // GET pallettes/:id fills in the colors that belong to it.
  color?: Color[]
  created_at: string
  updated_at: string
}

// A color (MongoDB). pallette is the pallette's _id, or the pallette itself when the server populated it.
export interface Color {
  _id: string
  name: string
  colorType: string[]
  hexcode: string
  opacity: number
  pallette: string | Pick<Pallette, '_id' | 'name'>
  created_at: string
  updated_at: string
}

// A book (kept in the server's memory, from module 1).
export interface Book {
  bookId: number
  bookname: string
  author: string
}

// The weather at a place, from Open-Meteo. A live lookup has no _id until it's saved.
export interface GeoData {
  _id?: string
  name?: string
  latitude: number
  longitude: number
  elevation?: number
  timezone?: string
  temperature?: number
  humidity?: number
  windSpeed?: number
  weatherCode?: number
  conditions?: string
  observedAt?: string
}

// The "pagination" part of a list. It's only there when the query string has page=N.
export interface Pagination {
  page: number
  limit: number
  totalPages: number
  prev: string | null
  next: string | null
}

// GET all: { message, count, total, pagination, data: [...] }
export interface ListResponse<T> {
  message: string
  count: number
  total: number
  pagination?: Pagination
  data: T[]
}

// GET by ID, POST, PUT and DELETE: { message, data }
export interface OneResponse<T> {
  message: string
  data: T
}

// A 4xx or 5xx: the message, and for a 400 a message for each field, like { email: 'email is required' }.
export interface ErrorResponse {
  message: string
  errors?: Record<string, string>
}

// The answer to POST /auth/signup and POST /auth/signin (or /auth/login): the token,
// user_id (like the class video's API) and the user.
export interface AuthResponse {
  message: string
  token: string
  user_id: number
  expiresIn: string
  data: User
}

// A document as it comes from the server: it should have T's fields, but each one
// is unknown until it's checked, since select= can leave some out.
export type FromServer<T> = { [K in keyof T]?: unknown } & JsonObject

// Any response body, read the same careful way.
export type ResponseBody = FromServer<ListResponse<unknown> & ErrorResponse>
