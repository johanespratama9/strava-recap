import { sendSuccess } from '../utils/response.js';
import {
  computeAnnualStats,
  computePersonalRecords,
  getUserYearActivities,
  normalizeSportType,
} from '../services/analytics/analyticsService.js';

function parseYear(rawYear) {
  const y = parseInt(rawYear || '2026', 10);
  if (Number.isNaN(y) || y < 2000 || y > 2100) return 2026;
  return y;
}

export async function getAnalyticsOverview(req, res, next) {
  try {
    const year = parseYear(req.query.year);
    const activities = await getUserYearActivities(req.user.id, year);
    const stats = computeAnnualStats(activities);

    const runningActivities = activities.filter(
      (a) => normalizeSportType(a.sportType, a.activityType) === 'Run' && Number(a.distance) > 0 && a.movingTime > 0
    );

    const paceProgression = runningActivities.map((a) => {
      const km = Number(a.distance) / 1000;
      const paceMinPerKm = Number(((a.movingTime / 60) / km).toFixed(2));
      return {
        date: new Date(a.startDateLocal).toISOString().slice(0, 10),
        name: a.name,
        distanceKm: Number(km.toFixed(2)),
        paceMinPerKm,
        elevationGain: Number(a.totalElevationGain),
      };
    });

    return sendSuccess(res, {
      year,
      ...stats,
      paceProgression,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyAnalytics(req, res, next) {
  try {
    const year = parseYear(req.query.year);
    const activities = await getUserYearActivities(req.user.id, year);
    const stats = computeAnnualStats(activities);
    return sendSuccess(res, {
      year,
      monthly: stats.monthlyBreakdown,
      mostActiveMonth: stats.mostActiveMonthDetail,
      highestDistanceMonth: stats.highestDistanceMonthDetail,
      lowestActivityMonth: stats.lowestActivityMonthDetail,
    });
  } catch (err) {
    next(err);
  }
}

export async function getActivityTypeBreakdown(req, res, next) {
  try {
    const year = parseYear(req.query.year);
    const activities = await getUserYearActivities(req.user.id, year);
    const stats = computeAnnualStats(activities);
    return sendSuccess(res, {
      year,
      distribution: stats.activityDistribution,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPersonalRecords(req, res, next) {
  try {
    const year = parseYear(req.query.year);
    const activities = await getUserYearActivities(req.user.id, year);
    const stats = computeAnnualStats(activities);
    const records = computePersonalRecords(activities);

    return sendSuccess(res, {
      year,
      records,
      general: {
        mostActiveMonth: stats.mostActiveMonthDetail,
        mostActiveWeekday: stats.mostActiveWeekday,
      },
    });
  } catch (err) {
    next(err);
  }
}
