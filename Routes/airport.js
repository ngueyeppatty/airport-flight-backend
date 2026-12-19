import express from 'express';

import {
    getAirports,
    getAirport,
    createAirport,
    updateAirport,
    deleteAirport
} from '../controllers/AirportController.js';

import { protect, adminOnly, allowRoles } from '../middleware/auth.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/', getAirports);
router.get('/:id', getAirport);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.get('/', protect,adminOnly, getAirports);
router.get('/:id', protect, adminOnly, getAirport);
router.post('/', protect, adminOnly, createAirport);
router.put('/:id', protect, adminOnly, updateAirport);
router.delete('/:id', protect, adminOnly, deleteAirport);
export default router;