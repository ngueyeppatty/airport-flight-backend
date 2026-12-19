import express from 'express';
import { getAircraft, createAircraft, updateAircraft, deleteAircraft } from '../controllers/AircraftController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, adminOnly);

router.get('/', getAircraft);
router.post('/', createAircraft);
router.put('/:id', updateAircraft);
router.delete('/:id', deleteAircraft);

export default router;