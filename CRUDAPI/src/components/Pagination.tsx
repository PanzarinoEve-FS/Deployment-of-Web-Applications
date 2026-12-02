'use client'

// Page buttons: ‹ Prev  1 … 4 5 6 … 12  Next ›
// The search page uses it for pages from the server and for pages of cards.
import { pageNumbers } from '../utils/pages'

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  disabled?: boolean
}

export default function Pagination({ page, totalPages, onPageChange, disabled = false }: PaginationProps) {
  // One page (or none) doesn't need buttons, unless it's a page past the end.
  if (totalPages <= 1 && page <= 1) return null

  // A page past the end goes back to the last page.
  const previous = page > totalPages ? Math.max(totalPages, 1) : page - 1

  return (
    <nav className="pagination" aria-label="Pages of results">
      <button type="button" onClick={() => onPageChange(previous)} disabled={disabled || page <= 1}>
        ‹ Prev
      </button>
      {pageNumbers(page, totalPages).map((item, index) =>
        item === '…' ? (
          <span key={`gap-${index}`} className="pagination-gap" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={item === page ? 'is-current' : undefined}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`Page ${item}`}
            onClick={() => onPageChange(item)}
            disabled={disabled || item === page}
          >
            {item}
          </button>
        ),
      )}
      <button type="button" onClick={() => onPageChange(page + 1)} disabled={disabled || page >= totalPages}>
        Next ›
      </button>
      <span className="pagination-label">
        Page {page} of {Math.max(totalPages, 1)}
      </span>
    </nav>
  )
}
