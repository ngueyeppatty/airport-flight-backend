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

router.get('/',  getAirports);
router.get('/:id',  getAirport);
router.post('/', createAirport);
router.put('/:id',   updateAirport);
router.delete('/:id',  deleteAirport);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

export default router;