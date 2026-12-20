// The checks each form runs before it sends anything, with the CRUD app's messages
// (CRUDAPI/src/utils/validation.ts). The API checks everything again on its side.

/** A message for each field that's wrong, like { name: "Name is required" }. Empty when all is well. */
export type FieldErrors = Record<string, string>;

/** 6 hex digits, with or without the #, like the API's rule. */
const HEX = /^#?[0-9a-f]{6}$/i;

/** True for a hex code the API takes, like "#ff4500" or "FF4500". */
export function isHex(value: string): boolean {
  return HEX.test(value.trim());
}

/** What the pallette form holds. */
export type PalletteForm = {
  name: string;
  Description: string;
  /** In the order they were picked. They're sent as one string, like "red, white". */
  colorTypes: string[];
  hexcodes: string[];
};

export function checkPallette(form: PalletteForm): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Name is required';
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (name.length > 30) errors.name = 'Name must be 30 characters or fewer';

  const description = form.Description.trim();
  if (!description) errors.Description = 'Description is required';
  else if (description.length > 255) errors.Description = 'Description must be 255 characters or fewer';

  if (form.colorTypes.length === 0) errors.colorTypes = 'Pick at least one color type';
  else if (form.colorTypes.join(', ').length > 999) errors.colorTypes = 'Color types must be 999 characters or fewer';

  if (form.hexcodes.length === 0) errors.hexcodes = 'Add at least one hex code';
  else if (form.hexcodes.length > 999) errors.hexcodes = 'A pallette can have 999 hex codes at most';
  else if (!form.hexcodes.every(isHex)) errors.hexcodes = 'Every hex code needs 6 hex digits, like #ff4500';
  return errors;
}

/** What the color form holds. Opacity is text while it's typed. */
export type ColorForm = {
  name: string;
  colorType: string[];
  hexcode: string;
  opacity: string;
  /** The _id of the pallette it belongs to. */
  pallette: string;
};

export function checkColor(form: ColorForm): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Name is required';
  else if (name.length > 20) errors.name = 'Name must be 20 characters or fewer';

  if (form.colorType.length < 1 || form.colorType.length > 2) errors.colorType = 'Pick 1 or 2 color types';
  if (!isHex(form.hexcode)) errors.hexcode = 'Use 6 hex digits, like #ff4500';

  const opacity = Number(form.opacity);
  if (form.opacity.trim() === '' || !Number.isFinite(opacity) || opacity < 0 || opacity > 100) {
    errors.opacity = 'Opacity must be a number from 0 to 100';
  }
  if (!form.pallette) errors.pallette = 'Pick the pallette this color belongs to';
  return errors;
}

/** What the sign-up and profile forms hold. */
export type UserForm = {
  fname: string;
  lname: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME = /^[A-Za-z0-9._-]{3,30}$/;

/**
 * Checks the sign-up form, or the profile form with passwordRequired: false.
 * Then an empty password means "keep the one I have".
 */
export function checkUser(form: UserForm, { passwordRequired = true } = {}): FieldErrors {
  const errors: FieldErrors = {};
  const fname = form.fname.trim();
  if (!fname) errors.fname = 'First name is required';
  else if (fname.length > 50) errors.fname = 'First name must be 50 characters or fewer';

  const lname = form.lname.trim();
  if (!lname) errors.lname = 'Last name is required';
  else if (lname.length > 50) errors.lname = 'Last name must be 50 characters or fewer';

  const email = form.email.trim();
  if (!email) errors.email = 'Email is required';
  else if (email.length > 254) errors.email = 'Email must be 254 characters or fewer';
  else if (!EMAIL.test(email)) errors.email = 'Enter an email address like ada@example.com';

  const username = form.username.trim();
  if (!username) errors.username = 'Username is required';
  else if (username.length > 30) errors.username = 'Username must be 30 characters or fewer';
  else if (!USERNAME.test(username)) errors.username = 'Use 3 to 30 letters, numbers, dots, dashes or underscores';

  if (passwordRequired || form.password !== '') {
    if (!form.password.trim()) errors.password = 'Password is required';
    else if (form.password.length < 6) errors.password = 'Password must be at least 6 characters';
    else if (form.password.length > 128) errors.password = 'Password must be 128 characters or fewer';
    if (form.password !== form.confirmPassword) errors.confirmPassword = "The passwords don't match";
  }
  return errors;
}

/**
 * The message over a form's buttons while fields are marked in red, like
 * "Fix the 2 fields marked in red, then try again." It counts down as they're fixed, and goes at 0.
 */
export function fixMessage(errors: FieldErrors): { type: 'error'; text: string } | null {
  const count = Object.keys(errors).length;
  if (count === 0) return null;
  return { type: 'error', text: `Fix the ${count === 1 ? 'field' : `${count} fields`} marked in red, then try again.` };
}

/** True when a check found nothing wrong. */
export function isValid(errors: FieldErrors): boolean {
  return Object.keys(errors).length === 0;
}

/**
 * The API's messages for each field, keyed the way the form's fields are.
 * The API names one hex code "hexcodes.2", so that becomes "hexcodes".
 */
export function serverFieldErrors(errors: Record<string, string>): FieldErrors {
  const result: FieldErrors = {};
  for (const [key, text] of Object.entries(errors)) {
    const field = key.split('.')[0];
    result[field] ??= text;
  }
  return result;
}
