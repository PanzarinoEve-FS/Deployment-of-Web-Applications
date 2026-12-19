// Sessions on the server. Every login (signing up or logging in) gets its own session,
// saved as a file in the sessions folder, sessions/<session id>.json:
//   { "sid": "…", "user_id": 3, "created_at": "2026-12-19T21:00:00.000Z", "expires_at": "2026-12-19T23:00:00.000Z" }
// The login token's id (its jti) is the session's id, and a token only works while its
// session file is there (server/services/passport.ts). Logging out deletes the file, and
// so does deleting the account. A session that ran out is deleted the next time it's
// read, and every hour or so a login also clears out the others that ran out.
// No cookies: the browser only keeps the token, and sends it in the Authorization header.
// The folder is SESSIONS_DIR in .env.local, or sessions/ in the folder the server starts in.
// On Heroku the files are gone after the app restarts or deploys (at least once a day),
// so the logins from before that log in again.
import { promises as fs } from 'fs';
import path from 'path';

export type Session = {
    sid: string;
    user_id: number;
    created_at: string;
    expires_at: string;
};

// A session id is a UUID, from crypto.randomUUID(). Checking it first means a file name
// can never point anywhere outside the sessions folder.
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Clear out the sessions that ran out at most once an hour, when someone logs in.
const SWEEP_EVERY_MS = 60 * 60 * 1000;
let lastSweep = 0;

// Read each time, so the tests can give every test file its own folder.
export const sessionsFolder = () => path.resolve(process.env.SESSIONS_DIR || 'sessions');
const fileFor = (sid: string) => path.join(sessionsFolder(), `${sid}.json`);

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException | null)?.code === 'ENOENT';

// Delete a file. One that's already gone is fine.
const removeFile = async (file: string) => {
    try {
        await fs.unlink(file);
    } catch (error) {
        if (!isMissing(error)) throw error;
    }
};

// The session in a file, or null when the file isn't a session.
const parse = (text: string): Session | null => {
    try {
        const value = JSON.parse(text) as Partial<Session> | null;
        if (typeof value?.sid !== 'string' || typeof value.user_id !== 'number' || typeof value.expires_at !== 'string') return null;
        return value as Session;
    } catch {
        return null;
    }
};

// A session whose end time can't be read counts as run out.
const hasRunOut = (session: Session) => !(Date.parse(session.expires_at) > Date.now());

// Make the session for a new login. exp is when its token runs out, in seconds like the token's exp.
export const createSession = async (sid: string, userId: number, exp: number): Promise<Session> => {
    if (!SESSION_ID.test(sid)) throw new Error('A session id has to be a UUID');
    const session: Session = {
        sid,
        user_id: userId,
        created_at: new Date().toISOString(),
        expires_at: new Date(exp * 1000).toISOString(),
    };

    // Only the server can read the folder and its files. The file is written under
    // another name first, then renamed, so no one ever reads half a session.
    await fs.mkdir(sessionsFolder(), { recursive: true, mode: 0o700 });
    const temporary = path.join(sessionsFolder(), `${sid}.tmp`);
    try {
        await fs.writeFile(temporary, JSON.stringify(session), { mode: 0o600, flag: 'wx' });
        await fs.rename(temporary, fileFor(sid));
    } catch (error) {
        // Don't leave half a file behind.
        await removeFile(temporary).catch(() => {});
        throw error;
    }

    sweepNowAndThen();
    return session;
};

// The session with this id, or null when there isn't one: it was logged out, its
// account was deleted, it ran out, or the server lost its files.
export const findSession = async (sid: string): Promise<Session | null> => {
    if (!SESSION_ID.test(sid)) return null;
    let text: string;
    try {
        text = await fs.readFile(fileFor(sid), 'utf8');
    } catch (error) {
        if (isMissing(error)) return null;
        throw error;
    }

    const session = parse(text);
    if (!session || session.sid !== sid || hasRunOut(session)) {
        await removeFile(fileFor(sid));
        return null;
    }
    return session;
};

// Log out: delete the session's file.
export const endSession = async (sid: string): Promise<void> => {
    if (!SESSION_ID.test(sid)) return;
    await removeFile(fileFor(sid));
};

// A session file's name is its id and .json. Only those files are ever read or deleted,
// so nothing else in the folder is touched, even if SESSIONS_DIR is a shared folder.
const isSessionFile = (name: string) => name.endsWith('.json') && SESSION_ID.test(name.slice(0, -'.json'.length));

// Every session file in the folder, with what's in it. No folder yet means no sessions.
const allSessions = async (): Promise<{ file: string; session: Session | null }[]> => {
    let names: string[];
    try {
        names = await fs.readdir(sessionsFolder());
    } catch (error) {
        if (isMissing(error)) return [];
        throw error;
    }

    const found: { file: string; session: Session | null }[] = [];
    for (const name of names.filter(isSessionFile)) {
        const file = path.join(sessionsFolder(), name);
        try {
            found.push({ file, session: parse(await fs.readFile(file, 'utf8')) });
        } catch (error) {
            // Deleted while this was looking, by a logout or another clean-up.
            if (!isMissing(error)) throw error;
        }
    }
    return found;
};

// Delete every session of one user, like when they delete their account.
export const endUserSessions = async (userId: number): Promise<void> => {
    for (const { file, session } of await allSessions()) {
        if (session?.user_id === userId) await removeFile(file);
    }
};

// Delete the sessions that ran out, and session files that are broken.
export const sweepSessions = async (): Promise<void> => {
    for (const { file, session } of await allSessions()) {
        if (!session || hasRunOut(session)) await removeFile(file);
    }
};

// The hourly clean-up. It doesn't hold up the login, and if it fails, that's only logged.
const sweepNowAndThen = () => {
    if (Date.now() - lastSweep < SWEEP_EVERY_MS) return;
    lastSweep = Date.now();
    sweepSessions().catch((error) => console.error(error));
};
