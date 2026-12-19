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

router.get('/', getAircraft);
router.get('/:id',getAircraftById);
router.post('/', createAircraft);
router.put('/:id', updateAircraft);
router.delete('/:id', deleteAircraft);
// PRIVATE ADMIN ROUTES
router.use(protect, adminOnly);




export default router;