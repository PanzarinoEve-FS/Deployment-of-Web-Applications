// Gives the logged in user a type, so req.user has one.
// Passport puts the user on req.user (server/middleware/requireAuth.ts), and its
// types say req.user is an Express.User, so Express.User is made a PublicUser here.
import type { PublicUser } from '../services/userService';

declare global {
    namespace Express {
        // It adds nothing to PublicUser: it only says that Express.User is one.
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type
        interface User extends PublicUser {}
    }
}

export {};
