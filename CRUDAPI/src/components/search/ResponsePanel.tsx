'use client'

// The response, like Postman's lower half: the status, how long it took and how
// big it was, then the results as cards (or the raw JSON), with page buttons.
//
// Pages come from one of two places:
// - the server, when the query string has page=N: the "pagination" part of the
//   response says how many pages there are, and each button asks for another page
// - the client, when the server sent everything at once (like /users): the cards
//   are split into pages of CARDS_PER_PAGE here
import { CARDS_PER_PAGE } from '../../config'
import type { CardActions } from '../../hooks/useExplorer'
import { isListResponse, type ExplorerResponse, type ExplorerState, type View } from '../../reducers/explorerReducer'
import { asObject, formatBytes, itemsOf, paginationOf, statusClass, statusLabel, toText } from '../../utils/format'
import { hasParam, resourceOf } from '../../utils/paths'
import Alert from '../Alert'
import LoadingScreen from '../LoadingScreen'
import Pagination from '../Pagination'
import JsonView from './JsonView'
import ResultCards from './ResultCards'

// A hint for the error codes this server sends.
const ERROR_HINTS: Record<number, string> = {
  400: "The server couldn't use something in the request. The message above says what.",
  401: 'This route needs a login token. Log in again if yours has expired.',
  403: "You're logged in, but this isn't yours to change.",
  404: 'Nothing is at that path or ID.',
  409: 'Something with that value already exists.',
  429: 'Too many calls to the geospatial API. Wait a minute, then try again.',
}

// The field-by-field messages from a 400, like { email: 'email is required' }.
function ErrorDetails({ status, errors }: { status: number; errors: unknown }) {
  const found = asObject(errors)
  const fields = found ? Object.entries(found) : []
  const hint = ERROR_HINTS[status] ?? (status >= 500 ? 'Something went wrong on the server.' : '')

  return (
    <div className="error-details">
      {hint && <p>{hint}</p>}
      {fields.length > 0 && (
        <ul>
          {fields.map(([field, message]) => (
            <li key={field}>
              <code>{field}</code> {toText(message)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface ResultSummaryProps {
  response: ExplorerResponse
  items: unknown[]
  cardPages: number
  onPageThrough: () => void
}

// "Showing 6 of 105", plus a way into pages when the server stopped at its default limit.
function ResultSummary({ response, items, cardPages, onPageThrough }: ResultSummaryProps) {
  if (!isListResponse(response)) return null
  const body = asObject(response.data)
  const count = body?.count
  const total = typeof body?.total === 'number' && Number.isInteger(body.total) ? body.total : null
  const shown = typeof count === 'number' && Number.isInteger(count) ? count : items.length

  if (paginationOf(body) || total === null || total <= shown) {
    const of = total !== null && total !== shown ? ` of ${total}` : ''
    const perPage = cardPages > 1 ? `, ${CARDS_PER_PAGE} to a page` : ''
    return (
      <p className="result-summary">
        {shown}
        {of} {shown === 1 && !of ? 'result' : 'results'}
        {perPage}
      </p>
    )
  }

  // page can't be used with skip, so the button only shows without one.
  return (
    <p className="result-summary">
      Showing the first {shown} of {total}.{' '}
      {!hasParam(response.path, 'skip') && (
        <button type="button" className="link-button" onClick={onPageThrough}>
          See them all in pages
        </button>
      )}
    </p>
  )
}

interface ResponsePanelProps {
  state: ExplorerState
  actions: CardActions
  currentUserId?: number
  onViewChange: (view: View) => void
  onServerPage: (page: number) => void
  onCardPage: (page: number) => void
  onBack: () => void
  onPageThrough: () => void
}

export default function ResponsePanel({
  state,
  actions,
  currentUserId,
  onViewChange,
  onServerPage,
  onCardPage,
  onBack,
  onPageThrough,
}: ResponsePanelProps) {
  const { response, loading, networkError, view, cardPage, lastList } = state

  if (networkError) {
    return (
      <section className="response-panel" aria-label="Response">
        <Alert type="error" title="No response">
          {networkError}
        </Alert>
      </section>
    )
  }

  if (!response) {
    return (
      <section className="response-panel" aria-label="Response">
        {loading ? (
          <LoadingScreen message="Sending…" />
        ) : (
          <p className="empty-state">Pick a collection above, or type a path and press Send.</p>
        )}
      </section>
    )
  }

  const body = asObject(response.data)
  const items = itemsOf(body)
  const failed = response.status >= 400
  const pagination = paginationOf(body)

  // Pages of cards, when the server didn't send pages.
  const cardPages = pagination ? 1 : Math.ceil(items.length / CARDS_PER_PAGE)
  const page = Math.min(cardPage, Math.max(cardPages, 1))
  const shownItems = pagination ? items : items.slice((page - 1) * CARDS_PER_PAGE, page * CARDS_PER_PAGE)

  const showBack = !isListResponse(response) && lastList && lastList !== response.path

  return (
    <section className={`response-panel${loading ? ' is-loading' : ''}`} aria-label="Response" aria-busy={loading}>
      <div className="response-header">
        <div className="response-meta" aria-live="polite">
          <span className={`status-pill ${statusClass(response.status)}`}>{statusLabel(response.status, response.statusText)}</span>
          <span>{response.timeMs} ms</span>
          <span>{formatBytes(response.sizeBytes)}</span>
          {loading && <span className="spinner spinner-small" aria-label="Sending" />}
        </div>
        <div className="view-toggle" role="group" aria-label="Show the response as">
          <button type="button" aria-pressed={view === 'cards'} onClick={() => onViewChange('cards')}>
            Cards
          </button>
          <button type="button" aria-pressed={view === 'json'} onClick={() => onViewChange('json')}>
            JSON
          </button>
        </div>
      </div>

      <p className="response-request">
        <span className={`method-tag method-${response.method.toLowerCase()}`}>{response.method}</span>
        <code>/{response.path}</code>
      </p>
      {typeof body?.message === 'string' && <p className={`response-message${failed ? ' is-error' : ''}`}>{body.message}</p>}

      {/* While a request is on its way, the buttons in here are off, so nothing gets sent twice. */}
      <fieldset className="plain-fieldset" disabled={loading}>
        {showBack && (
          <button type="button" className="link-button back-link" onClick={onBack}>
            ← Back to results
          </button>
        )}

        {view === 'json' && <JsonView value={response.data} />}
        {view === 'cards' && failed && <ErrorDetails status={response.status} errors={body?.errors} />}
        {view === 'cards' && !failed && (
          <>
            <ResultSummary response={response} items={items} cardPages={cardPages} onPageThrough={onPageThrough} />
            <ResultCards items={shownItems} resource={resourceOf(response.path)} actions={actions} currentUserId={currentUserId} />
          </>
        )}
      </fieldset>

      {pagination && <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={onServerPage} disabled={loading} />}
      {!pagination && view === 'cards' && !failed && <Pagination page={page} totalPages={cardPages} onPageChange={onCardPage} />}
    </section>
  )
}
