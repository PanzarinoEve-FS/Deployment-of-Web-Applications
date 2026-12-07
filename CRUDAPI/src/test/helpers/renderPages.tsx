// Shows one of these pages: the one at the path the browser is on.
// With no page at that path, it's the Page not found page.
import { usePathname } from 'next/navigation'
import type { ComponentType } from 'react'
import NotFound from '../../app/not-found'

export type Pages = Record<string, ComponentType>

export function CurrentPage({ pages }: { pages: Pages }) {
  const Page = pages[usePathname()] ?? NotFound
  return <Page />
}
