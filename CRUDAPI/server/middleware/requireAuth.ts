// Route middleware for logging in, made with Passport (the strategies are in
// server/services/passport.ts).
// - requireAuth (4.2) protects the routes that need a login: every pallette and
//   color route (4.9), reading the users, and PUT and DELETE /api/users/:id.
//   It runs Passport's jwt strategy on the Authorization header ("Bearer <token>"
//   or just the token), puts the logged in user on req.user, and puts the token's
//   id and end time on req.authInfo (for logging out).
// - currentUserId reads the logged in user's id, for the routes after requireAuth.
// - requireSignin (4.3) runs Passport's local strategy on the username (or email)
//   and password that POST /api/auth/login was sent.
// - ownAccountOnly then makes sure the :id is the logged in user's.
// Each one passes Passport a callback, so a failed login answers with a JSON
// message (Passport's own answer is just the word "Unauthorized").
import type { NextFunction, Request, Response } from 'express';
import passport, { jwtFromRequest } from '../services/passport';
import type { PublicUser } from '../services/userService';
import messages from '../messages/messages';
import { metadata } from '../controllers/responses';
import type { IdParams } from '../controllers/responses';

// 401 Unauthorized: no token, or a token that doesn't work.
const unauthorized = (req: Request, res: Response, message: string) => {
    // Tells the client this route wants a Bearer token.
    res.set('WWW-Authenticate', 'Bearer');
    res.status(401).json({ message, metadata: metadata(req) });
};

// passport.authenticate('jwt', { session: false }): Passport checks the token.
// session: false, because the token comes with every request (no login cookie).
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    // No Authorization header, or an empty one. (It checks the same places the jwt
    // strategy looks. Anything else in the header goes to Passport, and a header
    // that isn't a working token gets TOKEN_INVALID below.)
    if (!jwtFromRequest(req)) return unauthorized(req, res, messages.TOKEN_REQUIRED);

    passport.authenticate('jwt', { session: false }, (error: unknown, user: PublicUser | false, info?: Express.AuthInfo) => {
        if (error) return next(error);
        // Expired, changed, signed with a different secret, logged out, or the user is gone.
        if (!user) return unauthorized(req, res, messages.TOKEN_INVALID);
        req.user = user;
        // The token's id and end time, so POST /api/auth/logout can log it out.
        req.authInfo = info;
        next();
    })(req, res, next);
};

// The logged in user's id (4.9). Pallettes and colors are saved with it, so each
// user only reads and changes their own. Only for routes after requireAuth,
// which is what puts the user on req.user.
export const currentUserId = (req: Request): number => {
    if (!req.user) throw new Error('currentUserId needs requireAuth to run first');
    return req.user.id;
};

// A username that's filled in. A password is checked just as it was typed
// (spaces can be part of it), so it only has to be there.
const isFilled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const hasPassword = (value: unknown): value is string => typeof value === 'string' && value !== '';

// The fields POST /api/auth/login reads from the body.
type LoginBody = { username?: unknown; email?: unknown; password?: unknown };

// passport.authenticate('local', { session: false }): Passport checks the
// username (or email) and password. Only the body counts, never the query
// string, because passwords in URLs end up in logs.
export const requireSignin = (req: Request, res: Response, next: NextFunction) => {
    const { username, email, password }: LoginBody = req.body ?? {};
    const name = username ?? email;
    if (!isFilled(name) || !hasPassword(password)) {
        return res.status(400).json({
            message: messages.LOGIN_FIELDS_REQUIRED,
            metadata: metadata(req),
        });
    }
    // The local strategy reads the name from "username", so an email goes there too.
    req.body = { ...req.body, username: name };

    passport.authenticate('local', { session: false }, (error: unknown, user: PublicUser | false) => {
        if (error) return next(error);
        // One message for a wrong username and a wrong password.
        if (!user) {
            return res.status(401).json({
                message: messages.LOGIN_FAILED,
                metadata: metadata(req),
            });
        }
        req.user = user;
        next();
    })(req, res, next);
};

// 403 Forbidden: you're logged in, but the :id is someone else's account.
export const ownAccountOnly = (req: Request<IdParams>, res: Response, next: NextFunction) => {
    if (req.user?.id !== Number(req.params.id)) {
        return res.status(403).json({
            message: messages.NOT_YOUR_ACCOUNT,
            id: req.params.id,
            metadata: metadata(req),
        });
    }
    next();
};
