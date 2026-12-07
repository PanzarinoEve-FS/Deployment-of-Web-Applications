'use client'

// A link to another page, like react-router's Link: it can send a state to that page
// (hooks/useNavigate.ts), and it leaves the scroll position alone.
import NextLink from 'next/link'
import type { ComponentProps } from 'react'
import { sendState, type PageState } from '../hooks/useNavigate'

interface LinkProps extends ComponentProps<typeof NextLink> {
  href: string
  state?: PageState
}

export default function Link({ state, ...props }: LinkProps) {
  return <NextLink {...props} scroll={false} onNavigate={() => sendState(props.href, state)} />
}
