// Passwords are never saved as plain text. hashPassword() runs a password
// through bcrypt, which mixes in a random salt and is slow on purpose, so
// someone who stole the saved hashes couldn't quickly guess the passwords back.
// The User model calls it before a user is saved (server/models/User.ts).
// checkPassword() checks a typed password against a saved hash.
//
// A bcrypt hash is 60 characters, and it says how it was made:
//   "$2b$10$" + 22 characters of salt + 31 characters of hash
//   2b is the bcrypt version, and 10 is the cost (2^10 = 1,024 rounds).
// bcrypt only reads the first 72 bytes of a password, so anything past that
// doesn't change the hash. (Passwords can be up to 128 characters, see userRules.ts.)
import bcrypt from 'bcrypt';
import crypto from 'crypto';

// The cost. Each step up doubles the time a hash takes. At 10, one takes about a tenth of a second.
const SALT_ROUNDS = 10;

// A whole bcrypt hash: $2a$, $2b$ or $2y$, the cost, then the 53 characters of salt and hash.
const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

// "password123" -> "$2b$10$..." (60 characters, and different every time, because of the salt)
export const hashPassword = async (password: string): Promise<string> => {
    // Salting: a new random salt for every password, so two people with the
    // same password still get different hashes.
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    // Hashing: bcrypt mixes the password with the salt. The hash has the salt in it, so it's all that's saved.
    return bcrypt.hash(password, salt);
};

// true when the password matches the saved hash.
export const checkPassword = async (password: unknown, saved: unknown): Promise<boolean> => {
    if (typeof password !== 'string' || typeof saved !== 'string') return false;
    // bcrypt.compare() reads the salt and cost out of the saved hash, hashes
    // the password the same way, and checks that the two match.
    if (BCRYPT_HASH.test(saved)) return bcrypt.compare(password, saved);
    return checkScryptPassword(password, saved);
};

// true when a saved hash should be swapped for a new one: it's from before
// bcrypt, or its cost is lower than SALT_ROUNDS. Logging in swaps it
// (server/services/passport.ts), since that's when the password is known.
export const needsNewHash = (saved: string): boolean => !BCRYPT_HASH.test(saved) || bcrypt.getRounds(saved) < SALT_ROUNDS;

// Before bcrypt, passwords were hashed with scrypt (built into Node's crypto
// module) and saved as "salt:hash". Accounts made back then still log in with
// them, and their first login saves a bcrypt hash in its place.
const KEY_LENGTH = 64;

// crypto.scrypt as a promise. (util.promisify can't tell which of scrypt's
// two forms is used, so it's wrapped by hand.)
const scrypt = (password: string, salt: string, keyLength: number): Promise<Buffer> => new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keyLength, (error, hash) => (error ? reject(error) : resolve(hash)));
});

// true when the password matches an old "salt:hash".
const checkScryptPassword = async (password: string, saved: string): Promise<boolean> => {
    const [salt, hash] = saved.split(':');
    if (!salt || !hash) return false;

    const savedHash = Buffer.from(hash, 'hex');
    const newHash = await scrypt(password, salt, KEY_LENGTH);
    // timingSafeEqual takes the same time for every guess, so the time it
    // takes can't give away how close a guess was.
    return savedHash.length === newHash.length && crypto.timingSafeEqual(savedHash, newHash);
};
