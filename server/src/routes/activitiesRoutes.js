import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  exportActivities,
  getActivityById,
  getActivityStats,
  listActivities,
  triggerActivitySync,
} from '../controllers/activitiesController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const syncLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Please wait a moment before syncing again.' },
  },
});

router.use(requireAuth);
router.get('/stats', getActivityStats);
router.get('/export', exportActivities);
router.post('/sync', syncLimiter, triggerActivitySync);
router.get('/', listActivities);
router.get('/:id', getActivityById);

export default router;
