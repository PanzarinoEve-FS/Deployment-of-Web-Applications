// User: someone who can sign up and log in. The /api/users and /api/auth routes use it.
// A saved user looks like { id, fname, lname, email, username, password, created_at, updated_at }.
// The password is saved as a hash (server/utils/password.ts) and never sent back.
// The rules for each field are in server/utils/userRules.ts, which checks them before saving.
import mongoose from 'mongoose';

// Usernames and emails match without caring about case, so "Ada" and "ada" are the same user.
// strength: 2 compares letters without their case.
export const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

const userSchema = new mongoose.Schema(
    {
        // Number: 1, 2, 3... from the users counter (server/models/Counter.ts), so an id is never given out twice.
        id: {
            type: Number,
            required: true,
            unique: true,
        },
        // String: first name.
        fname: {
            type: String,
            required: true,
        },
        // String: last name.
        lname: {
            type: String,
            required: true,
        },
        // String: saved in lowercase, ex: "ada@example.com".
        email: {
            type: String,
            required: true,
        },
        // String: ex: "ada".
        username: {
            type: String,
            required: true,
        },
        // String: "salt:hash". select: false leaves it out of every query that doesn't ask for it.
        password: {
            type: String,
            required: true,
            select: false,
        },
    },
    {
        // Adds created_at and updated_at dates.
        timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } as const,
        // "id" is the user's number above, not Mongoose's id getter.
        id: false,
    }
);

// No two users can have the same username or email, in any case. The service
// checks first, and these indexes stop two sign-ups that check at the same moment.
userSchema.index({ username: 1 }, { unique: true, collation: CASE_INSENSITIVE });
userSchema.index({ email: 1 }, { unique: true, collation: CASE_INSENSITIVE });

// The third argument names the MongoDB collection "users".
const User = mongoose.model('User', userSchema, 'users');

export default User;
