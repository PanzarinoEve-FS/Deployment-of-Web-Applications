'use client'

// Each page gets a fresh ErrorBoundary, so an error on one page doesn't follow you to the next.
// The page also starts over when someone logs in or out, so it never shows the last person's searches.
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import ErrorBoundary from './ErrorBoundary'

export default function PageBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { user } = useAuth()

  return <ErrorBoundary key={`${pathname}-${user?.id ?? 'guest'}`}>{children}</ErrorBoundary>
}
