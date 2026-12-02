// Pallettes router: the 5 CRUD routes for the pallettes collection.
// server/routes/index.ts mounts this router at /pallettes, so "/" below means
// localhost:3000/api/pallettes and "/:id" means localhost:3000/api/pallettes/:id.
import express from 'express';
import validateId from '../middleware/validateId';
import {
    getAllPallettes,
    getPalletteById,
    createPallette,
    updatePallette,
    deletePallette,
} from '../controllers/palletteController';

const router = express.Router();

// Error handling: validateId sends a 400 for an :id that isn't a MongoDB ID.
// Each controller sends a 404 when no pallette has that ID, a 400 when the
// body breaks a schema rule, a 409 for a name that's taken, and a 500 for
// anything else.

// 1. GET all pallettes
// Pagination: GET /api/pallettes?page=1, GET /api/pallettes?page=2&limit=5
router.get('/', getAllPallettes);

// 2. GET a pallette by ID (with its colors)
router.get('/:id', validateId, getPalletteById);

// 3. POST a new pallette
router.post('/', createPallette);

// 4. PUT (update) a pallette by ID
router.put('/:id', validateId, updatePallette);

// 5. DELETE a pallette by ID (and its colors)
router.delete('/:id', validateId, deletePallette);

export default router;
