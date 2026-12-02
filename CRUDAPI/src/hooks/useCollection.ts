'use client'

// The Pallettes and Colors pages:
// a list from the database that the search bar queries, loaded again after every create, edit and delete, so it always shows what's in the database.
// The state lives in collectionReducer.
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { getList, sendChange } from '../api/collections'
import { errorMessage, isCancelled } from '../api/errors'
import type { ServerResponse } from '../api/explorer'
import { useAuth } from '../context/useAuth'
import { collectionReducer, initialCollectionState, type CollectionRequest } from '../reducers/collectionReducer'
import type { Method } from '../types/api'
import { formErrorsFrom, type FieldErrors } from '../utils/collectionRules'
import { paginationOf } from '../utils/format'
import { normalizePath, routeOf, setPageParam } from '../utils/paths'
import { readJSON, writeJSON } from '../utils/storage'
import { collectionKey } from '../utils/storageKeys'

const isSuccess = (status: number) => status >= 200 && status < 300

export type CollectionRoute = 'pallettes' | 'colors'

// What the Create and Edit forms get back, so they can show the server's message next to each field.
export interface SaveResult {
  ok: boolean
  errors: FieldErrors
}

// True when the path is in this page's collection: "colors", "colors?sort=name" or "colors/<id>".
export function inCollection(path: string, route: string): boolean {
  const start = routeOf(path).toLowerCase()
  return start === route || start.startsWith(`${route}/`)
}

export function useCollection({ route, defaultQuery }: { route: CollectionRoute; defaultQuery: string }) {
  const { user } = useAuth()
  // A link can send a search in the address, like a pallette's colors: /colors?query=colors%3Fpallette%3D...
  const linkQuery = useSearchParams().get('query')
  const storageKey = collectionKey(route, user?.id)

  // Start with the search a link sent, the last one used on this page, or the default one.
  const [state, dispatch] = useReducer(collectionReducer, null, () => {
    const first = [linkQuery, readJSON(storageKey)].find(
      (query): query is string => typeof query === 'string' && inCollection(query, route),
    )
    return initialCollectionState(first ? normalizePath(first) : defaultQuery)
  })

  const listController = useRef<AbortController | null>(null)
  const listPathRef = useRef(state.listPath)
  useEffect(() => {
    listPathRef.current = state.listPath
  }, [state.listPath])

  // Save the list's search, so it's back after a reload.
  useEffect(() => {
    writeJSON(storageKey, state.listPath)
  }, [storageKey, state.listPath])

  // A link's search is only for this visit, so it comes off the address.
  useEffect(() => {
    if (linkQuery) window.history.replaceState(null, '', window.location.pathname)
  }, [linkQuery])

  // GET the list. A newer search cancels one that's still going.
  const loadList = useCallback(async (path: string): Promise<ServerResponse | null> => {
    const request: CollectionRequest = { method: 'GET', path: normalizePath(path) }
    listController.current?.abort()
    const controller = new AbortController()
    listController.current = controller

    dispatch({ type: 'LIST_STARTED' })
    try {
      const response = await getList(request.path, controller.signal)
      dispatch({ type: 'LIST_RECEIVED', request, response })
      return response
    } catch (error) {
      if (isCancelled(error)) return null
      dispatch({ type: 'LIST_FAILED', message: errorMessage(error) })
      return null
    } finally {
      if (listController.current === controller) listController.current = null
    }
  }, [])

  // Load the list again after a change, so it shows what's in the database now.
  const refresh = useCallback(async () => {
    const path = listPathRef.current
    const response = await loadList(path)
    // Deleting the only item on the last page leaves that page empty, so go to the new last page.
    const pagination = paginationOf(response?.data)
    if (pagination && pagination.totalPages >= 1 && pagination.page > pagination.totalPages) {
      await loadList(setPageParam(path, pagination.totalPages))
    }
  }, [loadList])

  // POST, PUT or DELETE, then load the list again when it worked.
  const change = useCallback(async (method: Method, path: string, body?: unknown): Promise<ServerResponse | null> => {
    const request: CollectionRequest = { method, path: normalizePath(path) }
    dispatch({ type: 'CHANGE_STARTED' })
    try {
      const response = await sendChange(method, request.path, body)
      dispatch({ type: 'CHANGE_FINISHED', request, response })
      if (isSuccess(response.status)) await refresh()
      return response
    } catch (error) {
      dispatch({ type: 'CHANGE_FAILED', message: errorMessage(error) })
      return null
    }
  }, [refresh])

  // Cancel a search that's still going when the page closes.
  useEffect(() => {
    const controllers = listController
    return () => controllers.current?.abort()
  }, [])

  // Load the list when the page opens.
  const [firstPath] = useState(state.listPath)
  useEffect(() => {
    loadList(firstPath)
  }, [firstPath, loadList])

  // The search bar's button. GET searches the list, and the other methods make a change.
  const { method, path, body, listPath } = state
  const submitBar = useCallback(() => {
    const cleanPath = normalizePath(path)
    if (!inCollection(cleanPath, route)) {
      dispatch({ type: 'BAR_ERROR', message: `This page searches /${route}. Start the path with ${route}, like ${defaultQuery}` })
      return
    }
    if (method === 'GET') loadList(cleanPath)
    else change(method, cleanPath, body)
  }, [method, path, body, route, defaultQuery, loadList, change])

  // The Create and Edit forms send an object, and get back { ok, errors } so
  // they can show the server's message next to each field.
  const save = useCallback(async (saveMethod: Method, savePath: string, fields: object): Promise<SaveResult> => {
    const response = await change(saveMethod, savePath, fields)
    if (!response) return { ok: false, errors: {} }
    if (isSuccess(response.status)) return { ok: true, errors: {} }
    return { ok: false, errors: formErrorsFrom(response) }
  }, [change])

  const create = useCallback((fields: object) => save('POST', route, fields), [save, route])
  const update = useCallback((id: string, fields: object) => save('PUT', `${route}/${id}`, fields), [save, route])

  // The × button: ask first, then DELETE.
  const remove = useCallback(async (id: string, label: string) => {
    if (!window.confirm(`Delete ${label}? This can't be undone.`)) return null
    return change('DELETE', `${route}/${id}`)
  }, [change, route])

  return {
    state,
    setMethod: (value: Method) => dispatch({ type: 'SET_METHOD', method: value }),
    setPath: (value: string) => dispatch({ type: 'SET_PATH', path: value }),
    setBody: (value: string) => dispatch({ type: 'SET_BODY', body: value }),
    search: loadList,
    goToPage: (page: number) => loadList(setPageParam(listPath, page)),
    submitBar,
    create,
    update,
    remove,
    startEdit: (id: string) => dispatch({ type: 'START_EDIT', id }),
    stopEdit: () => dispatch({ type: 'STOP_EDIT' }),
    clearNotice: () => dispatch({ type: 'CLEAR_NOTICE' }),
  }
}

// Everything useCollection gives a page.
export type Collection = ReturnType<typeof useCollection>
