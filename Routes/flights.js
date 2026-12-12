import express from 'express';

import {
    getFlights,
    getFlight,
    createFlight,
    updateFlight,
    updateFlightStatus,
    deleteFlight
} from '../controllers/FlightController.js';

import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/flights', getFlights);
router.get('/flights/:id', getFlight);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.post('/flights', createFlight);
router.put('/flights/:id', updateFlight);
router.patch('/flights/:id/status', updateFlightStatus);
router.delete('/flights/:id', deleteFlight);

export default router;