'use client'

// The edit forms need every field of a pallette or color.
// A search with select= can leave some out, so then the whole document is loaded first.
import { useEffect, useState } from 'react'
import { getList } from '../api/collections'
import { errorMessage, isCancelled } from '../api/errors'
import type { JsonObject } from '../types/api'
import { asObject } from '../utils/format'

export interface FullDocument {
  status: 'loading' | 'ready' | 'error'
  document: JsonObject | null
  message: string
}

export function useFullDocument(route: string, item: JsonObject, fields: string[]): FullDocument {
  const complete = fields.every((field) => item[field] !== undefined)
  const [loaded, setLoaded] = useState<FullDocument>({ status: 'loading', document: null, message: '' })
  const id = typeof item._id === 'string' ? item._id : ''

  useEffect(() => {
    if (complete) return undefined
    const controller = new AbortController()
    getList(`${route}/${id}`, controller.signal)
      .then((response) => {
        const body = asObject(response.data)
        const document = asObject(body?.data)
        if (response.status === 200 && document) setLoaded({ status: 'ready', document, message: '' })
        else {
          const message = typeof body?.message === 'string' && body.message ? body.message : `The server answered ${response.status}`
          setLoaded({ status: 'error', document: null, message })
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled(error)) setLoaded({ status: 'error', document: null, message: errorMessage(error) })
      })
    return () => controller.abort()
  }, [complete, route, id])

  return complete ? { status: 'ready', document: item, message: '' } : loaded
}
