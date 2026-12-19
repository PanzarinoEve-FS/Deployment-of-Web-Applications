// User controller: the 5 CRUD functions for the users, which are saved in
// MongoDB (server/services/userService.ts).
// server/routes/users.ts connects each function to a URL.
import type { Request, Response } from 'express';
import * as users from '../services/userService';
import * as sessions from '../services/sessionService';
import messages from '../messages/messages';
import { checkUserFields } from '../utils/userRules';
import type { UserFields } from '../utils/userRules';
import { metadata, notFound, handleError, validationFailed, alreadyTaken, takenByIndex } from './responses';
import type { IdParams } from './responses';

// 1. GET all: every user, without their passwords.
// GET localhost:3000/api/users
export const getAllUsers = async (req: Request, res: Response) => {
    try {
        const data = await users.getUsers();
        res.status(200).json({
            message: messages.USERS_FOUND,
            count: data.length,
            total: data.length,
            data,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 2. GET by ID: one user.
// GET localhost:3000/api/users/:id (e.g. localhost:3000/api/users/2)
export const getUserById = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        const user = await users.getUserById(id);
        if (!user) return notFound(req, res, messages.USER_NOT_FOUND(id));

        res.status(200).json({
            message: messages.USER_FOUND,
            id,
            data: user,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 3. POST: add a user (sign up). The server gives it the next id.
// POST localhost:3000/api/users
// Body (raw JSON): { "fname": "Ada", "lname": "Lovelace", "email": "ada@example.com", "username": "ada", "password": "password123" }
// POST /api/auth/signup takes the same body and logs the new user in too (server/controllers/authController.ts).
export const createUser = async (req: Request, res: Response) => {
    const { fields, errors } = checkUserFields(req.body);
    try {
        if (errors) return validationFailed(req, res, errors);
        // No errors means every field is filled in.
        const { fname, lname, email, username, password } = fields as Required<UserFields>;

        // Make sure no one has the username or email.
        const taken = await users.findTakenField(fields);
        if (taken) return alreadyTaken(req, res, taken, fields[taken]);

        // The User model hashes the password with bcrypt as it's saved (server/models/User.ts).
        const user = await users.createUser({ fname, lname, email, username, password });

        // 201 Created: a new user was added.
        res.status(201).json({
            message: messages.USER_CREATED,
            data: user,
            metadata: metadata(req),
        });
    } catch (error) {
        const taken = takenByIndex(error);
        if (taken) return alreadyTaken(req, res, taken, fields[taken]);
        handleError(error, req, res);
    }
};

// 4. PUT by ID: update your own account. Only the fields sent in the body change.
// PUT localhost:3000/api/users/:id  (needs the login token, see server/middleware/requireAuth.ts)
// Body (raw JSON): { "lname": "King", "email": "ada.king@example.com" }
export const updateUser = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    const { fields, errors } = checkUserFields(req.body, { partial: true });
    try {
        if (errors) return validationFailed(req, res, errors);
        if (Object.keys(fields).length === 0) {
            return res.status(400).json({ message: messages.USER_NO_FIELDS, metadata: metadata(req) });
        }

        const taken = await users.findTakenField(fields, id);
        if (taken) return alreadyTaken(req, res, taken, fields[taken]);

        // A new password is hashed by the User model as it's saved, like on sign up.
        const user = await users.updateUser(id, fields);
        // It could have been deleted since the login check.
        if (!user) return notFound(req, res, messages.USER_NOT_FOUND(id));

        res.status(200).json({
            message: messages.USER_UPDATED,
            id,
            data: user,
            metadata: metadata(req),
        });
    } catch (error) {
        const taken = takenByIndex(error);
        if (taken) return alreadyTaken(req, res, taken, fields[taken]);
        handleError(error, req, res);
    }
};

// 5. DELETE by ID: delete your own account. Its token stops working right away.
// DELETE localhost:3000/api/users/:id  (needs the login token)
export const deleteUser = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        const user = await users.deleteUser(id);
        if (!user) return notFound(req, res, messages.USER_NOT_FOUND(id));

        // Its logins already stopped working, since the account is gone. Their sessions
        // are deleted from the server too. If that fails, the clean-up deletes them
        // once they run out (server/services/sessionService.ts).
        await sessions.endUserSessions(user.id).catch((error) => console.error(error));

        res.status(200).json({
            message: messages.USER_DELETED,
            id,
            data: user,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};
