// Colors router: the 5 CRUD routes for the colors collection.
// server/routes/index.ts mounts this router at /colors, so "/" below means
// localhost:3000/api/colors and "/:id" means localhost:3000/api/colors/:id.
import express from 'express';
import validateId from '../middleware/validateId';
import { requireAuth } from '../middleware/requireAuth';
import {
    getAllColors,
    getColorById,
    createColor,
    updateColor,
    deleteColor,
} from '../controllers/colorController';

const router = express.Router();

// Every color route needs the login token (4.9): requireAuth runs first and
// sends a 401 without a working one. Each user only sees and changes their own colors.
router.use(requireAuth);

// Error handling: validateId sends a 400 for an :id that isn't a MongoDB ID.
// Each controller sends a 404 when none of your colors has that ID, a 400 when the
// body breaks a schema rule (including a pallette that isn't one of yours), and a 500 for anything else.

// 1. GET all your colors
// Pagination: GET /api/colors?page=1, GET /api/colors?page=2&limit=5
router.get('/', getAllColors);

// 2. GET one of your colors by ID (with its pallette)
router.get('/:id', validateId, getColorById);

// 3. POST a new color (it belongs to you)
router.post('/', createColor);

// 4. PUT (update) one of your colors by ID
router.put('/:id', validateId, updateColor);

// 5. DELETE one of your colors by ID
router.delete('/:id', validateId, deleteColor);

export default router;
