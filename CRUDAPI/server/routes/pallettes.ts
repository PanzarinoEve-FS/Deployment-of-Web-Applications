// Pallettes router: the 5 CRUD routes for the pallettes collection.
// server/routes/index.ts mounts this router at /pallettes, so "/" below means
// localhost:3000/api/pallettes and "/:id" means localhost:3000/api/pallettes/:id.
import express from 'express';
import validateId from '../middleware/validateId';
import { requireAuth } from '../middleware/requireAuth';
import {
    getAllPallettes,
    getPalletteById,
    createPallette,
    updatePallette,
    deletePallette,
} from '../controllers/palletteController';

const router = express.Router();

// Every pallette route needs the login token (4.9): requireAuth runs first and
// sends a 401 without a working one. Each user only sees and changes their own pallettes.
router.use(requireAuth);

// Error handling: validateId sends a 400 for an :id that isn't a MongoDB ID.
// Each controller sends a 404 when none of your pallettes has that ID, a 400 when
// the body breaks a schema rule, a 409 for a name you already used, and a 500 for
// anything else.

// 1. GET all your pallettes
// Pagination: GET /api/pallettes?page=1, GET /api/pallettes?page=2&limit=5
router.get('/', getAllPallettes);

// 2. GET one of your pallettes by ID (with its colors)
router.get('/:id', validateId, getPalletteById);

// 3. POST a new pallette (it belongs to you)
router.post('/', createPallette);

// 4. PUT (update) one of your pallettes by ID
router.put('/:id', validateId, updatePallette);

// 5. DELETE one of your pallettes by ID (and its colors)
router.delete('/:id', validateId, deletePallette);

export default router;
