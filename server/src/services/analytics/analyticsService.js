import { prisma } from '../../config/prisma.js';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function normalizeSportType(sportType = '', activityType = '') {
  const raw = (sportType || activityType || '').toLowerCase();
  if (raw.includes('run')) return 'Run';
  if (raw.includes('ride') || raw.includes('cycling') || raw.includes('bike')) return 'Ride';
  if (raw.includes('walk')) return 'Walk';
  if (raw.includes('hike')) return 'Hike';
  if (raw.includes('swim')) return 'Swim';
  return 'Other';
}

export function getYearBounds(year) {
  const y = Number(year);
  return {
    start: new Date(Date.UTC(y, 0, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999)),
  };
}

export function computeAnnualStats(activities) {
  const monthly = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: MONTH_LABELS[idx],
    count: 0,
    distanceMeters: 0,
    distanceKm: 0,
    movingTimeSeconds: 0,
    elevationGain: 0,
  }));

  const weekdays = WEEKDAY_LABELS.map((label, idx) => ({
    dayIndex: idx,
    label,
    count: 0,
    distanceKm: 0,
  }));

  const typeMap = new Map();
  const activeDaySet = new Set();

  let totalDistance = 0;
  let totalMovingTime = 0;
  let totalElevationGain = 0;
  let totalCalories = 0;
  let hasCaloriesData = false;
  let longestActivity = null;
  let latestActivity = null;

  for (const act of activities) {
    const distance = Number(act.distance) || 0;
    const movingTime = Number(act.movingTime) || 0;
    const elevation = Number(act.totalElevationGain) || 0;
    const calories = act.calories !== null && act.calories !== undefined ? Number(act.calories) : null;

    totalDistance += distance;
    totalMovingTime += movingTime;
    totalElevationGain += elevation;
    if (calories !== null && !Number.isNaN(calories) && calories > 0) {
      totalCalories += calories;
      hasCaloriesData = true;
    }

    const localDate = new Date(act.startDateLocal);
    const dayKey = localDate.toISOString().slice(0, 10);
    activeDaySet.add(dayKey);

    const monthIdx = localDate.getUTCMonth();
    if (monthly[monthIdx]) {
      monthly[monthIdx].count += 1;
      monthly[monthIdx].distanceMeters += distance;
      monthly[monthIdx].movingTimeSeconds += movingTime;
      monthly[monthIdx].elevationGain += elevation;
    }

    const weekdayIdx = localDate.getUTCDay();
    if (weekdays[weekdayIdx]) {
      weekdays[weekdayIdx].count += 1;
      weekdays[weekdayIdx].distanceKm += distance / 1000;
    }

    const normType = normalizeSportType(act.sportType, act.activityType);
    const existingType = typeMap.get(normType) || {
      type: normType,
      count: 0,
      distanceMeters: 0,
      movingTimeSeconds: 0,
      elevationGain: 0,
    };
    existingType.count += 1;
    existingType.distanceMeters += distance;
    existingType.movingTimeSeconds += movingTime;
    existingType.elevationGain += elevation;
    typeMap.set(normType, existingType);

    if (!longestActivity || distance > Number(longestActivity.distance)) {
      longestActivity = act;
    }
    if (!latestActivity || new Date(act.startDateLocal) > new Date(latestActivity.startDateLocal)) {
      latestActivity = act;
    }
  }

  for (const m of monthly) {
    m.distanceKm = Number((m.distanceMeters / 1000).toFixed(2));
    m.elevationGain = Number(m.elevationGain.toFixed(1));
  }

  for (const w of weekdays) {
    w.distanceKm = Number(w.distanceKm.toFixed(2));
  }

  const totalActivities = activities.length;
  const averageDistance = totalActivities > 0 ? totalDistance / totalActivities : 0;

  let mostActiveMonth = null;
  let highestDistanceMonth = null;
  let lowestActivityMonth = null;

  const activeMonths = monthly.filter((m) => m.count > 0);
  if (activeMonths.length > 0) {
    mostActiveMonth = activeMonths.reduce((best, cur) => (cur.count > best.count ? cur : best));
    highestDistanceMonth = activeMonths.reduce((best, cur) =>
      cur.distanceMeters > best.distanceMeters ? cur : best
    );
    lowestActivityMonth = activeMonths.reduce((best, cur) => (cur.count < best.count ? cur : best));
  }

  const activityDistribution = Array.from(typeMap.values())
    .map((item) => ({
      ...item,
      distanceKm: Number((item.distanceMeters / 1000).toFixed(2)),
      elevationGain: Number(item.elevationGain.toFixed(1)),
      percentage: totalActivities > 0 ? Number(((item.count / totalActivities) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const mostActiveWeekday =
    totalActivities > 0 ? weekdays.reduce((best, cur) => (cur.count > best.count ? cur : best)) : null;

  return {
    totalActivities,
    totalDistanceMeters: Number(totalDistance.toFixed(2)),
    totalDistanceKm: Number((totalDistance / 1000).toFixed(2)),
    totalMovingTimeSeconds: totalMovingTime,
    totalElevationGain: Number(totalElevationGain.toFixed(1)),
    totalCalories: hasCaloriesData ? Math.round(totalCalories) : null,
    hasCaloriesData,
    activeDays: activeDaySet.size,
    averageDistanceMeters: Number(averageDistance.toFixed(2)),
    averageDistanceKm: Number((averageDistance / 1000).toFixed(2)),
    longestActivity: longestActivity
      ? {
          id: longestActivity.id,
          stravaActivityId: longestActivity.stravaActivityId?.toString(),
          name: longestActivity.name,
          sportType: longestActivity.sportType,
          distanceKm: Number((Number(longestActivity.distance) / 1000).toFixed(2)),
          movingTimeSeconds: longestActivity.movingTime,
          elevationGain: Number(longestActivity.totalElevationGain),
          startDateLocal: longestActivity.startDateLocal,
        }
      : null,
    latestActivity: latestActivity
      ? {
          id: latestActivity.id,
          name: latestActivity.name,
          sportType: latestActivity.sportType,
          distanceKm: Number((Number(latestActivity.distance) / 1000).toFixed(2)),
          movingTimeSeconds: latestActivity.movingTime,
          startDateLocal: latestActivity.startDateLocal,
        }
      : null,
    mostActiveMonth: mostActiveMonth ? mostActiveMonth.month : null,
    mostActiveMonthDetail: mostActiveMonth,
    highestDistanceMonthDetail: highestDistanceMonth,
    lowestActivityMonthDetail: lowestActivityMonth,
    mostActiveWeekday,
    monthlyBreakdown: monthly,
    weekdayDistribution: weekdays,
    activityDistribution,
  };
}

export function computePersonalRecords(activities) {
  const records = [];
  const runs = activities.filter((a) => normalizeSportType(a.sportType, a.activityType) === 'Run');
  const rides = activities.filter((a) => normalizeSportType(a.sportType, a.activityType) === 'Ride');

  const runDistances = [
    { category: 'fastest_1k', label: 'Fastest 1 km (Activity Pace Est.)', targetMeters: 1000 },
    { category: 'fastest_5k', label: 'Fastest 5 km (Activity Pace Est.)', targetMeters: 5000 },
    { category: 'fastest_10k', label: 'Fastest 10 km (Activity Pace Est.)', targetMeters: 10000 },
    { category: 'fastest_half_marathon', label: 'Fastest Half Marathon (Activity Pace Est.)', targetMeters: 21097.5 },
    { category: 'fastest_marathon', label: 'Fastest Marathon (Activity Pace Est.)', targetMeters: 42195 },
  ];

  for (const spec of runDistances) {
    const eligible = runs.filter((r) => Number(r.distance) >= spec.targetMeters && Number(r.movingTime) > 0);
    if (eligible.length > 0) {
      let best = null;
      let bestProjectedSeconds = Infinity;
      for (const r of eligible) {
        const paceSecPerMeter = Number(r.movingTime) / Number(r.distance);
        const projectedSeconds = paceSecPerMeter * spec.targetMeters;
        if (projectedSeconds < bestProjectedSeconds) {
          bestProjectedSeconds = projectedSeconds;
          best = r;
        }
      }
      if (best) {
        records.push({
          category: spec.category,
          label: spec.label,
          activityType: 'Run',
          value: Math.round(bestProjectedSeconds),
          unit: 'seconds',
          isEstimate: true,
          activityId: best.id,
          activityName: best.name,
          achievedAt: best.startDateLocal,
        });
      }
    }
  }

  if (runs.length > 0) {
    const longestRun = runs.reduce((best, cur) => (Number(cur.distance) > Number(best.distance) ? cur : best));
    if (Number(longestRun.distance) > 0) {
      records.push({
        category: 'longest_run',
        label: 'Longest Single Run',
        activityType: 'Run',
        value: Number((Number(longestRun.distance) / 1000).toFixed(2)),
        unit: 'km',
        isEstimate: false,
        activityId: longestRun.id,
        activityName: longestRun.name,
        achievedAt: longestRun.startDateLocal,
      });
    }

    const highestRun = runs.reduce((best, cur) =>
      Number(cur.totalElevationGain) > Number(best.totalElevationGain) ? cur : best
    );
    if (Number(highestRun.totalElevationGain) > 0) {
      records.push({
        category: 'highest_elevation_run',
        label: 'Highest Elevation Run',
        activityType: 'Run',
        value: Number(Number(highestRun.totalElevationGain).toFixed(1)),
        unit: 'm',
        isEstimate: false,
        activityId: highestRun.id,
        activityName: highestRun.name,
        achievedAt: highestRun.startDateLocal,
      });
    }
  }

  if (rides.length > 0) {
    const longestRide = rides.reduce((best, cur) => (Number(cur.distance) > Number(best.distance) ? cur : best));
    if (Number(longestRide.distance) > 0) {
      records.push({
        category: 'longest_ride',
        label: 'Longest Ride',
        activityType: 'Ride',
        value: Number((Number(longestRide.distance) / 1000).toFixed(2)),
        unit: 'km',
        isEstimate: false,
        activityId: longestRide.id,
        activityName: longestRide.name,
        achievedAt: longestRide.startDateLocal,
      });
    }

    const highestRide = rides.reduce((best, cur) =>
      Number(cur.totalElevationGain) > Number(best.totalElevationGain) ? cur : best
    );
    if (Number(highestRide.totalElevationGain) > 0) {
      records.push({
        category: 'highest_elevation_ride',
        label: 'Highest Elevation Ride',
        activityType: 'Ride',
        value: Number(Number(highestRide.totalElevationGain).toFixed(1)),
        unit: 'm',
        isEstimate: false,
        activityId: highestRide.id,
        activityName: highestRide.name,
        achievedAt: highestRide.startDateLocal,
      });
    }

    const fastestRide = rides.reduce((best, cur) =>
      Number(cur.averageSpeed) > Number(best.averageSpeed) ? cur : best
    );
    if (Number(fastestRide.averageSpeed) > 0) {
      records.push({
        category: 'fastest_average_speed_ride',
        label: 'Fastest Average Speed (Ride)',
        activityType: 'Ride',
        value: Number((Number(fastestRide.averageSpeed) * 3.6).toFixed(2)),
        unit: 'km/h',
        isEstimate: false,
        activityId: fastestRide.id,
        activityName: fastestRide.name,
        achievedAt: fastestRide.startDateLocal,
      });
    }
  }

  if (activities.length > 0) {
    const longestDuration = activities.reduce((best, cur) => (cur.movingTime > best.movingTime ? cur : best));
    if (longestDuration.movingTime > 0) {
      records.push({
        category: 'longest_duration',
        label: 'Longest Activity Duration',
        activityType: 'General',
        value: longestDuration.movingTime,
        unit: 'seconds',
        isEstimate: false,
        activityId: longestDuration.id,
        activityName: longestDuration.name,
        achievedAt: longestDuration.startDateLocal,
      });
    }

    const highestElevation = activities.reduce((best, cur) =>
      Number(cur.totalElevationGain) > Number(best.totalElevationGain) ? cur : best
    );
    if (Number(highestElevation.totalElevationGain) > 0) {
      records.push({
        category: 'highest_elevation_gain',
        label: 'Highest Single Elevation Gain',
        activityType: 'General',
        value: Number(Number(highestElevation.totalElevationGain).toFixed(1)),
        unit: 'm',
        isEstimate: false,
        activityId: highestElevation.id,
        activityName: highestElevation.name,
        achievedAt: highestElevation.startDateLocal,
      });
    }
  }

  return records;
}

export async function getUserYearActivities(userId, year) {
  const { start, end } = getYearBounds(year);
  return prisma.activity.findMany({
    where: {
      userId,
      startDateLocal: {
        gte: start,
        lte: end,
      },
    },
    orderBy: { startDateLocal: 'asc' },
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
    },
  });
}

export async function recalculateYearlyData(userId, year) {
  const activities = await getUserYearActivities(userId, year);
  const stats = computeAnnualStats(activities);
  const records = computePersonalRecords(activities);

  await prisma.yearlySummary.upsert({
    where: {
      userId_year: { userId, year: Number(year) },
    },
    update: {
      totalActivities: stats.totalActivities,
      totalDistance: stats.totalDistanceMeters,
      totalMovingTime: stats.totalMovingTimeSeconds,
      totalElevationGain: stats.totalElevationGain,
      totalCalories: stats.totalCalories ?? 0,
      activeDays: stats.activeDays,
      averageDistance: stats.averageDistanceMeters,
      longestActivityDistance: stats.longestActivity ? stats.longestActivity.distanceKm * 1000 : 0,
      mostActiveMonth: stats.mostActiveMonth,
    },
    create: {
      userId,
      year: Number(year),
      totalActivities: stats.totalActivities,
      totalDistance: stats.totalDistanceMeters,
      totalMovingTime: stats.totalMovingTimeSeconds,
      totalElevationGain: stats.totalElevationGain,
      totalCalories: stats.totalCalories ?? 0,
      activeDays: stats.activeDays,
      averageDistance: stats.averageDistanceMeters,
      longestActivityDistance: stats.longestActivity ? stats.longestActivity.distanceKm * 1000 : 0,
      mostActiveMonth: stats.mostActiveMonth,
    },
  });

  await prisma.personalRecord.deleteMany({
    where: { userId, year: Number(year) },
  });

  if (records.length > 0) {
    await prisma.personalRecord.createMany({
      data: records.map((r) => ({
        userId,
        year: Number(year),
        category: r.category,
        activityType: r.activityType,
        value: r.value,
        unit: r.unit,
        isEstimate: r.isEstimate,
        activityId: r.activityId || null,
        achievedAt: new Date(r.achievedAt),
      })),
    });
  }

  return { stats, records };
}
