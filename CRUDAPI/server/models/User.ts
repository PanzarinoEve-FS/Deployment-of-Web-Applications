// User: someone who can sign up and log in. The /api/users and /api/auth routes use it.
// A saved user looks like { id, fname, lname, email, username, password, created_at, updated_at }.
// A user has many pallettes and many colors: each pallette and color saves its user's id
// (the "user" field in Pallette.ts and Color.ts), and the virtuals below find them.
// The password is saved as a bcrypt hash (the pre-save hook below) and never sent back.
// The rules for each field are in server/utils/userRules.ts, which checks them before saving.
import mongoose from 'mongoose';
import messages from '../messages/messages';
import { hashPassword } from '../utils/password';

// Usernames and emails match without caring about case, so "Ada" and "ada" are the same user.
// strength: 2 compares letters without their case.
export const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

// What an email has to look like: some text, an @, more text, a dot, and more text.
// \S is any character that isn't a space, so "ada@example.com" passes, but
// "ada", "ada@example" and "ada @example.com" don't.
// server/utils/userRules.ts checks emails with this too, before they get here.
export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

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
        // match: an email that doesn't fit EMAIL_REGEX isn't saved.
        email: {
            type: String,
            required: true,
            match: [EMAIL_REGEX, messages.EMAIL_INVALID],
        },
        // String: ex: "ada".
        username: {
            type: String,
            required: true,
        },
        // String: a bcrypt hash like "$2b$10$...", never the password itself.
        // select: false leaves it out of every query that doesn't ask for it.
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
        // A second lock on the password: a user turned into JSON (like by
        // res.json()) never has it, even when a query asked for it.
        toJSON: {
            transform: (_doc, ret: Record<string, unknown>) => {
                delete ret.password;
                return ret;
            },
        },
    }
);

// No two users can have the same username or email, in any case. The service
// checks first, and these indexes stop two sign-ups that check at the same moment.
userSchema.index({ username: 1 }, { unique: true, collation: CASE_INSENSITIVE });
userSchema.index({ email: 1 }, { unique: true, collation: CASE_INSENSITIVE });

// The user's pallettes and colors. Virtuals aren't saved on the user: populate('pallettes')
// finds the pallettes whose user is this user's id. Deleting a user deletes these too
// (server/services/userService.ts).
userSchema.virtual('pallettes', {
    ref: 'Pallette',
    localField: 'id',
    foreignField: 'user',
});
userSchema.virtual('colors', {
    ref: 'Color',
    localField: 'id',
    foreignField: 'user',
});

// Protecting the password: right before a user is saved, a new or changed
// password is salted and hashed with bcrypt (server/utils/password.ts), so the
// password itself is never saved. Signing up, POST /api/users and PUT all save
// this way, with the password just as it was typed.
// A password that didn't change is already a hash, so hashing is skipped.
// (Mongoose 9 doesn't pass next() to hooks: the hook is done when its promise is.)
userSchema.pre('save', async function () {
    if (this.isNew || this.isModified('password')) {
        // Run the hashing and salting.
        this.password = await hashPassword(this.password);
    }
    // Otherwise, skip the hashing and salting.
});

// The third argument names the MongoDB collection "users".
const User = mongoose.model('User', userSchema, 'users');

export default User;
