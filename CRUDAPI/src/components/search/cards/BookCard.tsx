'use client'

// A book from /books (kept in the server's memory, from module 1).
import { EDITABLE_FIELDS, pickFields } from '../../../utils/fields'
import { toText } from '../../../utils/format'
import CardButton from './CardButton'
import CardShell from './CardShell'
import Facts from './Facts'
import type { CardProps } from './types'

export default function BookCard({ item, actions }: CardProps) {
  const bookId = typeof item.bookId === 'number' && Number.isInteger(item.bookId) ? item.bookId : null

  const buttons = bookId !== null && (
    <>
      <CardButton onClick={() => actions.view(`books/${bookId}`)}>View</CardButton>
      <CardButton onClick={() => actions.edit(`books/${bookId}`, pickFields(item, EDITABLE_FIELDS.book))}>Edit</CardButton>
      <CardButton danger onClick={() => actions.remove(`books/${bookId}`, `the book "${toText(item.bookname) || bookId}"`)}>
        Delete
      </CardButton>
    </>
  )

  return (
    <CardShell
      kind="Book"
      title={item.bookname}
      subtitle={item.author !== undefined ? `by ${toText(item.author)}` : undefined}
      buttons={buttons}
    >
      <Facts items={[['Book ID', bookId]]} />
    </CardShell>
  )
}
