// Passport: the two ways this API checks who someone is, set up as Passport "strategies".
// - jwt (4.2): reads the token from the Authorization header ("Bearer <token>"
//   or just the token), checks that this server signed it and that it hasn't
//   expired, and finds the user it was made for. requireAuth protects routes with it.
// - local (4.3): checks a username (or email) and a password against the
//   saved bcrypt hash. requireSignin runs it for POST /api/auth/login.
// requireAuth and requireSignin are in server/middleware/requireAuth.ts.
// Importing this file tells Passport about both strategies (server/app.ts does that).
import passport from 'passport';
import { ExtractJwt, Strategy as JwtStrategy } from 'passport-jwt';
import type { StrategyOptionsWithoutRequest } from 'passport-jwt';
import { Strategy as LocalStrategy } from 'passport-local';
import authConfig from '../config/auth';
import * as users from './userService';
import type { PublicUser } from './userService';
import { checkPassword, hashPassword, needsNewHash } from '../utils/password';

// Where the token is in a request. Two ways work, tried in this order:
// 1. "Authorization: Bearer <token>", the standard way. This API's pages and the
//    phone app send it like this, and so do most of the tests and Postman requests.
// 2. "Authorization: <token>", just the token, the way the class video's code reads it:
//    ExtractJwt.fromHeader('authorization') hands over the whole header, so it
//    only works when the header is the token and nothing else.
// fromExtractors uses the first one that finds something. requireAuth uses
// this too, to tell when there's no token at all.
export const jwtFromRequest = ExtractJwt.fromExtractors([
    ExtractJwt.fromAuthHeaderAsBearerToken(),
    ExtractJwt.fromHeader('authorization'),
]);

// Options for the jwt strategy: the secret the token has to be signed with, and where to find it.
const jwtOptions: StrategyOptionsWithoutRequest = {
    secretOrKey: authConfig.secret,
    jwtFromRequest,
    // Only HS256, the way tokenForUser() signs them (server/controllers/authController.ts),
    // so a token can't choose a different way to be checked.
    algorithms: ['HS256'],
};

// The jwt strategy. By the time this runs, Passport has checked that the token
// is real and hasn't expired. Its sub (payload.sub) is the user's id.
const jwtLogin = new JwtStrategy(jwtOptions, async (payload: { sub?: string }, done) => {
    // See if a user with that id is in the database.
    let user: PublicUser | undefined;
    try {
        user = await users.getUserById(payload.sub);
    } catch (error) {
        return done(error, false);
    }

    if (user) {
        // Yes: call done with the user, and it becomes req.user.
        done(null, user);
    } else {
        // No (they deleted their account): call done without a user, so the old token stops working.
        done(null, false);
    }
});

// Accounts made before the switch to bcrypt still have an older hash. Once a
// login shows the password is right, a bcrypt hash takes its place. If saving
// it fails, the login still works, and the next login tries again.
const upgradeOldHash = async (id: number, savedHash: string, password: string) => {
    if (!needsNewHash(savedHash)) return;
    try {
        await users.replacePasswordHash(id, savedHash, await hashPassword(password));
    } catch (error) {
        console.error(error);
    }
};

// The local strategy reads the username and password out of the request body.
// requireSignin puts an email in "username" too, so either one logs in.
const localOptions = { usernameField: 'username', passwordField: 'password' };

const localLogin = new LocalStrategy(localOptions, async (username, password, done) => {
    try {
        // The user with that username or email, in any case, with their saved hash.
        const user = await users.findUserForLogin(username.trim());
        // false is Passport's "wrong username or password". It's the same for both.
        if (!user?.password || !(await checkPassword(password, user.password))) return done(null, false);

        await upgradeOldHash(user.id, user.password, password);
        return done(null, users.withoutPassword(user));
    } catch (error) {
        return done(error);
    }
});

// Tell Passport to use these strategies, by their names: 'jwt' and 'local'.
passport.use(jwtLogin);
passport.use(localLogin);

export default passport;
