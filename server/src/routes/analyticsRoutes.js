import { Router } from 'express';
import {
  getActivityTypeBreakdown,
  getAnalyticsOverview,
  getMonthlyAnalytics,
  getPersonalRecords,
} from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/overview', getAnalyticsOverview);
router.get('/monthly', getMonthlyAnalytics);
router.get('/activity-types', getActivityTypeBreakdown);
router.get('/personal-records', getPersonalRecords);

export default router;
