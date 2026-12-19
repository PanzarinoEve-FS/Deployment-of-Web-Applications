'use client'

import { useContext } from 'react'
import { AuthContext, type AuthValue } from './authContext'

// The login state ({ status, user, token, notice }) and what can change it
// (login, register, logout, signOut, updateProfile, deleteAccount, accountDeleted, syncUser, clearNotice).
export function useAuth(): AuthValue {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs to be used inside <AuthProvider>')
  return auth
}
