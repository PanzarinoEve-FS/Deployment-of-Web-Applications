'use client'

// The last requests, newest first. Picking one puts it back in the search bar
// (and a GET is sent again, since that's safe to repeat). The entries are off
// while a request is on its way.
import type { HistoryEntry } from '../../reducers/explorerReducer'
import { statusClass } from '../../utils/format'

interface RequestHistoryProps {
  history: HistoryEntry[]
  onPick: (entry: HistoryEntry) => void
  onClear: () => void
  disabled?: boolean
}

export default function RequestHistory({ history, onPick, onClear, disabled = false }: RequestHistoryProps) {
  return (
    <aside className="history" aria-labelledby="history-title">
      <div className="history-header">
        <h2 id="history-title">History</h2>
        {history.length > 0 && (
          <button type="button" className="link-button" onClick={onClear}>
            Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <p className="muted">Your requests show up here.</p>
      ) : (
        <fieldset className="plain-fieldset" disabled={disabled}>
          <ol className="history-list">
            {history.map((entry, index) => (
              <li key={`${entry.at}-${index}`}>
                <button type="button" className="history-item" onClick={() => onPick(entry)} title={`${entry.method} /${entry.path}`}>
                  <span className={`method-tag method-${entry.method.toLowerCase()}`}>{entry.method}</span>
                  <span className="history-path">/{entry.path}</span>
                  <span className={`history-status ${entry.status ? statusClass(entry.status) : 'status-none'}`}>
                    {entry.status ?? 'failed'}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </fieldset>
      )}
    </aside>
  )
}
