import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorHandler.js';
import { getLatestSyncStatus, syncUserActivities } from '../services/sync/syncService.js';
import { computeAnnualStats, getUserYearActivities, getYearBounds, normalizeSportType } from '../services/analytics/analyticsService.js';
import { activitiesToCsv, activitiesToJson } from '../utils/activityExport.js';

const activityFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  type: z.string().trim().max(40).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  sortBy: z.enum(['startDateLocal', 'distance', 'movingTime', 'totalElevationGain']).default('startDateLocal'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const listQuerySchema = activityFilterSchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const exportQuerySchema = activityFilterSchema.extend({
  format: z.enum(['csv', 'json']).default('csv'),
});

const activityListSelect = {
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
  calories: true,
  startDateLocal: true,
  timezone: true,
  achievementCount: true,
  kudosCount: true,
};

function buildActivityWhere(userId, query) {
  const where = { userId };

  if (query.search) {
    where.name = { contains: query.search };
  }

  if (query.year) {
    const { start, end } = getYearBounds(query.year);
    where.startDateLocal = { gte: start, lte: end };
  }

  if (query.from || query.to) {
    where.startDateLocal = {
      ...(where.startDateLocal || {}),
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
    };
  }

  return where;
}

export async function listActivities(req, res, next) {
  try {
    const query = listQuerySchema.parse(req.query);
    const where = buildActivityWhere(req.user.id, query);

    if (query.type && query.type !== 'All') {
      const allMatching = await prisma.activity.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        select: activityListSelect,
      });
      const filtered = allMatching.filter(
        (a) => normalizeSportType(a.sportType, a.activityType) === query.type
      );
      const total = filtered.length;
      const startIdx = (query.page - 1) * query.limit;
      const items = filtered.slice(startIdx, startIdx + query.limit);

      return sendSuccess(res, items, 'Activities retrieved', 200, {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      });
    }

    const [total, items] = await Promise.all([
      prisma.activity.count({ where }),
      prisma.activity.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: activityListSelect,
      }),
    ]);

    return sendSuccess(res, items, 'Activities retrieved', 200, {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportActivities(req, res, next) {
  try {
    const query = exportQuerySchema.parse(req.query);
    const where = buildActivityWhere(req.user.id, query);

    const rows = await prisma.activity.findMany({
      where,
      orderBy: { [query.sortBy]: query.sortOrder },
      select: activityListSelect,
    });

    const filtered =
      query.type && query.type !== 'All'
        ? rows.filter((a) => normalizeSportType(a.sportType, a.activityType) === query.type)
        : rows;

    const yearSuffix = query.year ? `-${query.year}` : '';
    const filename = `strava-activities${yearSuffix}.${query.format}`;

    if (query.format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(activitiesToJson(filtered));
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(activitiesToCsv(filtered));
  } catch (err) {
    next(err);
  }
}

export async function getActivityById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid activity ID', 400, 'INVALID_ID');
    }

    const activity = await prisma.activity.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!activity) {
      throw new AppError('Activity not found', 404, 'ACTIVITY_NOT_FOUND');
    }

    return sendSuccess(res, activity);
  } catch (err) {
    next(err);
  }
}

export async function triggerActivitySync(req, res, next) {
  try {
    const fullSync = req.body?.fullSync === true;
    const year = parseInt(req.body?.year || '2026', 10);
    const result = await syncUserActivities(req.user.id, { fullSync, year });
    return sendSuccess(res, result, 'Activities synchronized successfully');
  } catch (err) {
    next(err);
  }
}

export async function getSyncStatus(req, res, next) {
  try {
    const status = await getLatestSyncStatus(req.user.id);
    return sendSuccess(res, status);
  } catch (err) {
    next(err);
  }
}

export async function getActivityStats(req, res, next) {
  try {
    const year = parseInt(req.query.year || '2026', 10);
    const activities = await getUserYearActivities(req.user.id, year);
    const stats = computeAnnualStats(activities);
    return sendSuccess(res, { year, ...stats });
  } catch (err) {
    next(err);
  }
}
