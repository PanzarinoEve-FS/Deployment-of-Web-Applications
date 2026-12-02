// The login state for the whole app (context/AuthProvider.tsx uses it).
// status is one of:
//   'checking'       after a page load, while the saved login is checked with GET /auth/me
//   'authenticated'  someone is logged in
//   'guest'          no one is logged in
// notice is a message for the login page, like "Your login has expired".
import type { Session, User } from '../types/api'

export type AuthStatus = 'checking' | 'authenticated' | 'guest'

export interface AuthState {
  status: AuthStatus
  user: User | null
  token: string | null
  notice: string | null
}

export type AuthAction =
  | { type: 'LOGGED_IN'; token: string; user: User }
  | { type: 'CHECKED'; user: User }
  | { type: 'USER_UPDATED'; user: User }
  | { type: 'LOGGED_OUT'; notice?: string | null }
  | { type: 'CLEAR_NOTICE' }

// notice is for a guest, like when the saved login had already run out.
export function initialAuthState(session: Session | null, notice: string | null = null): AuthState {
  if (session) return { status: 'checking', user: session.user, token: session.token, notice: null }
  return { status: 'guest', user: null, token: null, notice }
}

export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGGED_IN':
      return { status: 'authenticated', user: action.user, token: action.token, notice: null }
    // The saved login still works. The user comes fresh from the server.
    case 'CHECKED':
      return { ...state, status: 'authenticated', user: action.user }
    case 'USER_UPDATED':
      return { ...state, user: action.user }
    case 'LOGGED_OUT':
      return { status: 'guest', user: null, token: null, notice: action.notice ?? null }
    case 'CLEAR_NOTICE':
      return { ...state, notice: null }
    default:
      throw new Error(`Unknown auth action: ${(action as { type: string }).type}`)
  }
}
