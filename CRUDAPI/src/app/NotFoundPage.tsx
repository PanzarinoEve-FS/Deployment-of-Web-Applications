'use client'

// Any page that doesn't exist.
import { usePathname } from 'next/navigation'
import Link from '../components/Link'

export default function NotFoundPage() {
  const pathname = usePathname()

  return (
    <div className="page page-narrow">
      <h1>Page not found</h1>
      <p>
        There&apos;s no page at <code>{pathname}</code>.
      </p>
      <Link className="button button-primary" href="/search">
        Go to Search
      </Link>
    </div>
  )
}
