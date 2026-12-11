import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { syncUserActivities } from '../services/sync/syncService.js';

export function verifyStravaWebhook(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token && token === env.strava.webhookVerifyToken) {
    return res.status(200).json({ 'hub.challenge': challenge });
  }
  return res.status(403).json({ error: 'Verification failed' });
}

export async function handleStravaWebhook(req, res) {
  // Acknowledge immediately per Strava webhook requirements (<2s)
  res.status(200).send('EVENT_RECEIVED');

  try {
    const { object_type, object_id, aspect_type, owner_id, updates } = req.body || {};
    if (!owner_id) return;

    const account = await prisma.stravaAccount.findUnique({
      where: { athleteId: BigInt(owner_id) },
      select: { userId: true },
    });
    if (!account) return;

    // Strava API Agreement: purge all user data & tokens when athlete revokes access
    if (
      object_type === 'athlete' &&
      aspect_type === 'update' &&
      (updates?.authorized === 'false' || updates?.authorized === false)
    ) {
      await prisma.user.deleteMany({
        where: { id: account.userId },
      });
      return;
    }

    if (object_type === 'activity' && aspect_type === 'delete' && object_id) {
      await prisma.activity.deleteMany({
        where: {
          userId: account.userId,
          stravaActivityId: BigInt(object_id),
        },
      });
      return;
    }

    if (object_type === 'activity' && (aspect_type === 'create' || aspect_type === 'update')) {
      await syncUserActivities(account.userId, { fullSync: false });
    }
  } catch (err) {
    console.error('[WEBHOOK ERROR]', err?.message);
  }
}
