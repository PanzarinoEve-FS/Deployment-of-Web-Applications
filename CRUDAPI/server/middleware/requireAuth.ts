// Route middleware for the routes that need a login, like PUT /api/users/:id.
// requireAuth reads the token from the "Authorization: Bearer <token>" header,
// checks this server signed it and it hasn't expired, and puts the logged in
// user on req.user. ownAccountOnly then makes sure the :id is that user's.
import jwt from 'jsonwebtoken';
import type { JwtPayload } from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import authConfig from '../config/auth';
import * as users from '../services/userService';
import messages from '../messages/messages';
import { metadata } from '../controllers/responses';
import type { IdParams } from '../controllers/responses';

// 401 Unauthorized: no token, or a token that doesn't work.
const unauthorized = (req: Request, res: Response, message: string) => {
    // Tells the client this route wants a Bearer token.
    res.set('WWW-Authenticate', 'Bearer');
    res.status(401).json({ message, metadata: metadata(req) });
};

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
    // "Bearer eyJhbGci..." -> "eyJhbGci..."
    const match = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') || '');
    if (!match) return unauthorized(req, res, messages.TOKEN_REQUIRED);

    let payload: string | JwtPayload;
    try {
        payload = jwt.verify(match[1], authConfig.secret, { algorithms: ['HS256'] });
    } catch {
        // Expired, changed, or signed with a different secret.
        return unauthorized(req, res, messages.TOKEN_INVALID);
    }

    // The token says which user logged in (sub is their id). A user who
    // deleted their account can't keep using their old token.
    const user = await users.getUserById(typeof payload === 'string' ? undefined : payload.sub);
    if (!user) return unauthorized(req, res, messages.TOKEN_INVALID);

    req.user = user;
    next();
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
