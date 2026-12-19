import express from 'express';

import {
    getFlights,
    getFlight,
    createFlight,
    updateFlight,
    updateFlightStatus,
    deleteFlight
} from '../controllers/FlightController.js';

import { protect, adminOnly, allowRoles } from '../middleware/auth.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/', getFlights);
router.get('/:id', getFlight);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.post('/', protect,adminOnly, createFlight);
router.put('/:id', protect, adminOnly, updateFlight);
router.patch('/:id/status', protect, adminOnly, updateFlightStatus);
router.delete('/:id', protect, adminOnly, deleteFlight);
export default router;