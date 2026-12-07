// A small stand-in for the server in the page tests. It answers the requests the
// Search Pallettes and Search Colors pages send, with the same response shapes
// as the real routes (message, count, total, pagination and data).
import type { SendOptions, ServerResponse } from '../../api/explorer'

// A pallette or a color.
type Doc = { _id: string; name: string } & Record<string, unknown>

export function createFakeServer() {
  const db: Record<'pallettes' | 'colors', Doc[]> = {
    pallettes: [
      { _id: 'a1', name: 'Ocean', Description: 'Cool blues', colorTypes: 'blue, green', hexcodes: ['#006994', '#40e0d0'], NumberofColors: 2 },
      { _id: 'a2', name: 'Sunset', Description: 'Warm colors', colorTypes: 'red, orange', hexcodes: ['#ff4500'], NumberofColors: 1 },
    ],
    colors: [
      { _id: 'c1', name: 'Teal', colorType: ['blue', 'green'], hexcode: '#40e0d0', opacity: 80, pallette: 'a1' },
      { _id: 'c2', name: 'Deep Sea', colorType: ['blue'], hexcode: '#006994', opacity: 100, pallette: 'a1' },
      { _id: 'c3', name: 'Ember', colorType: ['red'], hexcode: '#ff4500', opacity: 100, pallette: 'a2' },
    ],
  }
  let nextId = 1

  const answer = (status: number, data: unknown): ServerResponse => ({ status, statusText: '', data, timeMs: 1, sizeBytes: 10 })
  // Like populate('pallette') on the server.
  const withPallette = (color: Doc) => ({ ...color, pallette: db.pallettes.find((pallette) => pallette._id === color.pallette) ?? color.pallette })

  async function handle({ method, path, body }: SendOptions) {
    const [route, query = ''] = path.split('?')
    const params = new URLSearchParams(query)
    const [collection, id] = route.split('/')
    if (collection !== 'pallettes' && collection !== 'colors') return answer(404, { message: `${method} /${path} is not a route` })

    const list = db[collection]
    const noun = collection === 'pallettes' ? 'Pallette' : 'Color'
    const show = (item: Doc) => (collection === 'colors' ? withPallette(item) : item)
    const fields = body ? JSON.parse(body) : {}

    if (method === 'GET' && !id) {
      const matching = list
        .filter((item) => !params.get('pallette') || item.pallette === params.get('pallette'))
        .sort((a, b) => a.name.localeCompare(b.name))
      const limit = Number(params.get('limit') ?? 10)
      const page = params.has('page') ? Number(params.get('page')) : null
      const shown = page ? matching.slice((page - 1) * limit, page * limit) : matching.slice(0, limit)
      const pagination = page ? { page, limit, totalPages: Math.ceil(matching.length / limit), prev: null, next: null } : undefined
      return answer(200, { message: `Get all ${collection}`, count: shown.length, total: matching.length, pagination, data: shown.map(show) })
    }

    const index = list.findIndex((item) => item._id === id)
    if (method === 'POST') {
      if (collection === 'pallettes' && list.some((pallette) => pallette.name === fields.name)) {
        return answer(409, { message: `name "${fields.name}" is already taken` })
      }
      const created = { _id: `new${nextId++}`, ...fields }
      if (collection === 'pallettes') created.NumberofColors = fields.hexcodes.length
      list.push(created)
      return answer(201, { message: `${noun} created`, data: show(created) })
    }
    if (index === -1) return answer(404, { message: `${noun} ${id} not found` })
    if (method === 'GET') return answer(200, { message: `Get ${noun.toLowerCase()} by ID`, data: show(list[index]) })
    if (method === 'PUT') {
      list[index] = { ...list[index], ...fields }
      return answer(200, { message: `${noun} updated`, data: show(list[index]) })
    }
    if (method === 'DELETE') {
      const [deleted] = list.splice(index, 1)
      return answer(200, { message: `${noun} deleted`, data: show(deleted) })
    }
    return answer(404, { message: `${method} /${path} is not a route` })
  }

  return { db, handle }
}
