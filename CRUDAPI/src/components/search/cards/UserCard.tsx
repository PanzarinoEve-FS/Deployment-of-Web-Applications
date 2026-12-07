'use client'

// A user from /users or /auth: their initials, name, username and email.
// Your own card says "You", and only you can edit your account.
import { EDITABLE_FIELDS, pickFields } from '../../../utils/fields'
import { initials, toText } from '../../../utils/format'
import Link from '../../Link'
import CardButton from './CardButton'
import CardShell from './CardShell'
import Facts from './Facts'
import type { CardProps } from './types'

export default function UserCard({ item, actions, currentUserId }: CardProps) {
  const id = typeof item.id === 'number' && Number.isInteger(item.id) ? item.id : null
  const isMe = id !== null && id === currentUserId
  const fullName = [toText(item.fname), toText(item.lname)].filter(Boolean).join(' ')

  const buttons = id !== null && (
    <>
      <CardButton onClick={() => actions.view(`users/${id}`)}>View</CardButton>
      {isMe && <CardButton onClick={() => actions.edit(`users/${id}`, pickFields(item, EDITABLE_FIELDS.user))}>Edit</CardButton>}
      {isMe && (
        <Link className="card-button" href="/profile">
          Profile
        </Link>
      )}
    </>
  )

  return (
    <CardShell
      kind="User"
      title={fullName || item.username || 'User'}
      subtitle={item.username !== undefined ? `@${toText(item.username)}` : undefined}
      badge={isMe ? 'You' : undefined}
      buttons={buttons}
    >
      <div className="user-row">
        <span className="avatar" aria-hidden="true">
          {initials(item)}
        </span>
        <Facts
          items={[
            ['Email', item.email],
            ['ID', id],
          ]}
        />
      </div>
    </CardShell>
  )
}
