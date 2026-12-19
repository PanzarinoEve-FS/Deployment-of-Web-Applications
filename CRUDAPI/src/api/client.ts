// One axios instance for every call to the server, so the address and the time limit
// are set in one place. The other files in api/ and services/ use it.
// A request that needs the login token adds it with authHeader() (services/auth-header.ts).
import axios from 'axios'
import { API_URL } from '../config'

const api = axios.create({
  baseURL: API_URL,
  // Give up when the server takes longer than 15 seconds.
  timeout: 15000,
})

export default api
