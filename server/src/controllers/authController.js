import axios from 'axios';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import {
  buildStravaAuthorizeUrl,
  deauthorizeStravaToken,
  exchangeAuthorizationCode,
  getValidStravaAccessToken,
  isStravaConfigured,
} from '../services/strava/stravaClient.js';
import { encryptToken, signOAuthState, verifyOAuthState } from '../utils/crypto.js';
import { AUTH_COOKIE_NAME, getAuthCookieOptions, signAuthToken } from '../middleware/auth.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorHandler.js';

export function getAuthConfig(_req, res) {
  return sendSuccess(res, {
    stravaConfigured: isStravaConfigured(),
  });
}

export function redirectToStrava(req, res, next) {
  try {
    const includePrivate = req.query.private === 'true' || req.query.scope === 'all';
    const state = signOAuthState({ includePrivate });
    const url = buildStravaAuthorizeUrl({ state, includePrivate });
    return res.redirect(url);
  } catch (err) {
    next(err);
  }
}

export async function handleStravaCallback(req, res) {
  const { code, error, state, scope } = req.query;

  if (error) {
    const reason = encodeURIComponent(error === 'access_denied' ? 'access_denied' : 'oauth_failed');
    return res.redirect(`${env.clientUrl}/auth/callback?error=${reason}`);
  }

  const parsedState = verifyOAuthState(state);
  if (!parsedState || !code) {
    return res.redirect(`${env.clientUrl}/auth/callback?error=invalid_state`);
  }

  try {
    const tokenData = await exchangeAuthorizationCode(code);
    const athlete = tokenData.athlete;
    if (!athlete?.id) {
      return res.redirect(`${env.clientUrl}/auth/callback?error=missing_athlete`);
    }

    const athleteId = BigInt(athlete.id);
    const fullName = [athlete.firstname, athlete.lastname].filter(Boolean).join(' ').trim() || athlete.username || 'Strava Athlete';
    const profilePicture = athlete.profile || athlete.profile_medium || null;
    const grantedScopes = typeof scope === 'string' && scope.length > 0 ? scope : 'read,activity:read';

    const existingStrava = await prisma.stravaAccount.findUnique({
      where: { athleteId },
      include: { user: true },
    });

    let user;
    if (existingStrava) {
      user = await prisma.user.update({
        where: { id: existingStrava.userId },
        data: {
          name: fullName,
          profilePicture,
          stravaAccount: {
            update: {
              accessTokenEncrypted: encryptToken(tokenData.access_token),
              refreshTokenEncrypted: encryptToken(tokenData.refresh_token),
              expiresAt: new Date(tokenData.expires_at * 1000),
              scopes: grantedScopes,
            },
          },
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          name: fullName,
          profilePicture,
          stravaAccount: {
            create: {
              athleteId,
              accessTokenEncrypted: encryptToken(tokenData.access_token),
              refreshTokenEncrypted: encryptToken(tokenData.refresh_token),
              expiresAt: new Date(tokenData.expires_at * 1000),
              scopes: grantedScopes,
            },
          },
        },
      });
    }

    const sessionToken = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, sessionToken, getAuthCookieOptions());
    return res.redirect(`${env.clientUrl}/dashboard?connected=1`);
  } catch (err) {
    console.error('[STRAVA CALLBACK ERROR]', err?.response?.data || err?.message);
    return res.redirect(`${env.clientUrl}/auth/callback?error=token_exchange_failed`);
  }
}

export async function getMe(req, res) {
  return sendSuccess(res, { user: req.user });
}

export async function getAvatar(req, res) {
  const url = req.user?.profilePicture;
  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(404).end();
  }
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 10000,
    });
    const contentType = response.headers['content-type'] || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.send(Buffer.from(response.data));
  } catch {
    return res.status(404).end();
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  });
  return sendSuccess(res, null, 'Logged out successfully');
}

export async function disconnectStrava(req, res, next) {
  try {
    const userId = req.user.id;
    try {
      const accessToken = await getValidStravaAccessToken(userId);
      await deauthorizeStravaToken(accessToken);
    } catch (err) {
      // Proceed with local cleanup even if Strava token was already revoked remotely
      console.warn('[STRAVA DEAUTH WARNING]', err?.message);
    }

    // Delete user record so all Strava tokens, activities, summaries, and photos cascade-delete
    await prisma.user.deleteMany({
      where: { id: userId },
    });

    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      secure: env.isProd,
      sameSite: 'lax',
      path: '/',
    });

    return sendSuccess(res, null, 'Strava account disconnected');
  } catch (err) {
    console.error('[DISCONNECT ERROR]', err?.code || err?.name || 'Error', err?.message || '');
    next(new AppError('Failed to disconnect Strava', 500, 'DISCONNECT_FAILED'));
  }
}
