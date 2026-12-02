'use client'

// The Search page: query the server like in Postman. Pick a method, type a path
// after the API's address ({localhost}:{port}/api/), press Send, and the response
// comes back as cards with page buttons.
import { useCallback, useMemo, useRef } from 'react'
import Alert from '../../components/Alert'
import BodyEditor from '../../components/search/BodyEditor'
import QuickQueries from '../../components/search/QuickQueries'
import RequestBar from '../../components/search/RequestBar'
import RequestHistory from '../../components/search/RequestHistory'
import ResponsePanel from '../../components/search/ResponsePanel'
import { useAuth } from '../../context/useAuth'
import { useExplorer, type CardActions } from '../../hooks/useExplorer'
import type { HistoryEntry } from '../../reducers/explorerReducer'
import { exampleBodyFor } from '../../utils/examples'

export default function SearchPage() {
  const { user } = useAuth()
  const explorer = useExplorer()
  const { state, actions } = explorer
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const hasBody = state.method === 'POST' || state.method === 'PUT'

  // Put the cursor in the body editor once it's on screen (after Edit or Add color).
  const focusBody = useCallback(() => {
    requestAnimationFrame(() => {
      bodyRef.current?.focus({ preventScroll: true })
      bodyRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }, [])

  // The card buttons. The ones that fill in a body also move the cursor there.
  const cardActions = useMemo<CardActions>(
    () => ({
      ...actions,
      edit: (path, fields) => {
        actions.edit(path, fields)
        focusBody()
      },
      load: (method, path, fields) => {
        actions.load(method, path, fields)
        focusBody()
      },
    }),
    [actions, focusBody],
  )

  // Picking a past request puts it back in the search bar. A GET is sent again too.
  function pickFromHistory(entry: HistoryEntry) {
    if (entry.method === 'GET') explorer.send(entry)
    else explorer.loadRequest(entry)
  }

  return (
    <div className="page search-page">
      <div className="page-header">
        <h1>Search</h1>
        <p className="muted">
          Query the server like in Postman: pick a method, type a path and press Send.{' '}
          {user
            ? "You're logged in, so your token goes with every request."
            : "You're a guest, so no token is sent. Log in for the routes that need one."}
        </p>
      </div>

      <section className="request-panel" aria-label="Request">
        <QuickQueries onPick={(path) => explorer.send({ method: 'GET', path })} disabled={state.loading} />
        <RequestBar
          method={state.method}
          path={state.path}
          loading={state.loading}
          onMethodChange={explorer.setMethod}
          onPathChange={explorer.setPath}
          onSend={explorer.sendFromBar}
        />
        {hasBody && <BodyEditor ref={bodyRef} body={state.body} onBodyChange={explorer.setBody} example={exampleBodyFor(state.path)} />}
        {state.notice && (
          <Alert type={state.notice.type} onClose={explorer.clearNotice}>
            {state.notice.text}
          </Alert>
        )}
      </section>

      <div className="search-layout">
        <ResponsePanel
          state={state}
          actions={cardActions}
          currentUserId={user?.id}
          onViewChange={explorer.setView}
          onServerPage={explorer.goToServerPage}
          onCardPage={explorer.setCardPage}
          onBack={explorer.backToList}
          onPageThrough={() => explorer.goToServerPage(1)}
        />
        <RequestHistory history={state.history} onPick={pickFromHistory} onClear={explorer.clearHistory} disabled={state.loading} />
      </div>
    </div>
  )
}
