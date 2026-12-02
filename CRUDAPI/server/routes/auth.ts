// Auth router: logging in, and the logged in user's profile.
// server/routes/index.ts mounts this router at /auth, so it's at /api/auth.
import express from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { login, getMe } from '../controllers/authController';

const router = express.Router();

// 1. POST localhost:3000/api/auth/login: log in and get a token
router.post('/login', login);

// 2. GET localhost:3000/api/auth/me: the logged in user (needs the token)
router.get('/me', requireAuth, getMe);

export default router;
