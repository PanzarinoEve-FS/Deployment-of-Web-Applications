// One axios instance for every call to the server, so the address and the login
// token are set in one place. The other files in api/ use it.
import axios from 'axios'
import { API_URL } from '../config'
import { getToken } from './session'

const api = axios.create({
  baseURL: API_URL,
  // Give up when the server takes longer than 15 seconds.
  timeout: 15000,
})

// Every request sends the login token when someone is logged in, the same as
// adding "Authorization: Bearer <token>" to a request in Postman.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
