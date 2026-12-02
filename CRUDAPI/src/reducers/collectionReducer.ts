// The Pallettes and Colors pages' state, all in one place (hooks/useCollection.ts uses it):
// the search bar, the list from the server, the last request, and the edit form that's open.
import type { ServerResponse } from '../api/explorer'
import type { JsonObject, Method, Pagination } from '../types/api'
import { asObject, itemsOf, paginationOf, statusLabel, toText } from '../utils/format'

const isSuccess = (status: number) => status >= 200 && status < 300

// A request the page sent: the method and the path after the API's address.
export interface CollectionRequest {
  method: Method
  path: string
}

// One line about a request, for the page to show: 200 OK  GET /colors  23 ms  Get all colors
export interface RequestSummary extends CollectionRequest {
  status: number
  statusText: string
  message: string
  errors: JsonObject | null
  timeMs: number
}

// A message after a change, like "Color created", with the server's field messages.
export interface CollectionNotice {
  type: 'success' | 'error'
  text: string
  errors: JsonObject | null
}

export interface CollectionState {
  method: Method
  path: string
  body: string
  barError: string
  listPath: string
  items: unknown[]
  count: number | null
  total: number | null
  pagination: Pagination | null
  loadingList: boolean
  listError: { message: string; errors: JsonObject | null } | null
  lastRequest: RequestSummary | null
  sending: boolean
  notice: CollectionNotice | null
  editingId: string | null
}

export type CollectionAction =
  | { type: 'SET_METHOD'; method: Method }
  | { type: 'SET_PATH'; path: string }
  | { type: 'SET_BODY'; body: string }
  | { type: 'BAR_ERROR'; message: string }
  | { type: 'LIST_STARTED' }
  | { type: 'LIST_RECEIVED'; request: CollectionRequest; response: ServerResponse }
  | { type: 'LIST_FAILED'; message: string }
  | { type: 'CHANGE_STARTED' }
  | { type: 'CHANGE_FINISHED'; request: CollectionRequest; response: ServerResponse }
  | { type: 'CHANGE_FAILED'; message: string }
  | { type: 'START_EDIT'; id: string }
  | { type: 'STOP_EDIT' }
  | { type: 'CLEAR_NOTICE' }

function summaryOf(request: CollectionRequest, response: ServerResponse): RequestSummary {
  const body = asObject(response.data)
  return {
    method: request.method,
    path: request.path,
    status: response.status,
    statusText: response.statusText,
    message: typeof body?.message === 'string' ? body.message : '',
    errors: asObject(body?.errors),
    timeMs: response.timeMs,
  }
}

export function initialCollectionState(query: string): CollectionState {
  return {
    // The search bar
    method: 'GET',
    path: query,
    body: '',
    barError: '',
    // The list, and the GET it came from. It's sent again after every change.
    listPath: query,
    items: [],
    count: null,
    total: null,
    pagination: null,
    loadingList: false,
    listError: null,
    // The last request (a search, or a change from the search bar or a form)
    lastRequest: null,
    sending: false,
    // A message after a change, like "Color created"
    notice: null,
    // The _id of the item whose edit form is open
    editingId: null,
  }
}

export function collectionReducer(state: CollectionState, action: CollectionAction): CollectionState {
  switch (action.type) {
    case 'SET_METHOD':
      return { ...state, method: action.method, barError: '' }
    case 'SET_PATH':
      return { ...state, path: action.path, barError: '' }
    case 'SET_BODY':
      return { ...state, body: action.body }
    // A path this page can't use, like /books on the Colors page.
    case 'BAR_ERROR':
      return { ...state, barError: action.message }

    case 'LIST_STARTED':
      return { ...state, loadingList: true, barError: '' }

    case 'LIST_RECEIVED': {
      const { request, response } = action
      const lastRequest = summaryOf(request, response)
      // A search the server turned down leaves the list as it was, and says why.
      if (!isSuccess(response.status)) {
        return {
          ...state,
          loadingList: false,
          lastRequest,
          listError: { message: lastRequest.message || 'That search did not work', errors: lastRequest.errors },
        }
      }

      const body = asObject(response.data)
      const items = itemsOf(body)
      return {
        ...state,
        loadingList: false,
        lastRequest,
        listError: null,
        // The search bar shows the search the list came from (a page button changes it too).
        method: 'GET',
        path: request.path,
        listPath: request.path,
        items,
        count: Number.isInteger(body?.count) ? Number(body?.count) : items.length,
        total: Number.isInteger(body?.total) ? Number(body?.total) : null,
        pagination: paginationOf(body),
        // An edit form stays open only while its item is still in the list.
        editingId: items.some((item) => asObject(item)?._id === state.editingId) ? state.editingId : null,
      }
    }

    // No response at all, like when the server is off.
    case 'LIST_FAILED':
      return { ...state, loadingList: false, listError: { message: action.message, errors: null } }

    case 'CHANGE_STARTED':
      return { ...state, sending: true, notice: null }

    case 'CHANGE_FINISHED': {
      const { request, response } = action
      const lastRequest = summaryOf(request, response)
      const ok = isSuccess(response.status)
      const text = `${request.method} /${request.path}: ${statusLabel(response.status, response.statusText)}. ${lastRequest.message}`
      return {
        ...state,
        sending: false,
        lastRequest,
        notice: { type: ok ? 'success' : 'error', text: text.trim(), errors: lastRequest.errors },
        // A saved edit (or a delete) closes the edit form.
        editingId: ok && request.method !== 'POST' ? null : state.editingId,
      }
    }

    case 'CHANGE_FAILED':
      return { ...state, sending: false, notice: { type: 'error', text: toText(action.message), errors: null } }

    case 'START_EDIT':
      return { ...state, editingId: action.id }
    case 'STOP_EDIT':
      return { ...state, editingId: null }
    case 'CLEAR_NOTICE':
      return { ...state, notice: null }
    default:
      throw new Error(`Unknown collection action: ${(action as { type: string }).type}`)
  }
}
