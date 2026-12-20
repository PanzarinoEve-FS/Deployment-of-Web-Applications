// User service: the CRUD functions for the users, saved in MongoDB with the
// User model (server/models/User.ts). Heroku wipes its files on every restart,
// so the users can't live in a JSON file anymore.
//
// The User model hashes a password with bcrypt right before it's saved (its
// pre-save hook), so these functions get the password just as it was typed.
// They hand users back without it, so it can't end up in a response by mistake.
// findUserForLogin() is the only one that keeps it, so logging in can check it.
//
// Every user gets the next id from a counter (server/models/Counter.ts), and the
// counter never goes back, even when a user is deleted. Otherwise a new user
// could get the same id, and the deleted user's login token (which holds the id)
// would work for the new account.
import mongoose from 'mongoose';
import User, { CASE_INSENSITIVE } from '../models/User';
import Counter from '../models/Counter';
import Pallette from '../models/Pallette';
import Color from '../models/Color';
import { USER_FIELDS } from '../utils/userRules';
import type { UserFields } from '../utils/userRules';

// A user the way the API sends it back. Never the password, _id or __v.
export type PublicUser = {
    id: number;
    fname: string;
    lname: string;
    email: string;
    username: string;
    created_at: Date;
    updated_at: Date;
};

// A user the way it's saved. The password is only there when a query asks for it.
export type SavedUser = PublicUser & { password?: string };

// The fields a new user is saved with. The password is the one that was typed: the model hashes it.
type NewUser = Required<UserFields>;

// A copy of the user without the password (or _id and __v), in the order a response shows them.
export const withoutPassword = (user: SavedUser): PublicUser => ({
    id: user.id,
    fname: user.fname,
    lname: user.lname,
    email: user.email,
    username: user.username,
    created_at: user.created_at,
    updated_at: user.updated_at,
});

// URL params are always strings ("45"), so convert to a number before
// comparing with the numeric IDs in the database.
// Only whole numbers like "45" count, so "0x2d" or "45.0" don't match user 45.
const toUserId = (id: unknown): number | undefined => (/^\d+$/.test(String(id)) ? Number(id) : undefined);

// The next user id: 1, 2, 3... $inc adds 1 in one step, so two sign-ups at
// the same moment never get the same id. upsert makes the counter the first time.
const nextUserId = async (): Promise<number> => {
    const counter = await Counter.findOneAndUpdate(
        { _id: 'users' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after' }
    ).lean();
    if (!counter) throw new Error('The users counter could not be updated');
    return counter.seq;
};

// 1. Read: every user, by id.
export const getUsers = async (): Promise<PublicUser[]> => {
    const users = await User.find().sort({ id: 1 }).lean();
    return users.map(withoutPassword);
};

// 2. Read by ID: one user, or undefined when no user has that ID.
export const getUserById = async (id: unknown): Promise<PublicUser | undefined> => {
    const userId = toUserId(id);
    if (userId === undefined) return undefined;
    const user = await User.findOne({ id: userId }).lean();
    return user ? withoutPassword(user) : undefined;
};

// 3. Create: save a new user and return it. The model hashes the password as it's saved.
// The new ID comes from the counter, so every user gets an ID no one else has ever had.
export const createUser = async ({ fname, lname, email, username, password }: NewUser): Promise<PublicUser> => {
    const id = await nextUserId();
    const user = await User.create({ id, fname, lname, email, username, password });
    return withoutPassword(user.toObject());
};

// 4. Update by ID: change only the fields given, or return undefined
// (without saving anything) when no user has that ID.
// It saves with save(), like a new user, so the model's rules (like the email
// match) check the changes, and a new password is hashed by the pre-save hook.
// (findOneAndUpdate() would skip that hook and save the password as plain text.)
export const updateUser = async (id: unknown, changes: UserFields): Promise<PublicUser | undefined> => {
    const userId = toUserId(id);
    if (userId === undefined) return undefined;

    const user = await User.findOne({ id: userId });
    if (!user) return undefined;
    for (const field of USER_FIELDS) {
        if (changes[field] !== undefined) user.set(field, changes[field]);
    }

    try {
        // Only the fields that changed are saved.
        await user.save();
    } catch (error) {
        // The user was deleted after findOne() found them.
        if (error instanceof mongoose.Error.DocumentNotFoundError) return undefined;
        throw error;
    }
    return withoutPassword(user.toObject());
};

// 5. Delete by ID: delete the user and return them, or return undefined
// when no user has that ID. Their id is never given out again (see the counter above).
// Their pallettes and colors belong to them (4.9), so those are deleted too, first:
// if something fails part way, the account is still there to delete again, and no
// pallettes are left behind with no one who can see or delete them.
export const deleteUser = async (id: unknown): Promise<PublicUser | undefined> => {
    const userId = toUserId(id);
    if (userId === undefined) return undefined;
    await Promise.all([Pallette.deleteMany({ user: userId }), Color.deleteMany({ user: userId })]);
    const user = await User.findOneAndDelete({ id: userId }).lean();
    return user ? withoutPassword(user) : undefined;
};

// The user whose username or email is `login`, in any case, with the password hash, for logging in.
export const findUserForLogin = async (login: string): Promise<SavedUser | undefined> => {
    const user = await User.findOne({ $or: [{ username: login }, { email: login }] })
        .collation(CASE_INSENSITIVE)
        .sort({ id: 1 })
        .select('+password')
        .lean();
    return user ?? undefined;
};

// Swap a user's password hash for a new one, but only while oldHash is still
// the one saved, so a password changed in the meantime stays changed.
// Logging in uses this to swap an old hash for a bcrypt one. updateOne() skips
// the pre-save hook, so newHash is saved as it is, without being hashed again.
// The user didn't change anything, so updated_at stays the same (timestamps: false).
// true when the hash was swapped.
export const replacePasswordHash = async (id: number, oldHash: string, newHash: string): Promise<boolean> => {
    const result = await User.updateOne({ id, password: oldHash }, { $set: { password: newHash } }, { timestamps: false });
    return result.modifiedCount === 1;
};

// 'username' or 'email' when another user already has it (in any case), otherwise undefined.
// exceptId leaves out the user being updated, so keeping your own username isn't a clash.
// A deleted user's username and email can be used again.
export const findTakenField = async ({ username, email }: UserFields, exceptId?: unknown): Promise<'username' | 'email' | undefined> => {
    const exceptUserId = toUserId(exceptId);
    const others = exceptUserId === undefined ? {} : { id: { $ne: exceptUserId } };
    if (username !== undefined && await User.exists({ ...others, username }).collation(CASE_INSENSITIVE)) return 'username';
    if (email !== undefined && await User.exists({ ...others, email }).collation(CASE_INSENSITIVE)) return 'email';
    return undefined;
};
