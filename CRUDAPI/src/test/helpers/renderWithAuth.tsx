// Renders some pages inside a pretend login (no AuthProvider and no server),
// for the page tests. Returns the login value, so a test can check its functions.
import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { AuthContext, type AuthValue } from '../../context/authContext'
import { ada } from './ada'
import { CurrentPage, type Pages } from './renderPages'

export function renderWithAuth(pages: Pages, { path = '/', auth = {} }: { path?: string; auth?: Partial<AuthValue> } = {}) {
  const value: AuthValue = {
    status: 'authenticated',
    user: ada,
    token: 'token',
    notice: null,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    signOut: vi.fn(),
    updateProfile: vi.fn(),
    deleteAccount: vi.fn(),
    accountDeleted: vi.fn(),
    syncUser: vi.fn(),
    clearNotice: vi.fn(),
    ...auth,
  }
  window.history.replaceState(null, '', path)
  const result = render(
    <AuthContext.Provider value={value}>
      <CurrentPage pages={pages} />
    </AuthContext.Provider>,
  )
  return { auth: value, ...result }
}
