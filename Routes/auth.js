import express from 'express';

import {
    register,
    login,
    getMe
} from '../controllers/AuthController.js';

import { protect } from '../middleware/auth.js';

const router = express.Router();

// PUBLIC ROUTES
router.post('/register', register);
router.post('/login', login);

// PRIVATE ROUTES
router.use(protect);

router.get('/me', getMe);

export default router;