'use client'

// Everything the search page does: send requests, keep the history, and run the card buttons.
// The state lives in explorerReducer, so every change goes through one place.
import { startTransition, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { errorMessage, isCancelled } from '../api/errors'
import { sendRequest, type ServerResponse } from '../api/explorer'
import { useAuth } from '../context/useAuth'
import {
  explorerReducer,
  restoreExplorerState,
  savedPart,
  type ExplorerRequest,
  type View,
} from '../reducers/explorerReducer'
import type { JsonObject, Method } from '../types/api'
import { asObject, paginationOf, statusLabel, toText } from '../utils/format'
import { normalizePath, routeOf, setPageParam, toRequestPath } from '../utils/paths'
import { readJSON, writeJSON } from '../utils/storage'
import { searchKey } from '../utils/storageKeys'
import { useNavigate } from './useNavigate'

const isSuccess = (status: number) => status >= 200 && status < 300

// Fields for a POST or PUT body, as the JSON text the body editor shows.
const toBody = (fields?: JsonObject) => (fields === undefined ? '' : JSON.stringify(fields, null, 2))

// A response, with the request it answered.
export interface SendResult extends ServerResponse {
  at: number
  method: Method
  path: string
}

// keepNotice keeps the message on screen, and restoreCardPage goes back to the page
// of cards the last list was on.
interface SendExtras {
  keepNotice?: boolean
  restoreCardPage?: boolean
}

// The buttons on the result cards.
export interface CardActions {
  load: (method: Method, path: string, fields?: JsonObject) => void
  view: (path: string) => void
  edit: (path: string, fields: JsonObject) => void
  send: (method: Method, path: string, fields?: JsonObject) => void
  remove: (path: string, label: string) => Promise<void>
}

export function useExplorer() {
  const { user, syncUser, accountDeleted } = useAuth()
  const navigate = useNavigate()
  const myId = user?.id

  // Each user has their own saved request bar and history.
  const storageKey = searchKey(myId)
  const [state, dispatch] = useReducer(explorerReducer, storageKey, (key) => restoreExplorerState(readJSON(key)))

  // The request on its way: { method, controller }.
  const inFlight = useRef<{ method: Method; controller: AbortController } | null>(null)

  // Save the request bar, history and view after every change (without passwords),
  // so they're back after a reload.
  const { method, path, body, history, view, response, lastList } = state
  useEffect(() => {
    writeJSON(storageKey, savedPart({ method, path, body, history, view }))
  }, [storageKey, method, path, body, history, view])

  // Changing or deleting your own account from the search bar keeps the login in step.
  // show() puts the response on screen.
  const keepLoginInStep = useCallback((request: ExplorerRequest, result: ServerResponse, show: () => void) => {
    const match = /^users\/(\d+)$/i.exec(routeOf(request.path))
    const mine = match !== null && typeof myId === 'number' && Number(match[1]) === myId && isSuccess(result.status)
    if (mine && request.method === 'DELETE') {
      // Go to Login, where it says the account was deleted. It all shows up together,
      // so this page never shows up again for a guest.
      startTransition(() => {
        show()
        accountDeleted(myId)
        navigate('/login', { replace: true })
      })
      return
    }
    show()
    if (mine && request.method === 'PUT') syncUser(asObject(result.data)?.data)
  }, [myId, syncUser, accountDeleted, navigate])

  // Send a request and show its response. Returns the response, or null when there wasn't one.
  const send = useCallback(async (request: ExplorerRequest, options: SendExtras = {}): Promise<SendResult | null> => {
    const clean = { method: request.method, path: normalizePath(request.path), body: request.body ?? '' }

    // A POST, PUT or DELETE on its way is never cancelled, because the server would
    // still do it. Nothing new is sent until it's back.
    if (inFlight.current && inFlight.current.method !== 'GET') return null
    // A newer request cancels a GET that's still going, so a slow old answer can't replace it.
    inFlight.current?.controller.abort()
    const controller = new AbortController()
    inFlight.current = { method: clean.method, controller }

    dispatch({ type: 'SEND_STARTED', request: clean, keepNotice: options.keepNotice })
    try {
      const sent = await sendRequest({ ...clean, path: toRequestPath(clean.path), signal: controller.signal })
      const result = { ...sent, at: Date.now() }
      keepLoginInStep(clean, result, () =>
        dispatch({ type: 'SEND_SUCCEEDED', request: clean, response: result, restoreCardPage: options.restoreCardPage }),
      )
      return { ...result, method: clean.method, path: clean.path }
    } catch (error) {
      if (isCancelled(error)) return null
      dispatch({ type: 'SEND_FAILED', request: clean, message: errorMessage(error), at: Date.now() })
      return null
    } finally {
      if (inFlight.current?.controller === controller) inFlight.current = null
    }
  }, [keepLoginInStep])

  // Cancel a request that's still going when the page closes.
  useEffect(() => {
    const requests = inFlight
    return () => requests.current?.controller.abort()
  }, [])

  // After a page load, send the last GET that was really sent again, so its
  // results are back on screen. (Something half typed in the bar isn't sent,
  // and a POST, PUT or DELETE is never sent again by itself.) The first visit
  // sends the bar's starting GET.
  const [firstRequest] = useState<ExplorerRequest | null>(() => {
    const lastGet = history.find((entry) => entry.method === 'GET')
    if (lastGet) return lastGet
    return history.length === 0 && method === 'GET' ? { method, path, body } : null
  })
  useEffect(() => {
    if (firstRequest) send(firstRequest)
  }, [firstRequest, send])

  // The Send button: send what's in the request bar.
  const sendFromBar = useCallback(() => send({ method, path, body }), [send, method, path, body])

  // Another page from the server: the same request, with page=N.
  const goToServerPage = useCallback((page: number) => {
    if (response) send({ method: 'GET', path: setPageParam(response.path, page) })
  }, [send, response])

  // Back to the last list of results, on the page of cards it was on.
  const backToList = useCallback(() => {
    if (lastList) send({ method: 'GET', path: lastList }, { restoreCardPage: true })
  }, [send, lastList])

  // The buttons on the result cards.
  const actions = useMemo<CardActions>(() => {
    // Fill the request bar without sending, so the body can be changed first.
    const load = (loadMethod: Method, loadPath: string, fields?: JsonObject) => {
      dispatch({ type: 'LOAD_REQUEST', request: { method: loadMethod, path: loadPath, body: toBody(fields) } })
    }

    return {
      load,
      // GET one document, like GET pallettes/:id
      view: (viewPath) => {
        send({ method: 'GET', path: viewPath })
      },
      // PUT with the card's fields in the body. Nothing's sent until Send is pressed.
      edit: (editPath, fields) => load('PUT', editPath, fields),
      // Send right away, like Save on a live weather card.
      send: (sendMethod, sendPath, fields) => {
        send({ method: sendMethod, path: sendPath, body: toBody(fields) })
      },
      // DELETE after asking first, then load the list again so the card is gone.
      remove: async (removePath, label) => {
        if (!window.confirm(`Delete ${label}? This can't be undone.`)) return
        const result = await send({ method: 'DELETE', path: removePath })
        if (!result) return

        const ok = isSuccess(result.status)
        const text = `DELETE /${result.path}: ${statusLabel(result.status)}. ${toText(asObject(result.data)?.message)}`
        dispatch({ type: 'SHOW_NOTICE', notice: { type: ok ? 'success' : 'error', text: text.trim() } })
        if (!ok || !lastList) return

        // The same list, on the same page of cards, with the message still showing.
        const list = await send({ method: 'GET', path: lastList }, { keepNotice: true, restoreCardPage: true })
        // Deleting the only card on the last page leaves that page empty, so go to the new last page.
        const pagination = paginationOf(list?.data)
        if (pagination && pagination.totalPages >= 1 && pagination.page > pagination.totalPages) {
          send({ method: 'GET', path: setPageParam(lastList, pagination.totalPages) }, { keepNotice: true })
        }
      },
    }
  }, [send, lastList])

  return {
    state,
    setMethod: (value: Method) => dispatch({ type: 'SET_METHOD', method: value }),
    setPath: (value: string) => dispatch({ type: 'SET_PATH', path: value }),
    setBody: (value: string) => dispatch({ type: 'SET_BODY', body: value }),
    setView: (value: View) => dispatch({ type: 'SET_VIEW', view: value }),
    setCardPage: (page: number) => dispatch({ type: 'SET_CARD_PAGE', page }),
    clearNotice: () => dispatch({ type: 'CLEAR_NOTICE' }),
    clearHistory: () => dispatch({ type: 'CLEAR_HISTORY' }),
    loadRequest: (request: ExplorerRequest) => dispatch({ type: 'LOAD_REQUEST', request }),
    send,
    sendFromBar,
    goToServerPage,
    backToList,
    actions,
  }
}
