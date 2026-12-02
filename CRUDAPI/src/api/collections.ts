// Calls for the Pallettes and Colors pages (server/routes/pallettes.ts and colors.ts).
// They use sendRequest (api/explorer.ts), so every status comes back as a response, the
// same as on the Search page.
import type { Method } from '../types/api'
import { asObject, toText } from '../utils/format'
import { toRequestPath } from '../utils/paths'
import { sendRequest, type ServerResponse } from './explorer'

// A pallette in the color form's dropdown and the Colors page's filter.
export interface PalletteOption {
  _id: string
  name: string
}

// GET a list (or one document) with any query string, like "colors?sort=name&page=1&limit=10".
export function getList(path: string, signal?: AbortSignal): Promise<ServerResponse> {
  return sendRequest({ method: 'GET', path: toRequestPath(path), signal })
}

// POST, PUT or DELETE. body is an object from a form, or the text typed in the search bar.
export function sendChange(method: Method, path: string, body?: unknown): Promise<ServerResponse> {
  const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)
  return sendRequest({ method, path: toRequestPath(path), body: text })
}

// The pallettes for the color form's dropdown: only their names, A to Z.
// 100 is the most the server sends in one page.
export async function getPalletteOptions(signal?: AbortSignal): Promise<PalletteOption[]> {
  const response = await getList('pallettes?select=name&sort=name&limit=100', signal)
  const list = asObject(response.data)?.data
  if (!Array.isArray(list)) return []
  return list.flatMap((item: unknown) => {
    const pallette = asObject(item)
    return pallette ? [{ _id: toText(pallette._id), name: toText(pallette.name) }] : []
  })
}
