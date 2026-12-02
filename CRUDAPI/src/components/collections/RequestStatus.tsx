// One line about the last request, like Postman's status bar:
// 200 OK  GET /colors?page=1&limit=10  23 ms  Get all colors
import type { RequestSummary } from '../../reducers/collectionReducer'
import { statusClass, statusLabel } from '../../utils/format'

export default function RequestStatus({ request }: { request: RequestSummary | null }) {
  if (!request) return null

  return (
    <p className="request-status" aria-live="polite">
      <span className={`status-pill ${statusClass(request.status)}`}>{statusLabel(request.status, request.statusText)}</span>
      <span className={`method-tag method-${request.method.toLowerCase()}`}>{request.method}</span>
      <code className="request-status-path">/{request.path}</code>
      <span className="muted">{request.timeMs} ms</span>
      {request.message && <span className="request-status-message">{request.message}</span>}
    </p>
  )
}
