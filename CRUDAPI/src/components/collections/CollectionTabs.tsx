'use client'

// The nav between the two collection pages, at the top of each one.
import NavLink from '../NavLink'

export default function CollectionTabs() {
  return (
    <nav className="tabs" aria-label="Collections">
      <NavLink href="/pallettes">Search Pallettes</NavLink>
      <NavLink href="/colors">Search Colors</NavLink>
    </nav>
  )
}
