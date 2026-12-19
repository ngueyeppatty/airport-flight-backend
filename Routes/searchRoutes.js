import express from 'express';

import {
    searchFlights,
    searchPath
} from '../controllers/SearchController.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/flights', searchFlights);
router.get('/path', searchPath);

export default router;