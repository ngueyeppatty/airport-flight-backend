import express from 'express';
import { getActivityLogs, getActivityStats } from '../controllers/ActivityLogController.js';
import { protect} from '../middleware/auth.js';

const router = express.Router();

// Only admins can view activity logs
router.use(protect);

router.get('/', getActivityLogs);
router.get('/stats', getActivityStats);

export default router;