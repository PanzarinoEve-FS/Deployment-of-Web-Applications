// Passwords are never saved as plain text. hashPassword() mixes the password
// with a random salt using scrypt (built into Node's crypto module) and saves
// "salt:hash". checkPassword() does the same mixing again to see if a password matches.
import crypto from 'crypto';

const KEY_LENGTH = 64;

// crypto.scrypt as a promise. (util.promisify can't tell which of scrypt's
// two forms is used, so it's wrapped by hand.)
const scrypt = (password: string, salt: string, keyLength: number): Promise<Buffer> => new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keyLength, (error, hash) => (error ? reject(error) : resolve(hash)));
});

// "password123" -> "9f1c...:4be2..." (different every time, because of the salt)
export const hashPassword = async (password: string): Promise<string> => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scrypt(password, salt, KEY_LENGTH);
    return `${salt}:${hash.toString('hex')}`;
};

// true when the password matches the saved "salt:hash".
export const checkPassword = async (password: unknown, saved: unknown): Promise<boolean> => {
    if (typeof password !== 'string' || typeof saved !== 'string') return false;
    const [salt, hash] = saved.split(':');
    if (!salt || !hash) return false;

    const savedHash = Buffer.from(hash, 'hex');
    const newHash = await scrypt(password, salt, KEY_LENGTH);
    // timingSafeEqual takes the same time for every guess, so the time it
    // takes can't give away how close a guess was.
    return savedHash.length === newHash.length && crypto.timingSafeEqual(savedHash, newHash);
};
