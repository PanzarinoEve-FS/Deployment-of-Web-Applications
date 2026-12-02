// Login calls (server/routes/auth.ts).
import type { LoginResponse, OneResponse, User } from '../types/api'
import api from './client'

// POST /auth/login -> { token, data: user }
export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/auth/login', { username, password })
  return response.data
}

// GET /auth/me -> the logged in user
export async function getMe(signal?: AbortSignal): Promise<User> {
  const response = await api.get<OneResponse<User>>('/auth/me', { signal })
  return response.data.data
}
