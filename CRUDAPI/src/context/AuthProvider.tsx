'use client'

// AuthProvider keeps track of who's logged in, for every page. It's the currentUser
// hook from the class video's App.js (4.4), shared with every page through useAuth().
// - Signing up and logging in go through AuthService (services/auth.service.ts), which
//   saves the token, so a page reload doesn't log you out. The session is kept on the
//   server (server/services/sessionService.ts), so the browser doesn't save the user.
// - When the app opens, the current user is the saved login (AuthService.getCurrentUser()).
//   Before a page shows, GET /auth/me checks its token still works and says who it's for.
// - When the token runs out, you're logged out right then, not on your next click.
// - When the API turns the token down on any page (a 401, like after the server forgot its
//   logins), you're logged out too, and Login says the login expired.
// - The Log out button also tells the API (POST /auth/logout), so the token stops working.
// Auth Reducer manages state
import { startTransition, use, useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { browser } from 'react-dom'
import { isCancelled, isUnauthorized } from '../api/errors'
import { clearSession, getSession, isUser, restoreSession, saveSession, setTokenRefusedHandler, tokenExpiresAt } from '../api/session'
import { authReducer, initialAuthState } from '../reducers/authReducer'
import AuthService from '../services/auth.service'
import UsersService from '../services/users.service'
import type { AuthResponse, NewUser } from '../types/api'
import { removeItem } from '../utils/storage'
import { userKeys } from '../utils/storageKeys'
import { AuthContext, type AuthValue } from './authContext'

const EXPIRED = 'Your login has expired. Log in again.'
// setTimeout can't wait longer than about 24 days.
const LONGEST_TIMER = 2 ** 31 - 1

export function AuthProvider({ children }: { children: ReactNode }) {
  // The saved login is in localStorage, and only the browser has that. When Next.js
  // builds the page on the server this waits, and the browser renders the app.
  use(browser('The login is saved in localStorage.'))

  // Who's logged in when the app opens. The class video's App.js does it like this:
  //   useEffect(() => { const user = AuthService.getCurrentUser(); if (user) setCurrentUser(user) }, [])
  // Here it runs before the first render instead of after it, so a page never shows
  // "logged out" for a moment, or sends you to Login, before the saved login is read.
  const [state, dispatch] = useReducer(authReducer, null, () => {
    // Read the token saved in localStorage. A token that already ran out isn't kept.
    const { expired } = restoreSession()
    const currentUser = AuthService.getCurrentUser()
    return initialAuthState(currentUser, expired ? EXPIRED : null)
  })
  const { status, token, user } = state

  // Forget the login in this browser. This is all that's needed when the token
  // already stopped working (it ran out, or the account is gone).
  const logout = useCallback((notice?: string | null) => {
    clearSession()
    dispatch({ type: 'LOGGED_OUT', notice })
  }, [])

  // The Log out button. AuthService.logout() forgets the saved login and has the API
  // delete its session (POST /auth/logout), so no one can use the token again. This
  // doesn't wait for the API, so logging out still works when the server can't be reached.
  const signOut = useCallback(() => {
    AuthService.logout().catch(() => {})
    logout()
  }, [logout])

  // After an account is deleted (here or from the search bar), remove everything
  // saved for it in this browser, like its search history, then log out.
  const accountDeleted = useCallback((userId: number) => {
    userKeys(userId).forEach(removeItem)
    logout('Your account was deleted.')
  }, [logout])

  // After a page load, check the saved token still works, and get who it's for.
  useEffect(() => {
    if (status !== 'checking' || !token) return undefined
    const controller = new AbortController()
    AuthService.getMe(controller.signal)
      .then((freshUser) => {
        saveSession({ token, user: freshUser })
        dispatch({ type: 'CHECKED', user: freshUser })
      })
      .catch((error: unknown) => {
        if (isCancelled(error)) return
        if (isUnauthorized(error)) {
          logout(EXPIRED)
          return
        }
        // The server can't be reached, so there's no one to say who the token is for.
        // You're a guest for now, and the navbar shows the server is down. The token
        // stays saved, so the next page load tries it again.
        clearSession({ keepSaved: true })
        dispatch({ type: 'LOGGED_OUT' })
      })
    // Cancel the check if the app closes first.
    return () => controller.abort()
  }, [status, token, logout])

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

  // The same for the pages' requests (api/explorer.ts), like a search on Pallettes after
  // the server forgot its logins. RequireAuth then sends the page to Login.
  useEffect(() => {
    setTokenRefusedHandler(() => logout(EXPIRED))
    return () => setTokenRefusedHandler(null)
  }, [logout])

  // After signing up or logging in, AuthService has saved the login, so show
  // the new login. showNext opens the next page: the login and the page change render
  // together, so the old page never shows the new login.
  const showLogin = useCallback(({ token: newToken, data: loggedIn }: AuthResponse, showNext?: () => void) => {
    // AuthService only saves a login that came with a token (like the video's
    // if (response.data.token)), so an answer without one doesn't log anyone in.
    if (!newToken) throw new Error("The server didn't send a login token. Try again.")
    startTransition(() => {
      dispatch({ type: 'LOGGED_IN', token: newToken, user: loggedIn })
      showNext?.()
    })
    return loggedIn
  }, [])

  // Log in with AuthService.login (POST /auth/signin).
  const login = useCallback(
    async (username: string, password: string, showNext?: () => void) => showLogin(await AuthService.login(username, password), showNext),
    [showLogin],
  )

  // Sign up with AuthService.signup (POST /auth/signup). Its answer has a token, so
  // the new account is logged in right away, with no second request.
  const register = useCallback(
    async (fields: NewUser, showNext?: () => void) => showLogin(await AuthService.signup(fields), showNext),
    [showLogin],
  )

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
      const changed = await UsersService.updateUser(user.id, changes)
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
      await UsersService.deleteUser(user.id)
      accountDeleted(user.id)
    } catch (error) {
      logoutIfUnauthorized(error)
      throw error
    }
  }, [user, accountDeleted, logoutIfUnauthorized])

  const clearNotice = useCallback(() => dispatch({ type: 'CLEAR_NOTICE' }), [])

  // useMemo keeps the same object between renders, so pages only re-render when the login changes.
  const value = useMemo<AuthValue>(
    () => ({ ...state, login, register, logout, signOut, updateProfile, deleteAccount, accountDeleted, syncUser, clearNotice }),
    [state, login, register, logout, signOut, updateProfile, deleteAccount, accountDeleted, syncUser, clearNotice],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
