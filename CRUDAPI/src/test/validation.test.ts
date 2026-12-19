import { describe, expect, test } from 'vitest'
import { checkUserForm } from '../utils/validation'

const good = {
  fname: 'Ada',
  lname: 'Lovelace',
  email: 'ada@example.com',
  username: 'ada',
  password: 'password123',
  confirmPassword: 'password123',
}

describe('checkUserForm', () => {
  test('a filled in form has no errors', () => {
    expect(checkUserForm(good)).toEqual({})
  })

  test('every empty field gets a message', () => {
    const empty = { fname: '', lname: ' ', email: '', username: '', password: '', confirmPassword: '' }
    expect(Object.keys(checkUserForm(empty)).sort()).toEqual(['email', 'fname', 'lname', 'password', 'username'])
  })

  test('the same rules as the server: email, username and password length', () => {
    const errors = checkUserForm({ ...good, email: 'ada', username: 'a!', password: 'short', confirmPassword: 'short' })
    expect(errors).toEqual({
      email: 'Enter an email address like ada@example.com',
      username: 'Use 3 to 30 letters, numbers, dots, dashes or underscores',
      password: 'Password must be at least 6 characters',
    })
  })

  test('a password needs at least 6 characters: 5 is too short, and 6 is enough', () => {
    expect(checkUserForm({ ...good, password: 'abcde', confirmPassword: 'abcde' })).toEqual({
      password: 'Password must be at least 6 characters',
    })
    expect(checkUserForm({ ...good, password: 'abcdef', confirmPassword: 'abcdef' })).toEqual({})
  })

  test('the passwords have to match', () => {
    expect(checkUserForm({ ...good, confirmPassword: 'password124' })).toEqual({
      confirmPassword: "The passwords don't match",
    })
  })

  test('on the profile page the password can be left empty', () => {
    expect(checkUserForm({ ...good, password: '', confirmPassword: '' }, { passwordRequired: false })).toEqual({})
  })
})
