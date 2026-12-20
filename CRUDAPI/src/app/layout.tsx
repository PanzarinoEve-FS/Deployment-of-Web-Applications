// The page around every page: the <html>, the browser tab's title and logo, and
// the styles. Providers (components/Providers.tsx) adds the login, the navbar and the page.
// The pages:
//   /login      Login             (guests only)
//   /register   Register          (guests only)
//   /search     Search            (needs a login)
//   /pallettes  Search Pallettes  (needs a login)
//   /colors     Search Colors     (needs a login)
//   /profile    Profile           (needs a login)
// "/" goes to Search.
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Providers from '../components/Providers'
import './globals.css'

export const metadata: Metadata = {
  title: 'Color Pallettes',
  description: 'Log in, then query the colors and pallettes API like in Postman.',
  // The logo in the browser tab: the PNG is for browsers without SVG icons, and
  // ?v=2 makes browsers that saved the old icon load the new one.
  icons: {
    icon: [
      { url: '/favicon-32.png?v=2', type: 'image/png', sizes: '32x32' },
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png?v=2',
  },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
