// The same rules the server uses for a user (server/utils/userRules.ts), so
// most mistakes show up before the form is sent. The server still checks everything.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME = /^[A-Za-z0-9._-]{3,30}$/

// The Register form, and the Profile form when it's being edited.
export interface UserForm {
  fname: string
  lname: string
  email: string
  username: string
  password: string
  confirmPassword: string
}

// A message for each field that's wrong.
export type UserFormErrors = Partial<Record<keyof UserForm, string>>

// Text that has to be filled in, up to max characters.
function checkText(value: string, label: string, max: number): string | undefined {
  const text = value.trim()
  if (!text) return `${label} is required`
  if (text.length > max) return `${label} must be ${max} characters or fewer`
  return undefined
}

// Returns a message for each field that's wrong, like { email: '...' }. Empty when it's all fine.
// passwordRequired is false on the profile page, where the password only
// changes when a new one is typed in.
export function checkUserForm(form: UserForm, { passwordRequired = true }: { passwordRequired?: boolean } = {}): UserFormErrors {
  const errors: UserFormErrors = {
    fname: checkText(form.fname, 'First name', 50),
    lname: checkText(form.lname, 'Last name', 50),
    email: checkText(form.email, 'Email', 254),
    username: checkText(form.username, 'Username', 30),
  }

  if (!errors.email && !EMAIL.test(form.email.trim())) {
    errors.email = 'Enter an email address like ada@example.com'
  }
  if (!errors.username && !USERNAME.test(form.username.trim())) {
    errors.username = 'Use 3 to 30 letters, numbers, dots, dashes or underscores'
  }

  if (passwordRequired || form.password) {
    // Spaces can be part of a password, but a password of only spaces counts as none.
    if (!form.password.trim()) errors.password = 'Password is required'
    else if (form.password.length < 8) errors.password = 'Password must be at least 8 characters'
    else if (form.password.length > 128) errors.password = 'Password must be 128 characters or fewer'
    if (form.password !== form.confirmPassword) errors.confirmPassword = "The passwords don't match"
  }

  // Keep only the fields that have a message.
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}
