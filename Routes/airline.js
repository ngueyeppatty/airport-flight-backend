import express from 'express';
import {
  getAirlines,
  getAirline,
  createAirline,
  updateAirline,
  deleteAirline,
} from '../controllers/AirlineController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Public: anyone can view airlines
router.get('/', getAirlines);
router.get('/:id', getAirline);

// Admin-only: create, edit, delete
router.post('/',  createAirline);
router.put('/:id',  updateAirline);
router.delete('/:id', deleteAirline);

export default router;