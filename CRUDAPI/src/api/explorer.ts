// The search page's request: whatever method and path the user picked, sent the way Postman would.
import type { AxiosResponse } from 'axios'
import authHeader from '../services/auth-header'
import type { Method } from '../types/api'
import { routeOf } from '../utils/paths'
import api from './client'
import { getSession, tokenRefused } from './session'

// The routes that log in. Their 401 means a wrong username or password, not a bad token.
const LOGIN_ROUTES = ['auth/login', 'auth/signin']

// What sendRequest sends.
export interface SendOptions {
  method: Method
  // The path after the API's address, like "pallettes?page=1&limit=6"
  path: string
  // The body exactly as it was typed (POST and PUT only)
  body?: string
  signal?: AbortSignal
}

// What the response panel shows. data is the body, which can be anything the server sent.
export interface ServerResponse {
  status: number
  statusText: string
  data: unknown
  timeMs: number
  sizeBytes: number
}

// The size of the response body, from the Content-Length header when the browser can read it.
function bodySize(response: AxiosResponse<unknown>): number {
  const length = Number(response.headers?.['content-length'])
  if (Number.isFinite(length) && length > 0) return length
  const text = typeof response.data === 'string' ? response.data : JSON.stringify(response.data ?? '')
  return new TextEncoder().encode(text).length
}

// Sends one request and returns what the response panel shows.
// - Every status comes back as a response: a 404 is an answer from the server, not a crash.
// - The body is sent exactly as it was typed, so a body that isn't JSON gets the server's 400.
// - signal lets a newer request cancel this one.
// - It sends the login token when someone is logged in (authHeader()), like Postman's
//   Authorization tab, so the routes that need a login work from here too.
// - A 401 for that token means the login is over (it ran out, or the server forgot it), so
//   AuthProvider logs out and the page goes to Login. A 401 from logging in doesn't count:
//   that's a wrong password, not a bad token.
export async function sendRequest({ method, path, body, signal }: SendOptions): Promise<ServerResponse> {
  const hasBody = method === 'POST' || method === 'PUT'
  // The login this request is sent with, if someone's logged in.
  const session = getSession()
  const started = performance.now()

  const response = await api.request<unknown>({
    method,
    url: `/${path}`,
    data: hasBody ? body : undefined,
    headers: { ...authHeader(), ...(hasBody ? { 'Content-Type': 'application/json' } : {}) },
    transformRequest: [(data: unknown) => data],
    validateStatus: () => true,
    signal,
  })

  if (response.status === 401 && session && !LOGIN_ROUTES.includes(routeOf(path).toLowerCase())) {
    tokenRefused(session.token)
  }

  return {
    status: response.status,
    statusText: response.statusText,
    data: response.data,
    timeMs: Math.round(performance.now() - started),
    sizeBytes: bodySize(response),
  }
}
