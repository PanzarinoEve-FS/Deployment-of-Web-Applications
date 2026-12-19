// Routes: every router in the API, each under its own context name.
// server/app.ts sends every request through this router, and server.ts
// mounts the API at /api, so /users here is localhost:3000/api/users.
import express from 'express';
import userRoutes from './users';
import authRoutes from './auth';
import bookRoutes from './books';
import palletteRoutes from './pallettes';
import colorRoutes from './colors';
import geoDataRoutes from './geoData';

const router = express.Router();

// Context name: every user route (MongoDB) lives under localhost:3000/api/users.
router.use('/users', userRoutes);
// Context name: signing up and logging in live under localhost:3000/api/auth.
router.use('/auth', authRoutes);
// Context name: every book route lives under localhost:3000/api/books.
router.use('/books', bookRoutes);
// Context name: every pallette route (MongoDB) lives under localhost:3000/api/pallettes.
router.use('/pallettes', palletteRoutes);
// Context name: every color route (MongoDB) lives under localhost:3000/api/colors.
router.use('/colors', colorRoutes);
// Context name: the geospatial API routes live under localhost:3000/api/geo-data.
router.use('/geo-data', geoDataRoutes);

export default router;
