'use client'

// Route guards for the pages in src/app: each page.tsx wraps its page in one.
// While a saved login is being checked after a page load, they all show a spinner,
// so the wrong page never flashes up first.
import { usePathname } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import { useNavigate, usePageState } from '../hooks/useNavigate'
import LoadingScreen from './LoadingScreen'

// Like react-router's <Navigate replace>: goes to another page right away.
// from is the page Login should come back to.
function Navigate({ to, from }: { to: string; from?: string }) {
  const navigate = useNavigate()

  useEffect(() => {
    navigate(to, { replace: true, state: { from } })
  }, [navigate, to, from])

  return null
}

// Search, Pallettes and Colors are open to guests too. They just wait for a saved login
// to be checked first, so the page starts with the right person.
export function CheckLogin({ children }: { children: ReactNode }) {
  const { status } = useAuth()

  if (status === 'checking') return <LoadingScreen message="Checking your login…" />
  return <>{children}</>
}

// Profile needs a login. Guests go to /login, and come back here after logging in.
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const pathname = usePathname()

  if (status === 'checking') return <LoadingScreen message="Checking your login…" />
  if (status !== 'authenticated') return <Navigate to="/login" from={`${pathname}${window.location.search}`} />
  return <>{children}</>
}

// Login and Register are only for guests. Someone who's logged in goes on to the
// page they wanted, or the search page.
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const { from } = usePageState()

  if (status === 'checking') return <LoadingScreen message="Checking your login…" />
  if (status === 'authenticated') return <Navigate to={from ?? '/search'} />
  return <>{children}</>
}
