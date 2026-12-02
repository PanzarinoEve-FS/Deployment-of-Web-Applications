'use client'

import { createContext } from 'react'
import type { AuthState } from '../reducers/authReducer'
import type { NewUser, User } from '../types/api'

// The login state, and what can change it.
export interface AuthValue extends AuthState {
  login: (username: string, password: string, goTo?: string) => Promise<User>
  register: (fields: NewUser, goTo?: string) => Promise<User>
  logout: (notice?: string | null) => void
  updateProfile: (changes: Partial<NewUser>) => Promise<User>
  deleteAccount: () => Promise<void>
  accountDeleted: (userId: number) => void
  syncUser: (changed: unknown) => void
  clearNotice: () => void
}

// Who's logged in, shared with every page. AuthProvider fills it in, and useAuth() reads it.
export const AuthContext = createContext<AuthValue | null>(null)
