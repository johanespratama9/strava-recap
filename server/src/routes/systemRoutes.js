import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { getSyncStatus } from '../controllers/activitiesController.js';
import { handleStravaWebhook, verifyStravaWebhook } from '../controllers/webhookController.js';
import { requireAuth } from '../middleware/auth.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return sendSuccess(res, {
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'UNHEALTHY',
        message: 'Database connection check failed',
      },
    });
  }
});

router.get('/sync/status', requireAuth, getSyncStatus);
router.get('/webhooks/strava', verifyStravaWebhook);
router.post('/webhooks/strava', handleStravaWebhook);

export default router;
