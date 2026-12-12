import express from 'express';

import {
    getAircraft,
     getAircraftById,
    createAircraft,
    updateAircraft,
    deleteAircraft
} from '../controllers/AircraftController.js';

import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);

router.get('/aircrafts', getAircraft);
router.get('/aircrafts/:id',getAircraftById);
router.post('/aircrafts', createAircraft);
router.put('/aircrafts/:id', updateAircraft);
router.delete('/aircrafts/:id', deleteAircraft);

export default router;