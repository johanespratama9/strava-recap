import axios from 'axios';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { decryptToken, encryptToken } from '../../utils/crypto.js';
import { AppError } from '../../middleware/errorHandler.js';

const STRAVA_OAUTH_URL = 'https://www.strava.com/oauth/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const STRAVA_DEAUTH_URL = 'https://www.strava.com/oauth/deauthorize';
const STRAVA_API_BASE = 'https://www.strava.com/api/v3';

export function isStravaConfigured() {
  return Boolean(env.strava.clientId && env.strava.clientSecret && env.strava.redirectUri);
}

export function buildStravaAuthorizeUrl({ state, includePrivate = false }) {
  if (!isStravaConfigured()) {
    throw new AppError(
      'Strava OAuth is not configured on this server. Set STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET.',
      503,
      'STRAVA_NOT_CONFIGURED'
    );
  }
  const scopes = includePrivate ? 'read,activity:read,activity:read_all' : 'read,activity:read';
  const params = new URLSearchParams({
    client_id: env.strava.clientId,
    redirect_uri: env.strava.redirectUri,
    response_type: 'code',
    approval_prompt: 'auto',
    scope: scopes,
    state,
  });
  return `${STRAVA_OAUTH_URL}?${params.toString()}`;
}

export async function exchangeAuthorizationCode(code) {
  const response = await axios.post(
    STRAVA_TOKEN_URL,
    {
      client_id: env.strava.clientId,
      client_secret: env.strava.clientSecret,
      code,
      grant_type: 'authorization_code',
    },
    { timeout: 15000 }
  );
  return response.data;
}

export async function refreshStravaAccessToken(refreshToken) {
  const response = await axios.post(
    STRAVA_TOKEN_URL,
    {
      client_id: env.strava.clientId,
      client_secret: env.strava.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    },
    { timeout: 15000 }
  );
  return response.data;
}

export async function deauthorizeStravaToken(accessToken) {
  await axios.post(
    STRAVA_DEAUTH_URL,
    new URLSearchParams({ access_token: accessToken }).toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 15000,
    }
  );
}

/**
 * Retrieves a valid Strava access token for a user, refreshing it automatically
 * if it expires within the next 5 minutes.
 */
export async function getValidStravaAccessToken(userId) {
  const account = await prisma.stravaAccount.findUnique({
    where: { userId },
  });

  if (!account) {
    throw new AppError('Strava account is not connected', 400, 'STRAVA_NOT_CONNECTED');
  }

  const nowPlusBuffer = new Date(Date.now() + 5 * 60 * 1000);
  if (account.expiresAt > nowPlusBuffer) {
    return decryptToken(account.accessTokenEncrypted);
  }

  const currentRefreshToken = decryptToken(account.refreshTokenEncrypted);
  const refreshed = await refreshStravaAccessToken(currentRefreshToken);

  await prisma.stravaAccount.update({
    where: { userId },
    data: {
      accessTokenEncrypted: encryptToken(refreshed.access_token),
      refreshTokenEncrypted: encryptToken(refreshed.refresh_token),
      expiresAt: new Date(refreshed.expires_at * 1000),
    },
  });

  return refreshed.access_token;
}

async function requestWithRetry(fn, maxRetries = 3) {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      const status = err?.response?.status;
      const isTransient = status === 429 || (status >= 500 && status < 600) || err.code === 'ECONNABORTED';
      if (!isTransient || attempt > maxRetries) {
        throw err;
      }
      const retryAfterHeader = err?.response?.headers?.['retry-after'];
      const delayMs = retryAfterHeader
        ? Math.min(parseInt(retryAfterHeader, 10) * 1000, 30000)
        : Math.min(1000 * Math.pow(2, attempt), 16000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

export async function fetchStravaAthlete(accessToken) {
  return requestWithRetry(async () => {
    const res = await axios.get(`${STRAVA_API_BASE}/athlete`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 15000,
    });
    return res.data;
  });
}

export async function fetchStravaActivitiesPage(accessToken, { page = 1, perPage = 100, after = undefined, before = undefined } = {}) {
  return requestWithRetry(async () => {
    const params = { page, per_page: perPage };
    if (after !== undefined) params.after = after;
    if (before !== undefined) params.before = before;

    const res = await axios.get(`${STRAVA_API_BASE}/athlete/activities`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      params,
      timeout: 20000,
    });
    return res.data;
  });
}
