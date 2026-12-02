'use client'

// Everything around the pages (src/app/layout.tsx renders it):
// AuthProvider shares who's logged in with every page, then the navbar and the page.
// The login is saved in the browser, so until the browser has the page the
// LoadingScreen shows instead.
import { Suspense, type ReactNode } from 'react'
import { AuthProvider } from '../context/AuthProvider'
import LoadingScreen from './LoadingScreen'
import NavBar from './NavBar'
import PageBoundary from './PageBoundary'

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AuthProvider>
        <div className="app">
          <NavBar />
          <main className="main">
            <PageBoundary>{children}</PageBoundary>
          </main>
        </div>
      </AuthProvider>
    </Suspense>
  )
}
