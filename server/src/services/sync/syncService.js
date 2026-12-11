import { prisma } from '../../config/prisma.js';
import {
  fetchStravaActivitiesPage,
  fetchStravaAthlete,
  getValidStravaAccessToken,
} from '../strava/stravaClient.js';
import { recalculateYearlyData } from '../analytics/analyticsService.js';

export function mapStravaActivityToRecord(userId, raw) {
  return {
    userId,
    stravaActivityId: BigInt(raw.id),
    name: raw.name || 'Untitled Activity',
    sportType: raw.sport_type || raw.type || 'Workout',
    activityType: raw.type || raw.sport_type || 'Workout',
    distance: Number(raw.distance || 0),
    movingTime: parseInt(raw.moving_time || 0, 10),
    elapsedTime: parseInt(raw.elapsed_time || 0, 10),
    totalElevationGain: Number(raw.total_elevation_gain || 0),
    averageSpeed: Number(raw.average_speed || 0),
    maxSpeed: Number(raw.max_speed || 0),
    averageHeartrate: raw.average_heartrate !== undefined && raw.average_heartrate !== null ? Number(raw.average_heartrate) : null,
    maxHeartrate: raw.max_heartrate !== undefined && raw.max_heartrate !== null ? Number(raw.max_heartrate) : null,
    averageCadence: raw.average_cadence !== undefined && raw.average_cadence !== null ? Number(raw.average_cadence) : null,
    calories: raw.calories !== undefined && raw.calories !== null ? Number(raw.calories) : null,
    startDate: new Date(raw.start_date),
    startDateLocal: new Date(raw.start_date_local || raw.start_date),
    timezone: raw.timezone || 'UTC',
    achievementCount: parseInt(raw.achievement_count || 0, 10),
    kudosCount: parseInt(raw.kudos_count || 0, 10),
    isPrivate: Boolean(raw.private),
    rawData: raw,
  };
}

export async function syncUserActivities(userId, { fullSync = false, year = 2026 } = {}) {
  const syncLog = await prisma.syncHistory.create({
    data: {
      userId,
      status: 'SYNCHRONIZING',
      activitiesFetched: 0,
    },
  });

  try {
    const accessToken = await getValidStravaAccessToken(userId);

    // Refresh athlete profile
    const athlete = await fetchStravaAthlete(accessToken);
    if (athlete?.id) {
      const fullName = [athlete.firstname, athlete.lastname].filter(Boolean).join(' ').trim();
      await prisma.user.update({
        where: { id: userId },
        data: {
          name: fullName || undefined,
          profilePicture: athlete.profile || athlete.profile_medium || undefined,
        },
      });
    }

    // Incremental sync: fetch after last known activity minus 1 day overlap for updates
    let afterTimestamp;
    if (!fullSync) {
      const latest = await prisma.activity.findFirst({
        where: { userId },
        orderBy: { startDate: 'desc' },
        select: { startDate: true },
      });
      if (latest?.startDate) {
        afterTimestamp = Math.floor(latest.startDate.getTime() / 1000) - 86400;
      }
    }

    let page = 1;
    const perPage = 100;
    let totalFetched = 0;
    const affectedYears = new Set([Number(year)]);

    while (true) {
      const batch = await fetchStravaActivitiesPage(accessToken, {
        page,
        perPage,
        after: afterTimestamp,
      });

      if (!Array.isArray(batch) || batch.length === 0) {
        break;
      }

      for (const raw of batch) {
        const mapped = mapStravaActivityToRecord(userId, raw);
        affectedYears.add(mapped.startDateLocal.getUTCFullYear());

        await prisma.activity.upsert({
          where: { stravaActivityId: mapped.stravaActivityId },
          update: {
            name: mapped.name,
            sportType: mapped.sportType,
            activityType: mapped.activityType,
            distance: mapped.distance,
            movingTime: mapped.movingTime,
            elapsedTime: mapped.elapsedTime,
            totalElevationGain: mapped.totalElevationGain,
            averageSpeed: mapped.averageSpeed,
            maxSpeed: mapped.maxSpeed,
            averageHeartrate: mapped.averageHeartrate,
            maxHeartrate: mapped.maxHeartrate,
            averageCadence: mapped.averageCadence,
            calories: mapped.calories,
            startDate: mapped.startDate,
            startDateLocal: mapped.startDateLocal,
            timezone: mapped.timezone,
            achievementCount: mapped.achievementCount,
            kudosCount: mapped.kudosCount,
            isPrivate: mapped.isPrivate,
            rawData: mapped.rawData,
          },
          create: mapped,
        });
      }

      totalFetched += batch.length;
      if (batch.length < perPage) {
        break;
      }
      page += 1;
    }

    for (const y of affectedYears) {
      await recalculateYearlyData(userId, y);
    }

    const completed = await prisma.syncHistory.update({
      where: { id: syncLog.id },
      data: {
        status: 'SUCCESS',
        activitiesFetched: totalFetched,
        completedAt: new Date(),
      },
    });

    return completed;
  } catch (err) {
    await prisma.syncHistory.update({
      where: { id: syncLog.id },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
        errorMessage: err?.response?.data?.message || err?.message || 'Synchronization failed',
      },
    });
    throw err;
  }
}

export async function getLatestSyncStatus(userId) {
  const latest = await prisma.syncHistory.findFirst({
    where: { userId },
    orderBy: { startedAt: 'desc' },
  });

  if (!latest) {
    return {
      status: 'NOT_SYNCHRONIZED',
      activitiesFetched: 0,
      startedAt: null,
      completedAt: null,
      errorMessage: null,
    };
  }

  return latest;
}
