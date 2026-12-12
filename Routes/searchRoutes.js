import express from 'express';

import {
    searchFlights,
    searchPath
} from '../controllers/SearchController.js';

const router = express.Router();

// PUBLIC ROUTES
router.get('/search/flights', searchFlights);
router.get('/search/path', searchPath);

export default router;