'use client'

import { createContext } from 'react'
import type { AuthState } from '../reducers/authReducer'
import type { NewUser, User } from '../types/api'

// The login state, and what can change it.
export interface AuthValue extends AuthState {
  // showNext opens the next page. It and the login show up together.
  login: (username: string, password: string, showNext?: () => void) => Promise<User>
  register: (fields: NewUser, showNext?: () => void) => Promise<User>
  // logout forgets the login in this browser. signOut is the Log out button: it
  // also has the API delete the login's session (POST /auth/logout).
  logout: (notice?: string | null) => void
  signOut: () => void
  updateProfile: (changes: Partial<NewUser>) => Promise<User>
  deleteAccount: () => Promise<void>
  accountDeleted: (userId: number) => void
  syncUser: (changed: unknown) => void
  clearNotice: () => void
}

// Who's logged in, shared with every page. AuthProvider fills it in, and useAuth() reads it.
export const AuthContext = createContext<AuthValue | null>(null)
