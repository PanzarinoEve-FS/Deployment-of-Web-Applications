'use client'

// The bar across the top: the app name, the pages, who's logged in,
// and a dot that shows if the server is up.
import { apiLabel } from '../config'
import { useAuth } from '../context/useAuth'
import { useServerStatus, type ServerStatus } from '../hooks/useServerStatus'
import type { AuthStatus } from '../reducers/authReducer'
import type { User } from '../types/api'
import Link from './Link'
import Logo from './Logo'
import NavLink from './NavLink'

const SERVER_TEXT: Record<ServerStatus, string> = {
  checking: 'Checking the server…',
  online: 'Server is up',
  offline: 'Server is down. Start it with npm run dev in CRUDAPI',
}

// Logged in or logged out, like the class video's
//   {currentUser === false ? <h2>Logged Out</h2> : <h2>Logged In</h2>}
// While a saved login is being checked, it doesn't say anything yet.
function loginStatus(status: AuthStatus, currentUser: User | null): string {
  if (status === 'authenticated' && currentUser) return `Logged in as @${currentUser.username}`
  if (status === 'guest') return 'Logged out'
  return ''
}

export default function NavBar() {
  // currentUser is who's logged in, like in the class video's App.js.
  const { status, user: currentUser, signOut } = useAuth()
  const server = useServerStatus()

  return (
    <header className="navbar">
      <Link href="/" className="brand">
        <Logo />
        Color Pallettes
      </Link>

      <nav className="nav-links" aria-label="Main">
        <NavLink href="/search">Search</NavLink>
        <NavLink href="/pallettes">Pallettes</NavLink>
        <NavLink href="/colors">Colors</NavLink>
        {status === 'authenticated' && <NavLink href="/profile">Profile</NavLink>}
        {status === 'guest' && (
          <>
            <NavLink href="/login">Login</NavLink>
            <NavLink href="/register">Register</NavLink>
          </>
        )}
      </nav>

      <div className="nav-end">
        <span className={`server-status server-${server}`} title={SERVER_TEXT[server]}>
          <span className="server-dot" aria-hidden="true" />
          {/* Just the host, like localhost:3000. */}
          <span className="server-host">{apiLabel().replace(/^https?:\/\/|\/.*$/g, '')}</span>
          <span className="visually-hidden">{SERVER_TEXT[server]}</span>
        </span>
        {status === 'authenticated' && currentUser && (
          <>
            <span className="nav-user">@{currentUser.username}</span>
            <button type="button" className="button button-small" onClick={() => signOut()}>
              Log out
            </button>
          </>
        )}
        {/* The links and the Log out button already show this on the screen, so it's
            only for screen readers, which read it out when it changes. */}
        <span className="visually-hidden" role="status">
          {loginStatus(status, currentUser)}
        </span>
      </div>
    </header>
  )
}
