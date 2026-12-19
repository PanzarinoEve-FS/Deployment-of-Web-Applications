// The login calls, like auth.service.js in the class video (4.4). They go to
// server/routes/auth.ts. Signing up or logging in saves the token in localStorage
// (api/session.ts), so a page reload doesn't log you out. The server keeps the session
// itself, as a file (server/services/sessionService.ts), so the user isn't saved here.
// AuthProvider (context/AuthProvider.tsx) uses these and shares the login with every page.
import type { AxiosResponse } from 'axios'
import api from '../api/client'
import { clearSession, getSession, saveSession } from '../api/session'
import type { AuthResponse, NewUser, OneResponse, Session, User } from '../types/api'
import authHeader from './auth-header'

// The auth routes. api (api/client.ts) puts the API's address in front, so this is
// /api/auth on the server, like "/api/v1/auth" in the video.
const API_URL = '/auth'

// When the answer has a token, save the login. In the video it's
// localStorage.setItem("user", JSON.stringify(response.data)). Here only the token
// goes in localStorage, and the user is only kept in memory.
const saveLogin = (response: AxiosResponse<AuthResponse>): AuthResponse => {
  if (response.data.token) {
    saveSession({ token: response.data.token, user: response.data.data })
  }
  return response.data
}

// POST /auth/signup: make an account. The answer has a token, so the new user is
// logged in right away. This API needs all five fields, not just the email and password.
const signup = (fields: NewUser): Promise<AuthResponse> => {
  return api.post<AuthResponse>(`${API_URL}/signup`, fields).then(saveLogin)
}

// POST /auth/signin: log in. The video logs in with an email. Here it can be a
// username or an email, sent as username, and the server checks both.
const login = (username: string, password: string): Promise<AuthResponse> => {
  return api.post<AuthResponse>(`${API_URL}/signin`, { username, password }).then(saveLogin)
}

// Log out: forget the saved login. In the video it's localStorage.removeItem("user").
// It also has the API delete the session on the server (POST /auth/logout, from 4.3),
// so the token can't be used again. The header is read first, while the login is still saved.
const logout = (): Promise<void> => {
  const headers = authHeader()
  clearSession()
  if (!headers.Authorization) return Promise.resolve()
  return api.post(`${API_URL}/logout`, null, { headers }).then(() => undefined)
}

// The login right now, { token, user }, or null when no one is logged in. In the video
// it's JSON.parse(localStorage.getItem("user")). When the app opens, AuthProvider loads
// the saved token first (restoreSession in api/session.ts), and user is null until
// GET /auth/me says who it's for.
const getCurrentUser = (): Session | null => {
  return getSession()
}

// GET /auth/me: the logged in user, fresh from the server. It needs the token.
const getMe = (signal?: AbortSignal): Promise<User> => {
  return api.get<OneResponse<User>>(`${API_URL}/me`, { headers: authHeader(), signal }).then((response) => response.data.data)
}

const AuthService = { signup, login, logout, getCurrentUser, getMe }

export default AuthService
