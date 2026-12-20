// The login services from the class video (4.4), in src/services, with the server mocked:
// what each one sends, and what it saves in localStorage.
import type { AxiosResponse } from 'axios'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import api from '../api/client'
import { sendRequest } from '../api/explorer'
import { clearSession, saveSession, setTokenRefusedHandler } from '../api/session'
import authHeader from '../services/auth-header'
import AuthService from '../services/auth.service'
import UsersService from '../services/users.service'
import { SESSION_KEY } from '../utils/storageKeys'
import { ada } from './helpers/ada'

vi.mock('../api/client', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), request: vi.fn() } }))

const client = vi.mocked(api)
const token = 'header.payload.signature'
const bearer = { Authorization: `Bearer ${token}` }
const answer = { message: 'Logged in', token, user_id: 3, expiresIn: '2h', data: ada }

// What axios hands back. The services only read data.
function reply<T>(data: T) {
  return { data } as AxiosResponse<T>
}

// What's saved in localStorage, or null. It's only ever the token.
const saved = () => JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')

beforeEach(() => {
  vi.clearAllMocks()
  clearSession()
})

describe('AuthService', () => {
  test('signup sends the five fields to POST /auth/signup, and saves the login from the answer', async () => {
    const fields = { fname: 'Ada', lname: 'Lovelace', email: 'ada@example.com', username: 'ada', password: 'password123' }
    client.post.mockResolvedValue(reply({ ...answer, message: 'Signed up and logged in' }))

    const result = await AuthService.signup(fields)

    expect(client.post).toHaveBeenCalledWith('/auth/signup', fields)
    expect(result).toMatchObject({ token, user_id: 3, data: ada })
    expect(AuthService.getCurrentUser()).toEqual({ token, user: ada })
    expect(saved()).toEqual({ token })
  })

  test('login sends the username (or email) and password to POST /auth/signin, and saves the login', async () => {
    client.post.mockResolvedValue(reply(answer))

    expect(await AuthService.login('ada@example.com', 'password123')).toEqual(answer)

    expect(client.post).toHaveBeenCalledWith('/auth/signin', { username: 'ada@example.com', password: 'password123' })
    expect(AuthService.getCurrentUser()).toEqual({ token, user: ada })
    expect(saved()).toEqual({ token })
  })

  test("an answer without a token saves nothing, like the video's if (response.data.token)", async () => {
    client.post.mockResolvedValue(reply({ message: 'Logged in', data: ada }))

    await AuthService.login('ada', 'password123')

    expect(AuthService.getCurrentUser()).toBeNull()
    expect(saved()).toBeNull()
  })

  test('a wrong password saves nothing, and the error goes on to the page', async () => {
    const wrong = { isAxiosError: true, response: { status: 401, data: { message: 'Wrong username or password' } } }
    client.post.mockRejectedValue(wrong)

    await expect(AuthService.login('ada', 'nope-nope')).rejects.toBe(wrong)
    expect(AuthService.getCurrentUser()).toBeNull()
    expect(saved()).toBeNull()
  })

  test('logout forgets the login right away, and sends its token to POST /auth/logout', async () => {
    saveSession({ token, user: ada })
    client.post.mockResolvedValue(reply({ message: "Logged out. This token doesn't work anymore" }))

    const done = AuthService.logout()

    // Forgotten before the server answers.
    expect(AuthService.getCurrentUser()).toBeNull()
    expect(saved()).toBeNull()
    expect(client.post).toHaveBeenCalledWith('/auth/logout', null, { headers: bearer })
    await expect(done).resolves.toBeUndefined()
  })

  test('logout with no one logged in sends nothing', async () => {
    await expect(AuthService.logout()).resolves.toBeUndefined()
    expect(client.post).not.toHaveBeenCalled()
  })

  test("logout still forgets the login when the server can't be reached", async () => {
    saveSession({ token, user: ada })
    client.post.mockRejectedValue(new Error('Network Error'))

    await expect(AuthService.logout()).rejects.toThrow('Network Error')
    expect(AuthService.getCurrentUser()).toBeNull()
    expect(saved()).toBeNull()
  })

  test('getMe sends the token to GET /auth/me, and returns the user', async () => {
    saveSession({ token, user: ada })
    client.get.mockResolvedValue(reply({ message: 'Get my profile', data: ada }))
    const controller = new AbortController()

    expect(await AuthService.getMe(controller.signal)).toEqual(ada)
    expect(client.get).toHaveBeenCalledWith('/auth/me', { headers: bearer, signal: controller.signal })
  })
})

describe('authHeader', () => {
  test('is "Bearer <token>" while someone is logged in, and empty when no one is', () => {
    expect(authHeader()).toEqual({})

    saveSession({ token, user: ada })
    expect(authHeader()).toEqual(bearer)

    clearSession()
    expect(authHeader()).toEqual({})
  })
})

describe('UsersService', () => {
  test('updateUser and deleteUser send the token to /users/:id, and return the user', async () => {
    saveSession({ token, user: ada })
    client.put.mockResolvedValue(reply({ message: 'User updated', data: { ...ada, lname: 'King' } }))
    client.delete.mockResolvedValue(reply({ message: 'User deleted', data: ada }))

    expect(await UsersService.updateUser(3, { lname: 'King' })).toEqual({ ...ada, lname: 'King' })
    expect(client.put).toHaveBeenCalledWith('/users/3', { lname: 'King' }, { headers: bearer })

    expect(await UsersService.deleteUser(3)).toEqual(ada)
    expect(client.delete).toHaveBeenCalledWith('/users/3', { headers: bearer })
  })
})

describe("the Search page's requests (sendRequest)", () => {
  const ok = { status: 200, statusText: 'OK', data: { message: 'ok' }, headers: {} } as AxiosResponse

  test("send the token while someone is logged in, like Postman's Authorization tab", async () => {
    saveSession({ token, user: ada })
    client.request.mockResolvedValue(ok)

    await sendRequest({ method: 'POST', path: 'pallettes', body: '{}' })

    expect(client.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', url: '/pallettes', headers: { ...bearer, 'Content-Type': 'application/json' } }),
    )
  })

  test('send no token when no one is logged in', async () => {
    client.request.mockResolvedValue(ok)

    await sendRequest({ method: 'GET', path: 'users' })

    expect(client.request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', url: '/users', headers: {} }))
  })

  describe('a 401', () => {
    const refused = {
      status: 401,
      statusText: 'Unauthorized',
      data: { message: 'Your login has expired or is not valid. Log in again' },
      headers: {},
    } as AxiosResponse
    // What AuthProvider does then: log out.
    const handler = vi.fn()

    beforeEach(() => setTokenRefusedHandler(handler))
    afterEach(() => setTokenRefusedHandler(null))

    test('for the token in use ends the login, and the answer still comes back', async () => {
      saveSession({ token, user: ada })
      client.request.mockResolvedValue(refused)

      const response = await sendRequest({ method: 'GET', path: 'pallettes?page=1' })

      expect(handler).toHaveBeenCalledTimes(1)
      expect(response.status).toBe(401)
    })

    test("from logging in is a wrong password, so the login in use doesn't end", async () => {
      saveSession({ token, user: ada })
      client.request.mockResolvedValue(refused)

      await sendRequest({ method: 'POST', path: 'auth/login', body: '{"username":"ada","password":"nope-nope"}' })
      await sendRequest({ method: 'POST', path: '/Auth/Signin/', body: '{}' })

      expect(handler).not.toHaveBeenCalled()
    })

    test('for an older login, or for a guest, changes nothing', async () => {
      saveSession({ token, user: ada })
      client.request.mockImplementationOnce(async () => {
        // Someone logged in again while the request was on its way.
        saveSession({ token: 'newer.login.token', user: ada })
        return refused
      })
      await sendRequest({ method: 'GET', path: 'colors' })

      clearSession()
      client.request.mockResolvedValue(refused)
      await sendRequest({ method: 'GET', path: 'colors' })

      expect(handler).not.toHaveBeenCalled()
    })

    test('other statuses change nothing', async () => {
      saveSession({ token, user: ada })
      client.request.mockResolvedValue({ ...refused, status: 403, statusText: 'Forbidden' })

      await sendRequest({ method: 'PUT', path: 'users/7', body: '{}' })

      expect(handler).not.toHaveBeenCalled()
    })
  })
})
