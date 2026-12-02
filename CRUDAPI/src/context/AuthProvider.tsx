'use client'

// AuthProvider keeps track of who's logged in, for every page.
// - Logging in saves the token and user (api/session.ts), so a page reload doesn't log you out.
// - After a reload, the saved login is checked with GET /auth/me before a page shows.
// - When the token runs out, you're logged out right then, not on your next click.
// Auth Reducer manages state
import { useRouter } from 'next/navigation'
import { startTransition, use, useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { browser } from 'react-dom'
import { getMe, login as loginRequest } from '../api/auth'
import { isCancelled, isUnauthorized } from '../api/errors'
import { clearSession, getSession, isUser, restoreSession, saveSession, tokenExpiresAt } from '../api/session'
import { createUser, deleteUser, updateUser } from '../api/users'
import { authReducer, initialAuthState } from '../reducers/authReducer'
import type { NewUser } from '../types/api'
import { removeItem } from '../utils/storage'
import { userKeys } from '../utils/storageKeys'
import { AuthContext, type AuthValue } from './authContext'

const EXPIRED = 'Your login has expired. Log in again.'
// setTimeout can't wait longer than about 24 days.
const LONGEST_TIMER = 2 ** 31 - 1

export function AuthProvider({ children }: { children: ReactNode }) {
  // The saved login is in localStorage, and only the browser has that. When Next.js
  // builds the page on the server this waits (the LoadingScreen shows instead), and
  // the browser renders the app.
  use(browser('The login is saved in localStorage.'))
  const router = useRouter()

  // The saved session (if there is one) is read once, when the app opens.
  const [state, dispatch] = useReducer(authReducer, null, () => {
    const { session, expired } = restoreSession()
    return initialAuthState(session, expired ? EXPIRED : null)
  })
  const { status, token, user } = state

  const logout = useCallback((notice?: string | null) => {
    clearSession()
    dispatch({ type: 'LOGGED_OUT', notice })
  }, [])

  // After an account is deleted (here or from the search bar), remove everything
  // saved for it in this browser, like its search history, then log out.
  const accountDeleted = useCallback((userId: number) => {
    userKeys(userId).forEach(removeItem)
    logout('Your account was deleted.')
  }, [logout])

  // After a page load, check the saved login still works.
  useEffect(() => {
    if (status !== 'checking' || !token || !user) return undefined
    const controller = new AbortController()
    getMe(controller.signal)
      .then((freshUser) => {
        saveSession({ token, user: freshUser })
        dispatch({ type: 'CHECKED', user: freshUser })
      })
      .catch((error: unknown) => {
        if (isCancelled(error)) return
        if (isUnauthorized(error)) logout(EXPIRED)
        // The server is off, so the login can't be checked. Keep it, and the
        // navbar shows the server is down.
        else dispatch({ type: 'CHECKED', user })
      })
    // Cancel the check if the app closes first.
    return () => controller.abort()
  }, [status, token, user, logout])

  // Log out when the token runs out.
  useEffect(() => {
    const expiresAt = token ? tokenExpiresAt(token) : null
    if (expiresAt === null) return undefined
    const wait = expiresAt - Date.now()
    if (wait > LONGEST_TIMER) return undefined
    const timer = setTimeout(() => logout(EXPIRED), Math.max(wait, 0))
    return () => clearTimeout(timer)
  }, [token, logout])

  // A 401 means the token stopped working (it ran out, or the account is gone), so log out.
  const logoutIfUnauthorized = useCallback((error: unknown) => {
    if (isUnauthorized(error)) logout(EXPIRED)
  }, [logout])

  // POST /auth/login, then save the token and user. goTo is the page to show next:
  // the login and the page change render together, so the old page never shows the new login.
  const login = useCallback(async (username: string, password: string, goTo?: string) => {
    const { token: newToken, data: loggedIn } = await loginRequest(username, password)
    saveSession({ token: newToken, user: loggedIn })
    startTransition(() => {
      dispatch({ type: 'LOGGED_IN', token: newToken, user: loggedIn })
      if (goTo) router.replace(goTo)
    })
    return loggedIn
  }, [router])

  // Sign up with POST /users, then log in with the same username and password.
  const register = useCallback(async (fields: NewUser, goTo?: string) => {
    await createUser(fields)
    return login(fields.username, fields.password, goTo)
  }, [login])

  // Keep the saved session in step when the user changes, here or from the search page.
  const syncUser = useCallback((changed: unknown) => {
    if (!isUser(changed)) return
    const session = getSession()
    if (session) saveSession({ ...session, user: changed })
    dispatch({ type: 'USER_UPDATED', user: changed })
  }, [])

  // PUT /users/:id with only the fields that changed.
  const updateProfile = useCallback(async (changes: Partial<NewUser>) => {
    if (!user) throw new Error('Log in to change your profile.')
    try {
      const changed = await updateUser(user.id, changes)
      syncUser(changed)
      return changed
    } catch (error) {
      logoutIfUnauthorized(error)
      throw error
    }
  }, [user, syncUser, logoutIfUnauthorized])

  // DELETE /users/:id, then log out.
  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('Log in to delete your account.')
    try {
      await deleteUser(user.id)
      accountDeleted(user.id)
    } catch (error) {
      logoutIfUnauthorized(error)
      throw error
    }
  }, [user, accountDeleted, logoutIfUnauthorized])

  const clearNotice = useCallback(() => dispatch({ type: 'CLEAR_NOTICE' }), [])

  // useMemo keeps the same object between renders, so pages only re-render when the login changes.
  const value = useMemo<AuthValue>(
    () => ({ ...state, login, register, logout, updateProfile, deleteAccount, accountDeleted, syncUser, clearNotice }),
    [state, login, register, logout, updateProfile, deleteAccount, accountDeleted, syncUser, clearNotice],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
