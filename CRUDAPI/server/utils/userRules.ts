// The rules for a user's fields, like the schema in a Mongoose model.
// checkUserFields() reads the fields out of a request body, cleans them up
// (trims the spaces, lowercases the email) and lists what's wrong with them.
import messages from '../messages/messages';
import { EMAIL_REGEX } from '../models/User';

// The fields a user has. The server gives each user its id, so id is never read from a body.
export const USER_FIELDS = ['fname', 'lname', 'email', 'username', 'password'] as const;
export type UserField = typeof USER_FIELDS[number];

// The cleaned up fields, like { fname: 'Ada', email: 'ada@example.com' }.
export type UserFields = Partial<Record<UserField, string>>;
// A message for each field that broke a rule, like { email: 'email is required' }.
export type FieldErrors = Partial<Record<UserField, string>>;

// Emails use the User model's EMAIL_REGEX: something@something.something, with no spaces.
// 3 to 30 letters, numbers, dots, dashes or underscores.
const USERNAME = /^[A-Za-z0-9._-]{3,30}$/;

// Text that has to be filled in, up to max characters.
const requiredText = (field: UserField, value: unknown, max: number): string | undefined => {
    if (value === undefined || value === null || value === '') return messages.FIELD_REQUIRED(field);
    if (typeof value !== 'string') return messages.FIELD_NOT_TEXT(field);
    if (value.length > max) return messages.FIELD_TOO_LONG(field, max);
    return undefined;
};

// Each rule gets the cleaned up value and returns what's wrong with it, or undefined when it's fine.
// A rule only looks at the text once requiredText() has said it is text.
const RULES: Record<UserField, (value: unknown) => string | undefined> = {
    fname: (value) => requiredText('fname', value, 50),
    lname: (value) => requiredText('lname', value, 50),
    email: (value) => requiredText('email', value, 254) ?? (EMAIL_REGEX.test(String(value)) ? undefined : messages.EMAIL_INVALID),
    username: (value) => requiredText('username', value, 30) ?? (USERNAME.test(String(value)) ? undefined : messages.USERNAME_INVALID),
    password: (value) => {
        // Spaces can be part of a password, but a password of only spaces counts as none.
        if (typeof value === 'string' && value.trim() === '') return messages.FIELD_REQUIRED('password');
        return requiredText('password', value, 128) ?? (String(value).length < 8 ? messages.PASSWORD_TOO_SHORT : undefined);
    },
};

// Trim the spaces off the ends of text, and lowercase the email so
// Ada@Example.com and ada@example.com are the same. Passwords stay just as they were typed.
const clean = (field: UserField, value: unknown): unknown => {
    if (typeof value !== 'string' || field === 'password') return value;
    const trimmed = value.trim();
    return field === 'email' ? trimmed.toLowerCase() : trimmed;
};

// Returns { fields, errors }: the cleaned up fields, and a message for each
// field that broke a rule (errors is undefined when nothing did).
// partial: true is for PUT, where only the fields in the body are checked.
export const checkUserFields = (body: unknown, { partial = false } = {}): { fields: UserFields; errors: FieldErrors | undefined } => {
    const source = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const fields: UserFields = {};
    const errors: FieldErrors = {};

    for (const field of USER_FIELDS) {
        // On a PUT, a field that isn't in the body stays as it is.
        if (partial && source[field] === undefined) continue;

        const value = clean(field, source[field]);
        const error = RULES[field](value);
        if (error) errors[field] = error;
        // No error means the value is text.
        else fields[field] = String(value);
    }

    return { fields, errors: Object.keys(errors).length > 0 ? errors : undefined };
};
