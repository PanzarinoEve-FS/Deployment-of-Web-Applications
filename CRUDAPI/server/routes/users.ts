// Users router: the 5 CRUD routes for the users, which are saved in MongoDB.
// server/routes/index.ts mounts this router at /users, so "/" below means
// localhost:3000/api/users and "/:id" means localhost:3000/api/users/:id.
import express from 'express';
import validateUserId from '../middleware/validateUserId';
import { requireAuth, ownAccountOnly } from '../middleware/requireAuth';
import {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
} from '../controllers/userController';

const router = express.Router();

// Signing up is the only users route that works without logging in. Reading the
// users needs the login token (4.9), and changing or deleting an account needs
// the token of that account.

// Error handling: validateUserId sends a 400 for an :id that isn't a whole number.
// requireAuth sends a 401 without a working login token, and ownAccountOnly a 403
// when the :id is someone else's. The controller sends a 400 when the body breaks
// a rule, a 404 when no user has that ID, and a 409 for a username or email that's taken.

// 1. GET all users (never with their passwords). Needs the login token.
router.get('/', requireAuth, getAllUsers);

// 2. GET a user by ID. Needs the login token.
router.get('/:id', validateUserId, requireAuth, getUserById);

// 3. POST a new user (sign up). No login needed.
router.post('/', createUser);

// 4. PUT (update) your own account. Needs the login token.
router.put('/:id', validateUserId, requireAuth, ownAccountOnly, updateUser);

// 5. DELETE your own account. Needs the login token.
router.delete('/:id', validateUserId, requireAuth, ownAccountOnly, deleteUser);

export default router;
