// Auth controller: logging in, and the logged in user's profile.
// server/routes/auth.ts connects each function to a URL.
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import authConfig from '../config/auth';
import * as users from '../services/userService';
import type { PublicUser } from '../services/userService';
import messages from '../messages/messages';
import { checkPassword } from '../utils/password';
import { metadata, handleError } from './responses';

// The fields POST /api/auth/login reads from the body.
type LoginBody = { username?: unknown; email?: unknown; password?: unknown };

// The token says who the user is (sub is their id) and when the login runs out.
const signToken = (user: PublicUser) => jwt.sign({ username: user.username }, authConfig.secret, {
    subject: String(user.id),
    expiresIn: authConfig.expiresIn,
});

// A username that's filled in. A password is checked just as it was typed
// (spaces can be part of it), so it only has to be there.
const isFilled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const hasPassword = (value: unknown): value is string => typeof value === 'string' && value !== '';

// 1. POST: log in with a username (or email) and a password.
// POST localhost:3000/api/auth/login
// Body (raw JSON): { "username": "ada", "password": "password123" }
// The token in the response goes in the header of the routes that need a login:
// Authorization: Bearer <token>
export const login = async (req: Request, res: Response) => {
    try {
        const { username, email, password }: LoginBody = req.body ?? {};
        const name = username ?? email;
        if (!isFilled(name) || !hasPassword(password)) {
            return res.status(400).json({
                message: messages.LOGIN_FIELDS_REQUIRED,
                metadata: metadata(req),
            });
        }

        // One message for a wrong username and a wrong password.
        const user = await users.findUserForLogin(name.trim());
        if (!user || !(await checkPassword(password, user.password))) {
            return res.status(401).json({
                message: messages.LOGIN_FAILED,
                metadata: metadata(req),
            });
        }

        res.status(200).json({
            message: messages.LOGGED_IN,
            token: signToken(user),
            expiresIn: authConfig.expiresIn,
            data: users.withoutPassword(user),
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 2. GET: the logged in user's profile. requireAuth already put them on req.user.
// GET localhost:3000/api/auth/me  (needs the login token)
export const getMe = (req: Request, res: Response) => {
    res.status(200).json({
        message: messages.PROFILE_FOUND,
        data: req.user,
        metadata: metadata(req),
    });
};
