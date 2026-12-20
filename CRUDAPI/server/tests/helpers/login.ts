// The accounts that own the test pallettes and colors (tests/fixtures.ts), and
// a helper that logs one in. The pallette and color routes need a login (4.9).
import request from 'supertest';
import { hashPassword } from '../../utils/password';
import app from './app';
import { resetUsers } from './testDatabase';

export const PASSWORD = 'password123';

// Steve (id 1) owns the 6 pallettes and 14 colors the query tests use, and Bob
// (id 2) has his own pallette and color.
export const STEVE = { id: 1, fname: 'Steve', lname: 'Smith', email: 'steve@example.com', username: 'steve' };
export const BOB = { id: 2, fname: 'Bob', lname: 'Jones', email: 'bob@example.com', username: 'bob' };

// Start over with only Steve and Bob, with PASSWORD hashed the way the app saves it.
export const addOwners = async () => {
    const password = await hashPassword(PASSWORD);
    await resetUsers([{ ...STEVE, password }, { ...BOB, password }]);
};

// Log in, and return the Authorization header to send with each request.
// The test stops here if the login didn't work.
export const logIn = async (username: string): Promise<{ Authorization: string }> => {
    const res = await request(app).post('/api/auth/login').send({ username, password: PASSWORD });
    if (typeof res.body.token !== 'string') throw new Error(`${username} couldn't log in (${res.status})`);
    return { Authorization: `Bearer ${res.body.token}` };
};
