// Gives the logged in user a type, so req.user has one.
// Passport puts the user on req.user (server/middleware/requireAuth.ts), and its
// types say req.user is an Express.User, so Express.User is made a PublicUser here.
// requireAuth also puts the token's session id on req.authInfo, for logging out.
import type { PublicUser } from '../services/userService';

declare global {
    namespace Express {
        // It adds nothing to PublicUser: it only says that Express.User is one.
        // eslint-disable-next-line @typescript-eslint/no-empty-object-type
        interface User extends PublicUser {}

        // The login token that came with the request: its id (jti), which is its
        // session's id (server/services/sessionService.ts). signout deletes that session.
        interface AuthInfo {
            jti: string;
        }
    }
}

export {};
