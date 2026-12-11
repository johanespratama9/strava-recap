import { prisma } from '../../config/prisma.js';
import {
  computeAnnualStats,
  computePersonalRecords,
  getYearBounds,
  normalizeSportType,
} from '../analytics/analyticsService.js';

export async function getAvailablePhotoWrappedYears(userId) {
  const activities = await prisma.activity.findMany({
    where: { userId },
    select: { startDateLocal: true },
    orderBy: { startDateLocal: 'desc' },
  });

  const yearSet = new Set();
  for (const act of activities) {
    yearSet.add(new Date(act.startDateLocal).getUTCFullYear());
  }
  return Array.from(yearSet).sort((a, b) => b - a);
}

function classifyRouteFilterGroup(sportType = '', activityType = '') {
  const raw = (sportType || activityType || '').toLowerCase();
  if (raw.includes('trail')) return 'trail';
  if (raw.includes('run')) return 'run';
  if (raw.includes('ride') || raw.includes('cycling') || raw.includes('bike')) return 'ride';
  if (raw.includes('walk') || raw.includes('hike')) return 'walk_hike';
  return 'other';
}

export async function getPhotoWrappedYearStatistics(userId, year) {
  const { start, end } = getYearBounds(year);
  const activities = await prisma.activity.findMany({
    where: {
      userId,
      startDateLocal: { gte: start, lte: end },
    },
    orderBy: { distance: 'desc' },
    select: {
      id: true,
      stravaActivityId: true,
      name: true,
      sportType: true,
      activityType: true,
      distance: true,
      movingTime: true,
      elapsedTime: true,
      totalElevationGain: true,
      averageSpeed: true,
      maxSpeed: true,
      averageHeartrate: true,
      maxHeartrate: true,
      averageCadence: true,
      calories: true,
      startDate: true,
      startDateLocal: true,
      timezone: true,
      achievementCount: true,
      kudosCount: true,
      isPrivate: true,
      rawData: true,
    },
  });

  const stats = computeAnnualStats(activities);
  const records = computePersonalRecords(activities);

  const runs = activities.filter(
    (a) =>
      normalizeSportType(a.sportType, a.activityType) === 'Run' &&
      Number(a.distance) > 0 &&
      a.movingTime > 0
  );
  let averageRunPaceSecPerKm = null;
  if (runs.length > 0) {
    const totalRunDistKm = runs.reduce((sum, r) => sum + Number(r.distance) / 1000, 0);
    const totalRunTimeSec = runs.reduce((sum, r) => sum + Number(r.movingTime), 0);
    if (totalRunDistKm > 0) {
      averageRunPaceSecPerKm = Math.round(totalRunTimeSec / totalRunDistKm);
    }
  }

  // Extract ALL valid GPS routes for the selected year
  const routes = [];
  let totalGpsDistanceMeters = 0;
  let longestGpsActivity = null;
  const areaGridCounts = new Map();

  for (const act of activities) {
    const polyline = act.rawData?.map?.polyline || act.rawData?.map?.summary_polyline;
    if (typeof polyline === 'string' && polyline.length > 4) {
      const distanceMeters = Number(act.distance || 0);
      totalGpsDistanceMeters += distanceMeters;

      const routeItem = {
        activityId: act.id,
        name: act.name,
        sportType: normalizeSportType(act.sportType, act.activityType),
        rawSportType: act.sportType,
        filterGroup: classifyRouteFilterGroup(act.sportType, act.activityType),
        distanceKm: Number((distanceMeters / 1000).toFixed(2)),
        movingTimeSeconds: act.movingTime,
        elevationGain: Number(act.totalElevationGain || 0),
        startDateLocal: act.startDateLocal,
        isPrivate: Boolean(act.isPrivate),
        summaryPolyline: polyline,
      };
      routes.push(routeItem);

      if (!longestGpsActivity || distanceMeters > Number(longestGpsActivity.distanceMeters)) {
        longestGpsActivity = {
          ...routeItem,
          distanceMeters,
        };
      }

      // Approximate 2km area cluster without exposing exact home/work coordinates
      const startLatLng = act.rawData?.start_latlng;
      if (Array.isArray(startLatLng) && startLatLng.length === 2) {
        const cellKey = `${Math.round(startLatLng[0] * 50) / 50},${Math.round(startLatLng[1] * 50) / 50}`;
        const prev = areaGridCounts.get(cellKey) || { count: 0, sampleName: act.name };
        prev.count += 1;
        areaGridCounts.set(cellKey, prev);
      }
    }
  }

  let mostFrequentRouteCluster = null;
  if (areaGridCounts.size > 0) {
    for (const entry of areaGridCounts.values()) {
      if (!mostFrequentRouteCluster || entry.count > mostFrequentRouteCluster.count) {
        mostFrequentRouteCluster = entry;
      }
    }
  }

  const routeStats = {
    totalGpsActivities: routes.length,
    totalGpsDistanceKm: Number((totalGpsDistanceMeters / 1000).toFixed(2)),
    totalRouteCount: routes.length,
    longestGpsActivity: longestGpsActivity
      ? {
          name: longestGpsActivity.name,
          sportType: longestGpsActivity.sportType,
          distanceKm: longestGpsActivity.distanceKm,
          startDateLocal: longestGpsActivity.startDateLocal,
        }
      : null,
    mostFrequentAreaCount: mostFrequentRouteCluster ? mostFrequentRouteCluster.count : 0,
    mostFrequentAreaLabel: mostFrequentRouteCluster ? mostFrequentRouteCluster.sampleName : null,
  };

  return {
    year: Number(year),
    hasData: activities.length > 0,
    stats: {
      ...stats,
      averageRunPaceSecPerKm,
      runCount: runs.length,
    },
    records,
    routes,
    routeStats,
  };
}
