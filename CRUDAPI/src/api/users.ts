// User calls (server/routes/users.ts). Each one returns the user from the response.
import type { NewUser, OneResponse, User } from '../types/api'
import api from './client'

// POST /users: sign up
export async function createUser(fields: NewUser): Promise<User> {
  const response = await api.post<OneResponse<User>>('/users', fields)
  return response.data.data
}

// PUT /users/:id: change your own account (needs the login token)
export async function updateUser(id: number, changes: Partial<NewUser>): Promise<User> {
  const response = await api.put<OneResponse<User>>(`/users/${id}`, changes)
  return response.data.data
}

// DELETE /users/:id: delete your own account (needs the login token)
export async function deleteUser(id: number): Promise<User> {
  const response = await api.delete<OneResponse<User>>(`/users/${id}`)
  return response.data.data
}
