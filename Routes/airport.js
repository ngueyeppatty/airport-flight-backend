import express from 'express';

import {
    getAirports,
    getAirport,
    createAirport,
    updateAirport,
    deleteAirport
} from '../controllers/AirportController.js';

import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/', getAirports);
router.get('/:id', getAirport);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.post('/', createAirport);
router.put('/:id', updateAirport);
router.delete('/:id', deleteAirport);

export default router;