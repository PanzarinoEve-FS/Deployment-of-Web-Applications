// The whole app with the server calls mocked: the client routes, the login state,
// and the search page loading its first results.
import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import * as explorer from '../api/explorer'
import { clearSession, saveSession, tokenRefused } from '../api/session'
import authHeader from '../services/auth-header'
import AuthService from '../services/auth.service'
import UsersService from '../services/users.service'
import { collectionKey, searchKey } from '../utils/storageKeys'
import { ada } from './helpers/ada'
import { renderApp } from './helpers/renderApp'

vi.mock('../api/client', () => ({ default: { get: vi.fn(() => Promise.resolve({ data: { message: 'Service is up' } })) } }))
// The server calls are mocked. getCurrentUser stays real: it's the saved login.
vi.mock('../services/auth.service', async (importOriginal) => {
  const { default: real } = await importOriginal<typeof import('../services/auth.service')>()
  return { default: { ...real, signup: vi.fn(), login: vi.fn(), logout: vi.fn(), getMe: vi.fn() } }
})
vi.mock('../services/users.service', () => ({ default: { updateUser: vi.fn(), deleteUser: vi.fn() } }))
vi.mock('../api/explorer', () => ({ sendRequest: vi.fn() }))

const { getMe, login, logout, signup } = vi.mocked(AuthService)
const { sendRequest } = vi.mocked(explorer)
const { deleteUser } = vi.mocked(UsersService)

const tokenFor = (seconds: number) => `header.${btoa(JSON.stringify({ sub: '3', exp: Math.floor(Date.now() / 1000) + seconds })).replace(/=+$/, '')}.signature`
const loggedIn = () => ({ message: 'Logged in', token: tokenFor(3600), user_id: 3, expiresIn: '1h', data: ada })
// The hidden "Logged in" / "Logged out" status in the navbar.
const loginStatus = () => document.querySelector('.navbar [role="status"]')?.textContent

beforeEach(() => {
  vi.clearAllMocks()
  logout.mockResolvedValue(undefined)
  sendRequest.mockResolvedValue({
    status: 200,
    statusText: 'OK',
    timeMs: 5,
    sizeBytes: 120,
    data: {
      message: 'Get all pallettes',
      count: 1,
      total: 1,
      pagination: { page: 1, limit: 6, totalPages: 1, prev: null, next: null },
      data: [{ _id: 'a1', name: 'Ocean', hexcodes: ['#006994'], NumberofColors: 1 }],
    },
  })
})

describe('App', () => {
  test.each(['/search', '/pallettes', '/colors'])('a guest is sent to Login from %s, and nothing is requested', (path) => {
    renderApp(path)

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
    expect(sendRequest).not.toHaveBeenCalled()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect([...nav.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['Search', 'Pallettes', 'Colors', 'Login', 'Register'])
    expect(loginStatus()).toBe('Logged out')
  })

  test('a guest who logs in from Pallettes comes back to Pallettes, and it loads their pallettes', async () => {
    login.mockResolvedValue(loggedIn())
    renderApp('/pallettes')

    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'Search Pallettes' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Ocean' })).toBeTruthy()
    expect(sendRequest).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path: expect.stringMatching(/^pallettes/) }))
    expect(loginStatus()).toBe('Logged in as @ada')
  })

  test('a guest is sent to Login from Profile, and comes back to Profile after logging in', async () => {
    login.mockResolvedValue(loggedIn())
    renderApp('/profile')

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeTruthy()
    expect(login).toHaveBeenCalledWith('ada', 'password123')
    expect(loginStatus()).toBe('Logged in as @ada')
  })

  test("logging out on Search goes to Login, and your searches aren't left on screen", async () => {
    const token = tokenFor(3600)
    saveSession({ token, user: ada })
    getMe.mockResolvedValue(ada)
    // The header AuthService.logout() would send, read when it's called.
    let sentHeader: unknown = null
    logout.mockImplementation(async () => {
      sentHeader = authHeader()
    })
    localStorage.setItem(searchKey(3), '{"method":"GET","path":"colors?sort=name","history":[{"method":"GET","path":"colors?sort=name"}]}')
    renderApp('/search')

    expect(await screen.findByTitle('GET /colors?sort=name')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Login' })).toBeTruthy()
    expect(screen.queryByTitle('GET /colors?sort=name')).toBeNull()
    expect(localStorage.getItem(searchKey())).toBeNull()
    expect(localStorage.getItem(searchKey(3))).toContain('colors?sort=name')
    // The API was told too (AuthService.logout, POST /auth/logout), while the token was still saved.
    expect(logout).toHaveBeenCalledTimes(1)
    expect(sentHeader).toEqual({ Authorization: `Bearer ${token}` })
    expect(loginStatus()).toBe('Logged out')
  })

  test("Log out still logs you out when the server can't be reached", async () => {
    saveSession({ token: tokenFor(3600), user: ada })
    getMe.mockResolvedValue(ada)
    logout.mockRejectedValue(new Error('Network Error'))
    renderApp('/search')

    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('link', { name: 'Login' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull()
    expect(logout).toHaveBeenCalledTimes(1)
  })

  test('registering logs you in and lands on Profile with a welcome', async () => {
    signup.mockResolvedValue({ ...loggedIn(), message: 'Signed up and logged in' })
    renderApp('/register')

    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Ada' } })
    fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Lovelace' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Welcome, Ada! Your account is ready.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Profile' })).toBeTruthy()
    expect(signup).toHaveBeenCalledWith({ fname: 'Ada', lname: 'Lovelace', email: 'ada@example.com', username: 'ada', password: 'password123' })
    // The sign up answer has the token, so there's no second request to log in.
    expect(login).not.toHaveBeenCalled()
    expect(loginStatus()).toBe('Logged in as @ada')
  })

  test('a wrong password shows the server message and stays on Login', async () => {
    login.mockRejectedValue({ isAxiosError: true, response: { status: 401, data: { message: 'Wrong username or password' } } })
    renderApp('/login')

    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'nope-nope' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('Wrong username or password')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  })

  test('after a reload, the saved token is checked, and the server says who it is, before the page shows', async () => {
    // Like after a reload: only the token is in localStorage, and nothing is in memory yet.
    clearSession()
    localStorage.setItem('color-pallettes-session', JSON.stringify({ token: tokenFor(3600) }))
    getMe.mockResolvedValue({ ...ada, fname: 'Augusta' })
    renderApp('/profile')

    expect(screen.getByText('Checking your login…')).toBeTruthy()
    expect(loginStatus()).toBe('')
    expect(await screen.findByRole('heading', { name: 'Augusta Lovelace' })).toBeTruthy()
    expect(loginStatus()).toBe('Logged in as @ada')
    expect(getMe).toHaveBeenCalledTimes(1)
  })

  test("if the server can't be reached after a reload, you're a guest for now, and the token stays saved", async () => {
    const token = tokenFor(3600)
    clearSession()
    localStorage.setItem('color-pallettes-session', JSON.stringify({ token }))
    getMe.mockRejectedValue({ isAxiosError: true, message: 'Network Error', request: {} })
    renderApp('/search')

    // Search needs a login, so it's the Login page for now.
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy()
    expect(loginStatus()).toBe('Logged out')
    expect(sendRequest).not.toHaveBeenCalled()
    // No token is sent for now, and the next page load tries the token again.
    expect(authHeader()).toEqual({})
    expect(JSON.parse(localStorage.getItem('color-pallettes-session') ?? 'null')).toEqual({ token })
  })

  test('a saved login the server turns down goes back to Login with a message', async () => {
    saveSession({ token: tokenFor(3600), user: ada })
    getMe.mockRejectedValue({ isAxiosError: true, response: { status: 401, data: { message: 'Your login has expired or is not valid. Log in again' } } })
    renderApp('/profile')

    expect(await screen.findByText('Your login has expired. Log in again.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  })

  test('a 401 on Pallettes (like after the server forgot its logins) goes to Login with a message, and comes back after logging in', async () => {
    const token = tokenFor(3600)
    saveSession({ token, user: ada })
    getMe.mockResolvedValue(ada)
    // What sendRequest (api/explorer.ts) does when the API turns the token down.
    sendRequest.mockImplementationOnce(async () => {
      tokenRefused(token)
      return { status: 401, statusText: 'Unauthorized', timeMs: 5, sizeBytes: 60, data: { message: 'Your login has expired or is not valid. Log in again' } }
    })
    login.mockResolvedValue(loggedIn())
    renderApp('/pallettes')

    expect(await screen.findByText('Your login has expired. Log in again.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
    expect(loginStatus()).toBe('Logged out')
    expect(authHeader()).toEqual({})

    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'Search Pallettes' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Ocean' })).toBeTruthy()
  })

  test('a saved login that had already run out goes to Login with the expiry message', () => {
    saveSession({ token: tokenFor(-60), user: ada })
    renderApp('/profile')

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
    expect(screen.getByText('Your login has expired. Log in again.')).toBeTruthy()
    expect(getMe).not.toHaveBeenCalled()
  })

  test('deleting your account logs you out and removes what was saved for it in this browser', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    saveSession({ token: tokenFor(3600), user: ada })
    getMe.mockResolvedValue(ada)
    deleteUser.mockResolvedValue(ada)
    localStorage.setItem(searchKey(3), '{"method":"GET","path":"colors","history":[]}')
    localStorage.setItem(collectionKey('colors', 3), '"colors?sort=name"')
    renderApp('/profile')

    fireEvent.click(await screen.findByRole('button', { name: 'Delete account' }))

    expect(await screen.findByText('Your account was deleted.')).toBeTruthy()
    expect(deleteUser).toHaveBeenCalledWith(3)
    expect(localStorage.getItem(searchKey(3))).toBeNull()
    expect(localStorage.getItem(collectionKey('colors', 3))).toBeNull()
    expect(localStorage.getItem('color-pallettes-session')).toBeNull()
    vi.restoreAllMocks()
  })

  test("a login answer without a token doesn't log you in", async () => {
    login.mockResolvedValue({ ...loggedIn(), token: '' })
    renderApp('/login')

    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText("The server didn't send a login token. Try again.")).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
    expect(loginStatus()).toBe('Logged out')
  })

  test('logging in adds Profile to the navbar', async () => {
    login.mockResolvedValue(loggedIn())
    renderApp('/login')
    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    await screen.findByRole('link', { name: 'Profile' })
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect([...nav.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['Search', 'Pallettes', 'Colors', 'Profile'])
  })

  test('a client route that does not exist shows Page not found', () => {
    renderApp('/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy()
  })
})
