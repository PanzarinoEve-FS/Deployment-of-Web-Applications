'use client'

// A small button along the bottom of a card. danger makes it red, for Delete.
import type { ReactNode } from 'react'

interface CardButtonProps {
  onClick: () => void
  danger?: boolean
  children: ReactNode
}

export default function CardButton({ onClick, danger = false, children }: CardButtonProps) {
  return (
    <button type="button" className={`card-button${danger ? ' card-button-danger' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}
