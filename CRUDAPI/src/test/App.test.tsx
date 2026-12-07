// The whole app with the server calls mocked: the client routes, the login state,
// and the search page loading its first results.
import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import * as auth from '../api/auth'
import * as explorer from '../api/explorer'
import { saveSession } from '../api/session'
import * as users from '../api/users'
import { collectionKey, searchKey } from '../utils/storageKeys'
import { ada } from './helpers/ada'
import { renderApp } from './helpers/renderApp'

vi.mock('../api/client', () => ({ default: { get: vi.fn(() => Promise.resolve({ data: { message: 'Service is up' } })) } }))
vi.mock('../api/auth', () => ({ login: vi.fn(), getMe: vi.fn() }))
vi.mock('../api/users', () => ({ createUser: vi.fn(), updateUser: vi.fn(), deleteUser: vi.fn() }))
vi.mock('../api/explorer', () => ({ sendRequest: vi.fn() }))

const { getMe, login } = vi.mocked(auth)
const { sendRequest } = vi.mocked(explorer)
const { createUser, deleteUser } = vi.mocked(users)

const tokenFor = (seconds: number) => `header.${btoa(JSON.stringify({ sub: '3', exp: Math.floor(Date.now() / 1000) + seconds })).replace(/=+$/, '')}.signature`
const loggedIn = () => ({ message: 'Logged in', token: tokenFor(3600), expiresIn: '1h', data: ada })

beforeEach(() => {
  vi.clearAllMocks()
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
  test('a guest can use Search without logging in', async () => {
    renderApp('/search')

    expect(screen.getByRole('heading', { name: 'Search' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Ocean' })).toBeTruthy()
    expect(sendRequest).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path: 'pallettes?page=1&limit=6' }))
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect([...nav.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['Search', 'Pallettes', 'Colors', 'Login', 'Register'])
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
  })

  test("logging out on Search keeps you there as a guest, without your searches", async () => {
    saveSession({ token: tokenFor(3600), user: ada })
    getMe.mockResolvedValue(ada)
    localStorage.setItem(searchKey(3), '{"method":"GET","path":"colors?sort=name","history":[{"method":"GET","path":"colors?sort=name"}]}')
    renderApp('/search')

    expect(await screen.findByTitle('GET /colors?sort=name')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('link', { name: 'Login' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Search' })).toBeTruthy()
    expect(screen.queryByTitle('GET /colors?sort=name')).toBeNull()
    expect(localStorage.getItem(searchKey())).not.toContain('colors?sort=name')
    expect(localStorage.getItem(searchKey(3))).toContain('colors?sort=name')
  })

  test('registering logs you in and lands on Profile with a welcome', async () => {
    createUser.mockResolvedValue({ ...ada })
    login.mockResolvedValue(loggedIn())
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
    expect(createUser).toHaveBeenCalledWith({ fname: 'Ada', lname: 'Lovelace', email: 'ada@example.com', username: 'ada', password: 'password123' })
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

  test('after a reload, a saved login is checked before the page shows', async () => {
    saveSession({ token: tokenFor(3600), user: ada })
    getMe.mockResolvedValue({ ...ada, fname: 'Augusta' })
    renderApp('/profile')

    expect(screen.getByText('Checking your login…')).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Augusta Lovelace' })).toBeTruthy()
  })

  test('a saved login the server turns down goes back to Login with a message', async () => {
    saveSession({ token: tokenFor(3600), user: ada })
    getMe.mockRejectedValue({ isAxiosError: true, response: { status: 401, data: { message: 'Your login has expired or is not valid. Log in again' } } })
    renderApp('/profile')

    expect(await screen.findByText('Your login has expired. Log in again.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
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
