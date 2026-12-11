import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from './errorHandler.js';

export const AUTH_COOKIE_NAME = 'sw_session';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      name: user.name,
    },
    env.jwtSecret,
    { expiresIn: '14d' }
  );
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function requireAuth(req, _res, next) {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7);
    }

    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new AppError('Invalid or expired session', 401, 'INVALID_TOKEN');
    }

    const userId = parseInt(payload.sub, 10);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user session', 401, 'INVALID_TOKEN');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        profilePicture: true,
        createdAt: true,
        stravaAccount: {
          select: {
            id: true,
            athleteId: true,
            scopes: true,
            expiresAt: true,
            connectedAt: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User account not found', 401, 'USER_NOT_FOUND');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
