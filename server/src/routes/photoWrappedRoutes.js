import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  PHOTO_UPLOAD_DIR,
  deletePhotoWrapped,
  generatePhotoWrapped,
  getPhotoWrappedById,
  getPhotoWrappedImage,
  getYearStatistics,
  getYears,
  uploadPhoto,
} from '../controllers/photoWrappedController.js';

fs.mkdirSync(PHOTO_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIMES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, PHOTO_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIMES[file.mimetype] || '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES[file.mimetype]) {
      return cb(new AppError('Unsupported image format. Use JPG, PNG, or WebP.', 400, 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

const router = Router();

router.use(requireAuth);
router.get('/years', getYears);
router.get('/:year/statistics', getYearStatistics);
router.post('/upload', upload.single('photo'), uploadPhoto);
router.post('/generate', generatePhotoWrapped);
router.get('/image/:id', getPhotoWrappedImage);
router.get('/:id', getPhotoWrappedById);
router.delete('/:id', deletePhotoWrapped);

export default router;
