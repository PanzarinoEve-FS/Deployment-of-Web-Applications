'use client'

// Everything around the pages (src/app/layout.tsx renders it):
// AuthProvider shares who's logged in with every page, then the navbar and the page.
// The login is saved in the browser, so the page is empty until the browser renders the app.
// This and layout.tsx are like the class video's App.js and index.js (4.4). Next.js has
// its own router, so there's no <BrowserRouter>, and the div around everything, with
// <main> around the pages, is the video's divs and sections around the routes.
import { Suspense, type ReactNode } from 'react'
import { AuthProvider } from '../context/AuthProvider'
import NavBar from './NavBar'
import PageBoundary from './PageBoundary'

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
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
