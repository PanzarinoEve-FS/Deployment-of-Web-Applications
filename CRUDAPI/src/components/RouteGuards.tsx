'use client'

// Route guards for the pages in src/app: each page.tsx wraps its page in one.
// While a saved login is being checked after a page load, they all show a spinner,
// so the wrong page never flashes up first.
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import LoadingScreen from './LoadingScreen'

// The page to go back to after logging in, from ?from= in the address, like "/profile".
// Only a page on this site counts, so a link can't send you to another site.
export function returnPath(from: string | null): string | null {
  return from && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/\\') ? from : null
}

// Like react-router's <Navigate replace>: go to another page, with a spinner until it's there.
function Redirect({ to }: { to: string }) {
  const router = useRouter()

  useEffect(() => {
    router.replace(to)
  }, [router, to])

  return <LoadingScreen />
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
  const search = useSearchParams().toString()

  if (status === 'checking') return <LoadingScreen message="Checking your login…" />
  if (status !== 'authenticated') {
    const from = `${pathname}${search ? `?${search}` : ''}`
    return <Redirect to={`/login?from=${encodeURIComponent(from)}`} />
  }
  return <>{children}</>
}

// Login and Register are only for guests. Someone who's logged in goes on to the
// page they wanted, or the search page. (Logging in on one of them goes to the
// next page together with the login, so this never redirects at the same time.)
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const from = returnPath(useSearchParams().get('from'))

  if (status === 'checking') return <LoadingScreen message="Checking your login…" />
  if (status === 'authenticated') return <Redirect to={from ?? '/search'} />
  return <>{children}</>
}
