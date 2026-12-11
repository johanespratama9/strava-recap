import { Router } from 'express';
import {
  generateWrapped,
  getWrapped,
  getWrappedSlides,
} from '../controllers/wrappedController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/:year', getWrapped);
router.post('/:year/generate', generateWrapped);
router.get('/:year/slides', getWrappedSlides);

export default router;
