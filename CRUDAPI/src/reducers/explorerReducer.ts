// The search page's state, all in one place (hooks/useExplorer.ts uses it):
// what's in the request bar, the last response, the history, and how the results are shown.
import type { ServerResponse } from '../api/explorer'
import type { Method } from '../types/api'
import { asObject } from '../utils/format'

export const METHODS: Method[] = ['GET', 'POST', 'PUT', 'DELETE']

// How many requests the history keeps.
export const HISTORY_SIZE = 15

// A request from the bar, a card button or the history.
export interface ExplorerRequest {
  method: Method
  path: string
  body?: string
}

// A response, with the request it answered and when it came back.
export interface ExplorerResponse extends ServerResponse {
  method: Method
  path: string
  at: number
}

// One past request. status is null when there was no response.
export interface HistoryEntry {
  method: Method
  path: string
  body: string
  status: number | null
  at: number
}

export type View = 'cards' | 'json'

export interface ExplorerState {
  method: Method
  path: string
  body: string
  loading: boolean
  response: ExplorerResponse | null
  networkError: string
  notice: { type: 'success' | 'error'; text: string } | null
  history: HistoryEntry[]
  lastList: string | null
  view: View
  cardPage: number
  listCardPage: number
}

export type ExplorerAction =
  | { type: 'SET_METHOD'; method: Method }
  | { type: 'SET_PATH'; path: string }
  | { type: 'SET_BODY'; body: string }
  | { type: 'LOAD_REQUEST'; request: ExplorerRequest }
  | { type: 'SEND_STARTED'; request: ExplorerRequest; keepNotice?: boolean }
  | { type: 'SEND_SUCCEEDED'; request: ExplorerRequest; response: ServerResponse & { at: number }; restoreCardPage?: boolean }
  | { type: 'SEND_FAILED'; request: ExplorerRequest; message: string; at: number }
  | { type: 'SET_VIEW'; view: View }
  | { type: 'SET_CARD_PAGE'; page: number }
  | { type: 'SHOW_NOTICE'; notice: { type: 'success' | 'error'; text: string } }
  | { type: 'CLEAR_NOTICE' }
  | { type: 'CLEAR_HISTORY' }

export const initialExplorerState: ExplorerState = {
  // The request bar
  method: 'GET',
  path: 'pallettes?page=1&limit=6',
  body: '',
  // The last response, and whether a request is on its way
  loading: false,
  response: null,
  networkError: '',
  // A message after a card button, like "Pallette deleted"
  notice: null,
  // Past requests, newest first
  history: [],
  // The path of the last GET that came back with a list, for "Back to results"
  // and for loading the list again after a delete
  lastList: null,
  // 'cards' or 'json'
  view: 'cards',
  // The page of cards, when the server sent every result at once
  cardPage: 1,
  // The page of cards the last list was on, to go back to after a delete or "Back to results"
  listCardPage: 1,
}

// A GET that came back with a list of results (a GET all).
export function isListResponse(response: ExplorerResponse | null): boolean {
  return response?.method === 'GET' && Array.isArray(asObject(response.data)?.data)
}

export function explorerReducer(state: ExplorerState, action: ExplorerAction): ExplorerState {
  switch (action.type) {
    case 'SET_METHOD':
      return { ...state, method: action.method }
    case 'SET_PATH':
      return { ...state, path: action.path }
    case 'SET_BODY':
      return { ...state, body: action.body }

    // Fill the request bar (from a card, the history or the body example) without sending.
    case 'LOAD_REQUEST':
      return { ...state, method: action.request.method, path: action.request.path, body: action.request.body ?? '' }

    // The bar shows what's being sent, so a card button's request shows up there too.
    // An old message goes away, unless keepNotice says it's about this request
    // (like the list loading again after a delete).
    case 'SEND_STARTED':
      return {
        ...state,
        method: action.request.method,
        path: action.request.path,
        body: action.request.body ?? '',
        loading: true,
        networkError: '',
        notice: action.keepNotice ? state.notice : null,
      }

    case 'SEND_SUCCEEDED': {
      const { request, response } = action
      const result: ExplorerResponse = { ...response, method: request.method, path: request.path }
      const isList = isListResponse(result)
      // A new list starts on its first page of cards. Loading the last list
      // again goes back to the page of cards it was on.
      const cardPage = action.restoreCardPage ? state.listCardPage : 1
      return {
        ...state,
        loading: false,
        response: result,
        cardPage,
        listCardPage: isList ? cardPage : state.listCardPage,
        history: addToHistory(state.history, request, response.status, response.at),
        lastList: isList ? request.path : state.lastList,
      }
    }

    // No response at all, like when the server is off.
    case 'SEND_FAILED':
      return {
        ...state,
        loading: false,
        response: null,
        networkError: action.message,
        history: addToHistory(state.history, action.request, null, action.at),
      }

    case 'SET_VIEW':
      return { ...state, view: action.view }
    case 'SET_CARD_PAGE':
      return {
        ...state,
        cardPage: action.page,
        listCardPage: isListResponse(state.response) ? action.page : state.listCardPage,
      }
    case 'SHOW_NOTICE':
      return { ...state, notice: action.notice }
    case 'CLEAR_NOTICE':
      return { ...state, notice: null }
    case 'CLEAR_HISTORY':
      return { ...state, history: [] }
    default:
      throw new Error(`Unknown search action: ${(action as { type: string }).type}`)
  }
}

// The newest request goes first, and the oldest ones fall off the end.
function addToHistory(history: HistoryEntry[], request: ExplorerRequest, status: number | null, at: number): HistoryEntry[] {
  const entry: HistoryEntry = { method: request.method, path: request.path, body: request.body ?? '', status, at }
  return [entry, ...history].slice(0, HISTORY_SIZE)
}

// Passwords are never saved in localStorage: any "password" in a JSON body is
// blanked out first. A body that isn't JSON gets the same done by hand.
export function hidePasswords(body: string): string {
  if (!/password/i.test(body)) return body
  try {
    const blank = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(blank)
      if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, /password/i.test(key) ? '' : blank(inner)]))
      }
      return value
    }
    return JSON.stringify(blank(JSON.parse(body)), null, 2)
  } catch {
    return body.replace(/("[^"]*password[^"]*"\s*:\s*)"(?:[^"\\]|\\.)*"/gi, '$1""')
  }
}

// What's saved between page loads: the request bar, the history and the view,
// without any passwords. Responses aren't saved.
export function savedPart({ method, path, body, history, view }: Pick<ExplorerState, 'method' | 'path' | 'body' | 'history' | 'view'>) {
  return {
    method,
    path,
    body: hidePasswords(body),
    history: history.map((entry) => ({ ...entry, body: hidePasswords(entry.body) })),
    view,
  }
}

const isMethod = (value: unknown): value is Method => METHODS.includes(value as Method)

// The state after a page load, from what was saved (or nothing). Anything that
// doesn't look right is left out, so old or broken data can't crash the page.
export function restoreExplorerState(saved: unknown): ExplorerState {
  const state = { ...initialExplorerState }
  const data = asObject(saved)
  if (!data) return state

  if (isMethod(data.method)) state.method = data.method
  if (typeof data.path === 'string') state.path = data.path
  if (typeof data.body === 'string') state.body = data.body
  if (data.view === 'cards' || data.view === 'json') state.view = data.view
  if (Array.isArray(data.history)) {
    state.history = data.history
      .flatMap((item: unknown): HistoryEntry[] => {
        const entry = asObject(item)
        if (!entry || !isMethod(entry.method) || typeof entry.path !== 'string') return []
        return [
          {
            method: entry.method,
            path: entry.path,
            body: typeof entry.body === 'string' ? entry.body : '',
            status: typeof entry.status === 'number' ? entry.status : null,
            at: typeof entry.at === 'number' ? entry.at : 0,
          },
        ]
      })
      .slice(0, HISTORY_SIZE)
  }
  return state
}
