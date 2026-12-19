// Auth router: signing up, signing in (logging in), the logged in user's
// profile, and signing out (logging out).
// server/routes/index.ts mounts this router at /auth, so it's at /api/auth.
import express from 'express';
import { requireAuth, requireSignin } from '../middleware/requireAuth';
import * as AuthenticationController from '../controllers/authController';

const router = express.Router();

// 1. POST localhost:3000/api/auth/signup: sign up and get a token
router.post('/signup', AuthenticationController.signup);

// 2. POST localhost:3000/api/auth/login: sign in and get a token.
//    /signin is the same route, by its name in the class video.
//    requireSignin checks the username (or email) and password first, with Passport's local strategy.
router.post(['/login', '/signin'], requireSignin, AuthenticationController.signin);

// 3. GET localhost:3000/api/auth/me: the logged in user.
//    requireAuth checks the token first, with Passport's jwt strategy.
router.get('/me', requireAuth, AuthenticationController.getMe);

// 4. POST localhost:3000/api/auth/logout: log out, so the token stops working.
//    /signout is the same route, named to go with /signin.
//    requireAuth checks the token first, the same as for /me.
router.post(['/logout', '/signout'], requireAuth, AuthenticationController.signout);

export default router;
