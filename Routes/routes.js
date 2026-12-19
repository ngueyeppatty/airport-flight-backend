import express from 'express';
import { getRoutes, createRoute, updateRoute, deleteRoute } from '../controllers/RouteController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getRoutes);
router.post('/', protect, adminOnly, createRoute);
router.put('/:id', protect, adminOnly, updateRoute);
router.delete('/:id', protect, adminOnly, deleteRoute);

export default router;