'use client'

// What the Search Pallettes and Search Colors pages share: the nav between them,
// the search bar ({localhost}:{port}/api/ with the method button and the Search
// button), the last request, the list with its pages, and a side column for
// the Create form. Each page passes in its own list items and form.
import type { ReactNode } from 'react'
import type { Collection, CollectionRoute } from '../../hooks/useCollection'
import type { CollectionState } from '../../reducers/collectionReducer'
import type { JsonObject, Method } from '../../types/api'
import type { QuickQuery } from '../../utils/examples'
import { exampleBodyFor } from '../../utils/examples'
import { toText } from '../../utils/format'
import { hasParam, setPageParam } from '../../utils/paths'
import Alert from '../Alert'
import LoadingScreen from '../LoadingScreen'
import Pagination from '../Pagination'
import BodyEditor from '../search/BodyEditor'
import RequestBar from '../search/RequestBar'
import CollectionTabs from './CollectionTabs'
import RequestStatus from './RequestStatus'

// What each method does on these pages, under the search bar.
const BAR_HINTS: Record<Method, (route: string) => string> = {
  GET: (route) => `Search with a query string (filter, sort, select and page), like ${route}?sort=-name&page=2`,
  POST: (route) => `POST ${route} with a JSON body makes a new one. The Create form does the same.`,
  PUT: (route) => `PUT ${route}/<id> with the fields to change. Edit on the list does the same.`,
  DELETE: (route) => `DELETE ${route}/<id> deletes one. × on the list does the same.`,
}

// The server's message for each field, like "name  name is required".
function ErrorList({ errors }: { errors: JsonObject | null }) {
  const entries = errors ? Object.entries(errors) : []
  if (entries.length === 0) return null
  return (
    <ul className="error-list">
      {entries.map(([field, message]) => (
        <li key={field}>
          <code>{field}</code> {toText(message)}
        </li>
      ))}
    </ul>
  )
}

interface ListSummaryProps {
  state: CollectionState
  route: string
  noun: string
  onPageThrough: () => void
}

// "10 of 105 colors", or a way into pages when the server stopped at its default limit.
function ListSummary({ state, route, noun, onPageThrough }: ListSummaryProps) {
  const { total, pagination, listPath } = state
  const count = state.count ?? 0

  // page can't be used with skip, so the button only shows without one.
  if (!pagination && total !== null && total > count) {
    return (
      <p className="result-summary">
        Showing the first {count} of {total} {route}.{' '}
        {!hasParam(listPath, 'skip') && (
          <button type="button" className="link-button" onClick={onPageThrough}>
            See them all in pages
          </button>
        )}
      </p>
    )
  }

  const of = total !== null && total !== count ? ` of ${total}` : ''
  return (
    <p className="result-summary">
      {count}
      {of} {count === 1 && !of ? noun : route}
    </p>
  )
}

interface CollectionShellProps {
  title: string
  intro: string
  route: CollectionRoute
  noun: string
  collection: Collection
  examples: QuickQuery[]
  filters?: ReactNode
  aside: ReactNode
  children: ReactNode
}

export default function CollectionShell({ title, intro, route, noun, collection, examples, filters, aside, children }: CollectionShellProps) {
  const { state } = collection
  const hasBody = state.method === 'POST' || state.method === 'PUT'
  const firstLoad = state.lastRequest === null && !state.listError

  return (
    <div className="page collection-page">
      <CollectionTabs />
      <div className="page-header">
        <h1>{title}</h1>
        <p className="muted">{intro}</p>
      </div>

      <div className="collection-layout">
        <div className="collection-main">
          <section className="request-panel" aria-label={`Search the ${route}`}>
            <div className="quick-queries">
              <span className="quick-label">GET</span>
              {examples.map(({ label, path }) => (
                <button
                  key={path}
                  type="button"
                  className="chip"
                  onClick={() => collection.search(path)}
                  disabled={state.loadingList}
                  title={`GET /${path}`}
                >
                  {label}
                </button>
              ))}
              {filters}
            </div>
            <RequestBar
              method={state.method}
              path={state.path}
              loading={state.loadingList || state.sending}
              submitLabel={state.method === 'GET' ? 'Search' : 'Send'}
              busyLabel={state.method === 'GET' ? 'Searching…' : 'Sending…'}
              onMethodChange={collection.setMethod}
              onPathChange={collection.setPath}
              onSend={collection.submitBar}
            />
            {state.barError ? (
              <p className="field-error bar-message" role="alert">
                {state.barError}
              </p>
            ) : (
              <p className="field-hint bar-message">{BAR_HINTS[state.method](route)}</p>
            )}
            {hasBody && <BodyEditor body={state.body} onBodyChange={collection.setBody} example={exampleBodyFor(route)} />}
          </section>

          {state.notice && (
            <Alert type={state.notice.type} onClose={collection.clearNotice}>
              {state.notice.text}
              <ErrorList errors={state.notice.errors} />
            </Alert>
          )}

          <section
            className={`response-panel collection-results${state.loadingList ? ' is-loading' : ''}`}
            aria-label={`The ${route}`}
            aria-busy={state.loadingList}
          >
            <RequestStatus request={state.lastRequest} />
            {state.listError && (
              <Alert type="error" title="That search didn't work">
                {state.listError.message}
                <ErrorList errors={state.listError.errors} />
              </Alert>
            )}
            {state.listError && state.items.length > 0 && (
              <p className="muted">
                Still showing the results for <code>GET /{state.listPath}</code>
              </p>
            )}

            {firstLoad ? (
              <LoadingScreen message={`Loading the ${route}…`} />
            ) : (
              <>
                {!state.listError && (
                  <ListSummary
                    state={state}
                    route={route}
                    noun={noun}
                    onPageThrough={() => collection.search(setPageParam(state.listPath, 1))}
                  />
                )}
                {state.items.length === 0 && !state.listError ? <p className="empty-state">No {route} match this search.</p> : children}
              </>
            )}

            {state.pagination && (
              <Pagination
                page={state.pagination.page}
                totalPages={state.pagination.totalPages}
                onPageChange={collection.goToPage}
                disabled={state.loadingList}
              />
            )}
          </section>
        </div>

        <aside className="collection-side">{aside}</aside>
      </div>
    </div>
  )
}
