import express from 'express';

import {
    getRoutes,
    createRoute,
    updateRoute,
    deleteRoute
} from '../controllers/RouteController.js';

import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/routes', getRoutes);

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.post('/', createRoute);
router.put('/:id', updateRoute);
router.delete('/:id', deleteRoute);

export default router;