// The user calls the Profile page makes, like the class video's users service (4.4).
// They go to server/routes/users.ts. Changing or deleting an account needs the login
// token, so both send authHeader(). Each one returns the user from the answer.
import api from '../api/client'
import type { NewUser, OneResponse, User } from '../types/api'
import authHeader from './auth-header'

// The users routes, after the API's address (api/client.ts).
const API_URL = '/users'

// PUT /users/:id: change your own account. Only the fields sent change.
const updateUser = (id: number, changes: Partial<NewUser>): Promise<User> => {
  return api.put<OneResponse<User>>(`${API_URL}/${id}`, changes, { headers: authHeader() }).then((response) => response.data.data)
}

// DELETE /users/:id: delete your own account.
const deleteUser = (id: number): Promise<User> => {
  return api.delete<OneResponse<User>>(`${API_URL}/${id}`, { headers: authHeader() }).then((response) => response.data.data)
}

const UsersService = { updateUser, deleteUser }

export default UsersService
