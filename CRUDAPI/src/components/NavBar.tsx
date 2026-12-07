'use client'

// The bar across the top: the app name, the pages, who's logged in,
// and a dot that shows if the server is up.
import { apiLabel } from '../config'
import { useAuth } from '../context/useAuth'
import { useServerStatus, type ServerStatus } from '../hooks/useServerStatus'
import Link from './Link'
import Logo from './Logo'
import NavLink from './NavLink'

const SERVER_TEXT: Record<ServerStatus, string> = {
  checking: 'Checking the server…',
  online: 'Server is up',
  offline: 'Server is down. Start it with npm run dev in CRUDAPI',
}

export default function NavBar() {
  const { status, user, logout } = useAuth()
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
        {status === 'authenticated' && user && (
          <>
            <span className="nav-user">@{user.username}</span>
            <button type="button" className="button button-small" onClick={() => logout()}>
              Log out
            </button>
          </>
        )}
      </div>
    </header>
  )
}
