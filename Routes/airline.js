import express from 'express';
import {
  getAirlines,
  getAirline,
  createAirline,
  updateAirline,
  deleteAirline,
} from '../controllers/airlineController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Public: anyone can view airlines
router.get('/', getAirlines);
router.get('/:id', getAirline);

// Admin-only: create, edit, delete
router.post('/', protect, adminOnly, createAirline);
router.put('/:id', protect, adminOnly, updateAirline);
router.delete('/:id', protect, adminOnly, deleteAirline);

export default router;