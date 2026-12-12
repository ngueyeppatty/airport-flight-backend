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
router.get('/airports', getAirports);
router.get('/airports/:id', getAirport);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.post('/airports', createAirport);
router.put('/airports/:id', updateAirport);
router.delete('/airports/:id', deleteAirport);

export default router;