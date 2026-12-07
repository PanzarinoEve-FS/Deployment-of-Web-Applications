'use client'

// Going to another page, like react-router's navigate():
//   navigate('/profile', { replace: true, state: { welcome: true } })
// state is a note for the next page, which reads it with usePageState(). It's saved in the
// browser's history, not in the address, so it's still there after a reload.
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

export interface PageState {
  // Login: the page to go back to afterwards.
  from?: string
  // Profile: say welcome, because the account is new.
  welcome?: boolean
  // Search Colors: the search to start with.
  query?: string
}

interface NavigateOptions {
  // Take this page's place in the history, so Back skips it.
  replace?: boolean
  state?: PageState
}

// The state for the page that's about to open.
let nextPage: { path: string; state: PageState } | null = null

export function sendState(to: string, state: PageState = {}) {
  nextPage = { path: to.split('?')[0], state }
}

export function useNavigate() {
  const router = useRouter()

  return useCallback((to: string, { replace = false, state }: NavigateOptions = {}) => {
    sendState(to, state)
    // scroll: false leaves the scroll position alone, like react-router does.
    if (replace) router.replace(to, { scroll: false })
    else router.push(to, { scroll: false })
  }, [router])
}

// Saves this page's state in its history entry, next to what Next.js keeps there.
function saveState(state: PageState) {
  window.history.replaceState({ ...window.history.state, pageState: state }, '')
}

// The state the last page sent to this one.
export function usePageState(): PageState {
  const pathname = usePathname()

  const [state] = useState<PageState>(() => {
    if (nextPage?.path === pathname) return nextPage.state
    // After a reload, or the Back and Forward buttons, it's in the history.
    return (window.location.pathname === pathname && window.history.state?.pageState) || {}
  })

  useEffect(() => {
    nextPage = null
    saveState(state)
  }, [state])

  return state
}

// For a note that's only used once, so it doesn't come back after a reload.
export const clearPageState = () => saveState({})
