// Auth controller: signing up, signing in (logging in), the logged in user's
// profile, and signing out (logging out).
// server/routes/auth.ts connects each function to a URL. Passport checks the
// password or the token before signin, getMe and signout run (server/middleware/requireAuth.ts).
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import authConfig from '../config/auth';
import * as users from '../services/userService';
import type { PublicUser } from '../services/userService';
import * as sessions from '../services/sessionService';
import messages from '../messages/messages';
import { checkUserFields } from '../utils/userRules';
import type { UserFields } from '../utils/userRules';
import { metadata, handleError, validationFailed, alreadyTaken, takenByIndex } from './responses';

// A login: a new session on the server (server/services/sessionService.ts), and a token for it.
// The token says who the user is (sub is their id) and when the login runs out, and its id
// (jti) is the session's id, so the token only works while that session is on the server.
// The secret that signs it is JWT_SECRET in .env.local (server/config/auth.ts), so it's never in the code.
const tokenForUser = async (user: PublicUser) => {
    const sid = crypto.randomUUID();
    const token = jwt.sign({ username: user.username }, authConfig.secret, {
        subject: String(user.id),
        jwtid: sid,
        expiresIn: authConfig.expiresIn,
    });
    // The session ends when the token does.
    const { exp } = jwt.decode(token) as jwt.JwtPayload;
    await sessions.createSession(sid, user.id, exp as number);
    return token;
};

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

        // Log the new account in. If its session can't be saved on the server, the
        // account is taken back out, so signing up again works instead of saying the
        // username is taken.
        let token: string;
        try {
            token = await tokenForUser(user);
        } catch (error) {
            await users.deleteUser(user.id).catch((cleanupError) => console.error(cleanupError));
            throw error;
        }

        // 201 Created: their token and user_id, the same as signin sends, and the
        // new user without the password.
        res.status(201).json({
            message: messages.SIGNED_UP,
            token,
            user_id: user.id,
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
// POST localhost:3000/api/auth/login  (or /api/auth/signin, its name in the class video)
// Body (raw JSON): { "username": "ada", "password": "password123" }
// requireSignin (Passport's local strategy) already checked the password and put
// the user on req.user, so signin only has to send their token.
// The token goes in the header of the routes that need a login:
// Authorization: Bearer <token>
export const signin = async (req: Request, res: Response) => {
    try {
        // requireSignin always puts the user here before signin runs.
        const user = req.user as PublicUser;
        // The token and user_id, like the class video's signin, plus the user without the password.
        res.status(200).json({
            message: messages.LOGGED_IN,
            token: await tokenForUser(user),
            user_id: user.id,
            expiresIn: authConfig.expiresIn,
            data: user,
            metadata: metadata(req),
        });
    } catch (error) {
        // The session couldn't be saved on the server.
        handleError(error, req, res);
    }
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

// 4. POST: sign out (log out). This deletes the login's session from the server
// (server/services/sessionService.ts), and from then on Passport turns its token away,
// even before it runs out. Other logins, like on another device, have their own
// sessions, so they keep working. The client should forget the token too.
// POST localhost:3000/api/auth/logout  (or /api/auth/signout; needs the login token)
export const signout = async (req: Request, res: Response) => {
    try {
        // requireAuth puts the session's id here before signout runs.
        const { jti } = req.authInfo as Express.AuthInfo;
        await sessions.endSession(jti);

        res.status(200).json({
            message: messages.LOGGED_OUT,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};
