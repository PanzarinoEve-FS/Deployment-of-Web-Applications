// Adds the logged in user to Express's Request type, so req.user has a type.
// requireAuth (server/middleware/requireAuth.ts) puts the user there.
import type { PublicUser } from '../services/userService';

declare global {
    namespace Express {
        interface Request {
            user?: PublicUser;
        }
    }
}

export {};
