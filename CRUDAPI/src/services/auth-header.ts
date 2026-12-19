// The login token for a request that needs one, like auth-header.js in the class video (4.4).
// When someone is logged in it's { Authorization: 'Bearer <token>' }, and when no one is
// it's {}, so the request goes without a token. A request uses it as its headers:
//   api.put(url, body, { headers: authHeader() })
import { getSession } from '../api/session'

export type AuthHeader = { Authorization?: string }

export default function authHeader(): AuthHeader {
  // The saved login, { token, user }. In the video it's JSON.parse(localStorage.getItem('user')).
  const user = getSession()
  if (user && user.token) {
    // "Bearer " goes in front, the standard way. The API takes just the token too (4.2).
    return { Authorization: `Bearer ${user.token}` }
  }
  return {}
}
