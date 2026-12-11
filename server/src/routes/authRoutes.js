import { Router } from 'express';
import {
  disconnectStrava,
  getAuthConfig,
  getAvatar,
  getMe,
  handleStravaCallback,
  logout,
  redirectToStrava,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/config', getAuthConfig);
router.get('/strava', redirectToStrava);
router.get('/strava/callback', handleStravaCallback);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.get('/avatar', requireAuth, getAvatar);
router.delete('/strava/disconnect', requireAuth, disconnectStrava);

export default router;
