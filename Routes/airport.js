import express from 'express';
import { getAirports, getAirport, createAirport, updateAirport, deleteAirport } from '../controllers/AirportController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getAirports);
router.get('/:id', getAirport);
router.post('/', protect, adminOnly, createAirport);
router.put('/:id', protect, adminOnly, updateAirport);
router.delete('/:id', protect, adminOnly, deleteAirport);

export default router;