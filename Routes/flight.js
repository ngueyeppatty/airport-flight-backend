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
router.get('/', getFlights);
router.get('/:id', getFlight);
router.post('/', createFlight);
router.put('/:id', updateFlight);
router.patch('/:id/status',  updateFlightStatus);
router.delete('/:id', deleteFlight);

// PRIVATE ADMIN ROUTES
 router.use(protect, adminOnly);

router.post('/', createFlight);
router.put('/:id', updateFlight);
router.patch('/:id/status',  updateFlightStatus);
router.delete('/:id', deleteFlight);
export default router;