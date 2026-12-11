import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  getAvailablePhotoWrappedYears,
  getPhotoWrappedYearStatistics,
} from '../services/photoWrapped/photoWrappedService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PHOTO_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/photo-wrapped');

const generateSchema = z.object({
  photoWrappedId: z.coerce.number().int().positive().optional(),
  year: z.coerce.number().int().min(2000).max(2100),
  layout: z.enum(['classic-collage', 'minimal-editorial', 'performance-focus']).default('classic-collage'),
  exportFormat: z.enum(['story', 'feed', 'square']).default('story'),
  customization: z.record(z.any()).optional(),
});

function serializePhotoWrapped(record) {
  return {
    id: record.id,
    year: record.year,
    imageUrl: `/api/photo-wrapped/image/${record.id}`,
    layout: record.layout,
    customization: record.customization || {},
    exportFormat: record.exportFormat,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export async function getYears(req, res, next) {
  try {
    const years = await getAvailablePhotoWrappedYears(req.user.id);
    return sendSuccess(res, { years });
  } catch (err) {
    next(err);
  }
}

export async function getYearStatistics(req, res, next) {
  try {
    const year = parseInt(req.params.year, 10);
    if (Number.isNaN(year) || year < 2000 || year > 2100) {
      throw new AppError('Invalid year parameter', 400, 'INVALID_YEAR');
    }
    const data = await getPhotoWrappedYearStatistics(req.user.id, year);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function uploadPhoto(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('Please upload a valid image file (JPG, PNG, or WebP, max 15 MB).', 400, 'MISSING_FILE');
    }

    const year = parseInt(req.body?.year || '2026', 10);
    const validYear = Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : 2026;

    const created = await prisma.photoWrapped.create({
      data: {
        userId: req.user.id,
        year: validYear,
        imagePath: req.file.filename,
        layout: 'classic-collage',
        exportFormat: 'story',
      },
    });

    return sendSuccess(res, serializePhotoWrapped(created), 'Photo uploaded', 201);
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    next(err);
  }
}

export async function generatePhotoWrapped(req, res, next) {
  try {
    const body = generateSchema.parse(req.body);
    let poster = null;

    if (body.photoWrappedId) {
      const existing = await prisma.photoWrapped.findFirst({
        where: { id: body.photoWrappedId, userId: req.user.id },
      });
      if (!existing) {
        throw new AppError('Photo Wrapped entry not found', 404, 'NOT_FOUND');
      }
      poster = await prisma.photoWrapped.update({
        where: { id: existing.id },
        data: {
          year: body.year,
          layout: body.layout,
          exportFormat: body.exportFormat,
          customization: body.customization ?? existing.customization,
        },
      });
    }

    const statistics = await getPhotoWrappedYearStatistics(req.user.id, body.year);
    return sendSuccess(res, {
      poster: poster ? serializePhotoWrapped(poster) : null,
      ...statistics,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPhotoWrappedById(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid ID', 400, 'INVALID_ID');
    }
    const record = await prisma.photoWrapped.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!record) {
      throw new AppError('Photo Wrapped not found', 404, 'NOT_FOUND');
    }
    const statistics = await getPhotoWrappedYearStatistics(req.user.id, record.year);
    return sendSuccess(res, {
      poster: serializePhotoWrapped(record),
      ...statistics,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPhotoWrappedImage(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid ID', 400, 'INVALID_ID');
    }
    const record = await prisma.photoWrapped.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!record) {
      throw new AppError('Image not found', 404, 'NOT_FOUND');
    }

    const safeName = path.basename(record.imagePath);
    const fullPath = path.join(PHOTO_UPLOAD_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      throw new AppError('Image file missing on server', 404, 'FILE_MISSING');
    }

    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.sendFile(fullPath);
  } catch (err) {
    next(err);
  }
}

export async function deletePhotoWrapped(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid ID', 400, 'INVALID_ID');
    }
    const record = await prisma.photoWrapped.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!record) {
      throw new AppError('Photo Wrapped not found', 404, 'NOT_FOUND');
    }

    const safeName = path.basename(record.imagePath);
    const fullPath = path.join(PHOTO_UPLOAD_DIR, safeName);

    await prisma.photoWrapped.delete({ where: { id: record.id } });
    if (fs.existsSync(fullPath)) {
      fs.unlink(fullPath, () => {});
    }

    return sendSuccess(res, null, 'Photo Wrapped deleted');
  } catch (err) {
    next(err);
  }
}
