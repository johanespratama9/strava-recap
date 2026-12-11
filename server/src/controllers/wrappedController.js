import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateWrappedForUser } from '../services/wrapped/wrappedService.js';

function parseYearParam(rawYear) {
  const year = parseInt(rawYear, 10);
  if (Number.isNaN(year) || year < 2000 || year > 2100) {
    throw new AppError('Invalid year parameter', 400, 'INVALID_YEAR');
  }
  return year;
}

export async function getWrapped(req, res, next) {
  try {
    const year = parseYearParam(req.params.year);
    const wrapped = await generateWrappedForUser(req.user, year);
    return sendSuccess(res, wrapped);
  } catch (err) {
    next(err);
  }
}

export async function generateWrapped(req, res, next) {
  try {
    const year = parseYearParam(req.params.year);
    const wrapped = await generateWrappedForUser(req.user, year, { forceRecalculate: true });
    return sendSuccess(res, wrapped, `Wrapped ${year} generated`);
  } catch (err) {
    next(err);
  }
}

export async function getWrappedSlides(req, res, next) {
  try {
    const year = parseYearParam(req.params.year);
    const wrapped = await generateWrappedForUser(req.user, year);
    return sendSuccess(res, {
      year,
      hasData: wrapped.hasData,
      slides: wrapped.slides,
    });
  } catch (err) {
    next(err);
  }
}
