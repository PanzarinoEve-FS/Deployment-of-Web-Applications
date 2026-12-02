'use client'

// The results as a grid of cards. The path picks the card: /colors uses ColorCard,
// /users uses UserCard, and so on. Anything else uses GenericCard.
import type { ComponentType } from 'react'
import type { CardActions } from '../../hooks/useExplorer'
import { asObject, toText } from '../../utils/format'
import type { Resource } from '../../utils/paths'
import BookCard from './cards/BookCard'
import ColorCard from './cards/ColorCard'
import GenericCard from './cards/GenericCard'
import GeoDataCard from './cards/GeoDataCard'
import PalletteCard from './cards/PalletteCard'
import type { CardProps } from './cards/types'
import UserCard from './cards/UserCard'

const CARDS: Partial<Record<Resource, ComponentType<CardProps>>> = {
  pallette: PalletteCard,
  color: ColorCard,
  user: UserCard,
  book: BookCard,
  geo: GeoDataCard,
}

// A key that stays the same for the same document, so React keeps the right card.
function keyOf(item: unknown, index: number): string {
  const document = asObject(item)
  const id = document?._id ?? document?.id ?? document?.bookId
  return id === undefined ? `item-${index}` : `${toText(id)}-${index}`
}

interface ResultCardsProps {
  items: unknown[]
  resource: Resource
  actions: CardActions
  currentUserId?: number
}

export default function ResultCards({ items, resource, actions, currentUserId }: ResultCardsProps) {
  if (items.length === 0) return <p className="empty-state">No results.</p>

  const Card = CARDS[resource]
  return (
    <ul className="card-grid">
      {items.map((item, index) => {
        // Only a plain object can go in a resource card.
        const document = asObject(item)
        return (
          <li key={keyOf(item, index)}>
            {document && Card ? <Card item={document} actions={actions} currentUserId={currentUserId} /> : <GenericCard item={item} />}
          </li>
        )
      })}
    </ul>
  )
}
