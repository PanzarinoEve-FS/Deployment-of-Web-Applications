// A small stand-in for the Next.js router (next/navigation and next/link) in the page
// tests. The address is in jsdom's history, and changing it shows that page.
import { startTransition, useLayoutEffect, useState, type ComponentProps } from 'react'
import type NextLink from 'next/link'

// What to update when the address changes.
const listeners = new Set<() => void>()

// Like Next.js, the new page shows in a transition.
const showPage = () => startTransition(() => listeners.forEach((listener) => listener()))

const router = {
  push(path: string) {
    window.history.pushState(null, '', path)
    showPage()
  },
  replace(path: string) {
    window.history.replaceState(null, '', path)
    showPage()
  },
}

export const useRouter = () => router

export function usePathname() {
  const [pathname, setPathname] = useState(window.location.pathname)

  // A layout effect runs before the pages' own effects, which can already change the address.
  useLayoutEffect(() => {
    const update = () => setPathname(window.location.pathname)
    listeners.add(update)
    return () => {
      listeners.delete(update)
    }
  }, [])

  return pathname
}

type LinkProps = ComponentProps<typeof NextLink> & { href: string }

// scroll is only for Next.js, so it's left out of the <a>.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function Link({ href, onNavigate, scroll, ...props }: LinkProps) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault()
        onNavigate?.(event)
        router.push(href)
      }}
    />
  )
}
