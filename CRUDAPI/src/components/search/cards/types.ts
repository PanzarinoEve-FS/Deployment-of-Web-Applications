// What every resource card gets: the document, the card buttons, and who's logged in.
import type { CardActions } from '../../../hooks/useExplorer'
import type { JsonObject } from '../../../types/api'

export interface CardProps {
  item: JsonObject
  actions: CardActions
  currentUserId?: number
}
