// Login settings. The server signs a token (a JWT) when a user logs in, and the
// client sends it back in the Authorization header to prove who it is.
// Each setting can be changed in .env.local (or in Heroku's Config Vars).
import crypto from 'crypto';
import type { SignOptions } from 'jsonwebtoken';

// The placeholder in .env.example is public, so it doesn't count as a secret.
const PLACEHOLDER = 'change-me-to-a-long-random-secret';
const fromEnv = process.env.JWT_SECRET;
const hasSecret = Boolean(fromEnv) && fromEnv !== PLACEHOLDER;

// Without a JWT_SECRET, make a random one each time the server starts. A secret
// written in the code would let anyone make a token for any user. The catch is
// that logins end when the server restarts, so set your own in .env.local.
if (!hasSecret && process.env.NODE_ENV !== 'test') {
    console.warn('JWT_SECRET is not set in .env.local, so a random one is used and logins end when the server restarts.');
}

const authConfig = {
    // The secret the tokens are signed with.
    secret: hasSecret && fromEnv ? fromEnv : crypto.randomBytes(32).toString('hex'),

    // How long a login lasts before the user has to log in again, like "2h".
    // jsonwebtoken checks the text when it signs a token.
    expiresIn: (process.env.JWT_EXPIRES_IN || '2h') as NonNullable<SignOptions['expiresIn']>,
};

export default authConfig;
