// Auth controller: signing up, signing in (logging in), and the logged in user's profile.
// server/routes/auth.ts connects each function to a URL. Passport checks the
// password or the token before signin and getMe run (server/middleware/requireAuth.ts).
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import authConfig from '../config/auth';
import * as users from '../services/userService';
import type { PublicUser } from '../services/userService';
import messages from '../messages/messages';
import { checkUserFields } from '../utils/userRules';
import type { UserFields } from '../utils/userRules';
import { metadata, handleError, validationFailed, alreadyTaken, takenByIndex } from './responses';

// A login token for the user. It says who they are (sub is their id) and when the login runs out.
// The secret that signs it is JWT_SECRET in .env.local (server/config/auth.ts), so it's never in the code.
const tokenForUser = (user: PublicUser) => jwt.sign({ username: user.username }, authConfig.secret, {
    subject: String(user.id),
    expiresIn: authConfig.expiresIn,
});

// 1. POST: sign up. The new account is logged in right away, so the response has a token.
// POST localhost:3000/api/auth/signup
// Body (raw JSON): { "fname": "Ada", "lname": "Lovelace", "email": "ada@example.com", "username": "ada", "password": "password123" }
export const signup = async (req: Request, res: Response) => {
    // Every field has to be there and follow its rule (server/utils/userRules.ts).
    const { fields, errors } = checkUserFields(req.body);
    try {
        if (errors) return validationFailed(req, res, errors);
        // No errors means every field is filled in.
        const { fname, lname, email, username, password } = fields as Required<UserFields>;

        // No two users can have the same email or username.
        const taken = await users.findTakenField(fields);
        if (taken) return alreadyTaken(req, res, taken, fields[taken]);

        // Save the new user. The User model salts and hashes the password with
        // bcrypt first, so it's never saved as plain text (server/models/User.ts).
        const user = await users.createUser({ fname, lname, email, username, password });

        // 201 Created: the new user, without the password, and their token.
        res.status(201).json({
            message: messages.SIGNED_UP,
            token: tokenForUser(user),
            expiresIn: authConfig.expiresIn,
            data: user,
            metadata: metadata(req),
        });
    } catch (error) {
        // Someone else signed up with the same email or username at the same moment.
        const taken = takenByIndex(error);
        if (taken) return alreadyTaken(req, res, taken, fields[taken]);
        handleError(error, req, res);
    }
};

// 2. POST: sign in (log in) with a username (or email) and a password.
// POST localhost:3000/api/auth/login
// Body (raw JSON): { "username": "ada", "password": "password123" }
// requireSignin (Passport's local strategy) already checked the password and put
// the user on req.user, so signin only has to send their token.
// The token goes in the header of the routes that need a login:
// Authorization: Bearer <token>
export const signin = (req: Request, res: Response) => {
    // requireSignin always puts the user here before signin runs.
    const user = req.user as PublicUser;
    res.status(200).json({
        message: messages.LOGGED_IN,
        token: tokenForUser(user),
        expiresIn: authConfig.expiresIn,
        data: user,
        metadata: metadata(req),
    });
};

// 3. GET: the logged in user's profile. requireAuth (Passport's jwt strategy) already put them on req.user.
// GET localhost:3000/api/auth/me  (needs the login token)
export const getMe = (req: Request, res: Response) => {
    res.status(200).json({
        message: messages.PROFILE_FOUND,
        data: req.user,
        metadata: metadata(req),
    });
};
