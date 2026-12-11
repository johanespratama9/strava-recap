import {
  computeAnnualStats,
  computePersonalRecords,
  getUserYearActivities,
  recalculateYearlyData,
} from '../analytics/analyticsService.js';

export function determineAthletePersonality(stats, activities) {
  if (!activities || activities.length === 0) {
    return {
      label: 'The Ready Challenger',
      tagline: 'Your next big year starts with the first mile.',
      reason: 'No activities recorded for this year yet.',
      metrics: {},
    };
  }

  const total = stats.totalActivities;
  const weekendCount =
    (stats.weekdayDistribution[0]?.count || 0) + (stats.weekdayDistribution[6]?.count || 0);
  const weekendRatio = total > 0 ? weekendCount / total : 0;

  const avgElevationPerActivity = total > 0 ? stats.totalElevationGain / total : 0;
  const runDist = stats.activityDistribution.find((d) => d.type === 'Run');
  const runRatio = runDist && total > 0 ? runDist.count / total : 0;

  const runs = activities.filter((a) => (a.sportType || a.activityType || '').toLowerCase().includes('run'));
  const avgRunSpeedKmh =
    runs.length > 0
      ? runs.reduce((sum, r) => sum + Number(r.averageSpeed || 0) * 3.6, 0) / runs.length
      : 0;

  // Transparent metric-driven classification
  if (avgElevationPerActivity >= 250 || stats.totalElevationGain >= 10000) {
    return {
      label: 'The Mountain Seeker',
      tagline: 'Gravity is just a suggestion.',
      reason: `Averaged ${Math.round(avgElevationPerActivity)} m of elevation gain per activity (${stats.totalElevationGain.toLocaleString()} m total).`,
      metrics: {
        avgElevationPerActivity: Math.round(avgElevationPerActivity),
        totalElevationGain: stats.totalElevationGain,
      },
    };
  }

  if (stats.averageDistanceKm >= 12 || stats.totalDistanceKm >= 1500) {
    return {
      label: 'The Distance Chaser',
      tagline: 'Long roads and bigger horizons.',
      reason: `Averaged ${stats.averageDistanceKm} km per session across ${stats.totalDistanceKm.toLocaleString()} km total.`,
      metrics: {
        averageDistanceKm: stats.averageDistanceKm,
        totalDistanceKm: stats.totalDistanceKm,
      },
    };
  }

  if (avgRunSpeedKmh >= 12.0 && runs.length >= 10) {
    return {
      label: 'The Speed Hunter',
      tagline: 'Always chasing a faster split.',
      reason: `Maintained an average running speed of ${avgRunSpeedKmh.toFixed(1)} km/h across ${runs.length} runs.`,
      metrics: {
        avgRunSpeedKmh: Number(avgRunSpeedKmh.toFixed(1)),
        runCount: runs.length,
      },
    };
  }

  if (weekendRatio >= 0.45) {
    return {
      label: 'The Weekend Explorer',
      tagline: 'Saturday and Sunday belong to the outdoors.',
      reason: `${Math.round(weekendRatio * 100)}% of your ${total} activities happened on weekends.`,
      metrics: {
        weekendPercentage: Math.round(weekendRatio * 100),
      },
    };
  }

  if (runRatio >= 0.6 && stats.activeDays >= 40) {
    return {
      label: 'The Consistent Runner',
      tagline: 'Lacing up, week after week.',
      reason: `${Math.round(runRatio * 100)}% of your activities were runs across ${stats.activeDays} active days.`,
      metrics: {
        runPercentage: Math.round(runRatio * 100),
        activeDays: stats.activeDays,
      },
    };
  }

  return {
    label: 'The All-Round Mover',
    tagline: 'Versatile, active, and unstoppable.',
    reason: `Completed ${total} activities across ${stats.activityDistribution.length} sport ${stats.activityDistribution.length === 1 ? 'type' : 'types'}.`,
    metrics: {
      totalActivities: total,
      sportTypes: stats.activityDistribution.length,
    },
  };
}

export function buildWrappedSlides({ user, year, stats, records, personality }) {
  const avgPerWeek = stats.totalActivities > 0 ? Number((stats.totalActivities / 52).toFixed(1)) : 0;

  return [
    {
      id: 'intro',
      number: 1,
      theme: 'orange-dark',
      title: `YOUR ${year} IN MOTION`,
      subtitle: 'One year. Countless miles. Your story.',
      data: {
        year,
        athleteName: user.name,
        profilePicture: user.profilePicture,
      },
    },
    {
      id: 'distance',
      number: 2,
      theme: 'electric-blue',
      title: 'YOU WENT THE DISTANCE',
      subtitle: `Every kilometer logged in ${year}.`,
      data: {
        totalDistanceKm: stats.totalDistanceKm,
        averageDistanceKm: stats.averageDistanceKm,
      },
    },
    {
      id: 'activities',
      number: 3,
      theme: 'purple-violet',
      title: 'YOU NEVER STOPPED MOVING',
      subtitle: 'Consistency builds momentum.',
      data: {
        totalActivities: stats.totalActivities,
        activeDays: stats.activeDays,
        averagePerWeek: avgPerWeek,
      },
    },
    {
      id: 'moving-time',
      number: 4,
      theme: 'lime-emerald',
      title: 'TIME WELL SPENT',
      subtitle: 'Pure moving time — no pauses counted.',
      data: {
        totalMovingTimeSeconds: stats.totalMovingTimeSeconds,
        hours: Math.floor(stats.totalMovingTimeSeconds / 3600),
        minutes: Math.floor((stats.totalMovingTimeSeconds % 3600) / 60),
      },
    },
    {
      id: 'elevation',
      number: 5,
      theme: 'sunset-amber',
      title: 'YOU CLIMBED HIGHER',
      subtitle: 'Total vertical meters conquered.',
      data: {
        totalElevationGain: stats.totalElevationGain,
      },
    },
    {
      id: 'monthly',
      number: 6,
      theme: 'pink-magenta',
      title: 'YOUR YEAR IN MOTION',
      subtitle: 'Month-by-month rhythm.',
      data: {
        monthlyBreakdown: stats.monthlyBreakdown,
        mostActiveMonth: stats.mostActiveMonthDetail,
        highestDistanceMonth: stats.highestDistanceMonthDetail,
        lowestActivityMonth: stats.lowestActivityMonthDetail,
      },
    },
    {
      id: 'personality',
      number: 7,
      theme: 'orange-fire',
      title: 'YOUR ATHLETE PROFILE',
      subtitle: 'Defined by your real activity patterns.',
      data: personality,
    },
    {
      id: 'biggest-day',
      number: 8,
      theme: 'cobalt-cyan',
      title: 'ONE DAY. BIG MILEAGE.',
      subtitle: stats.longestActivity ? 'Your longest single session of the year.' : 'No single distance recorded yet.',
      data: {
        longestActivity: stats.longestActivity,
      },
    },
    {
      id: 'personal-records',
      number: 9,
      theme: 'gold-yellow',
      title: 'YOU BEAT YOUR OWN LIMITS',
      subtitle: 'Verified milestones from your synced activities.',
      data: {
        records: records.slice(0, 6),
        totalRecords: records.length,
      },
    },
    {
      id: 'breakdown',
      number: 10,
      theme: 'indigo-neon',
      title: 'MORE THAN ONE WAY TO MOVE',
      subtitle: 'How you mixed your training.',
      data: {
        distribution: stats.activityDistribution,
      },
    },
    {
      id: 'summary',
      number: 11,
      theme: 'strava-signature',
      title: `THAT WAS YOUR ${year}`,
      subtitle: 'Every Mile Has a Story.',
      data: {
        year,
        athleteName: user.name,
        profilePicture: user.profilePicture,
        totalActivities: stats.totalActivities,
        totalDistanceKm: stats.totalDistanceKm,
        totalMovingTimeSeconds: stats.totalMovingTimeSeconds,
        totalElevationGain: stats.totalElevationGain,
        activeDays: stats.activeDays,
        personalityLabel: personality.label,
        topSport: stats.activityDistribution[0]?.type || null,
      },
    },
  ];
}

export async function generateWrappedForUser(user, year, { forceRecalculate = false } = {}) {
  if (forceRecalculate) {
    await recalculateYearlyData(user.id, year);
  }
  const activities = await getUserYearActivities(user.id, year);
  const stats = computeAnnualStats(activities);
  const records = computePersonalRecords(activities);
  const personality = determineAthletePersonality(stats, activities);
  const slides = buildWrappedSlides({ user, year, stats, records, personality });

  return {
    year: Number(year),
    generatedAt: new Date().toISOString(),
    hasData: activities.length > 0,
    stats,
    records,
    personality,
    slides,
  };
}
