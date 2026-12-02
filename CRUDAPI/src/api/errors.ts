// Turning axios errors into something to show on the screen.
import axios from 'axios'
import { apiRoot } from '../config'
import { asObject, toText } from '../utils/format'

// The server's message when it answered, or what went wrong when it didn't.
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const message = asObject(error.response.data)?.message
      return (typeof message === 'string' && message) || `The server answered with ${error.response.status}`
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The server took too long to answer. Try again.'
    }
    if (error.request) {
      return `Could not reach the server at ${apiRoot()}. Is it running? (npm run dev in CRUDAPI)`
    }
  }
  return (error instanceof Error && error.message) || 'Something went wrong'
}

// The server lists what's wrong with each field under "errors", like { email: 'email is required' }.
export function fieldErrors(error: unknown): Record<string, string> {
  const errors = axios.isAxiosError(error) ? asObject(asObject(error.response?.data)?.errors) : null
  if (!errors) return {}
  return Object.fromEntries(Object.entries(errors).map(([field, message]) => [field, toText(message)]))
}

// 401: the login token is missing or doesn't work anymore.
export function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401
}

// True when a request was cancelled on purpose (a newer one replaced it, or the page closed).
export function isCancelled(error: unknown): boolean {
  return axios.isCancel(error)
}
