import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function resolveSecret(name) {
  const value = process.env[name]?.trim();
  const isPlaceholder = !value || value.startsWith('change_this_');
  if (isProd && (isPlaceholder || value.length < 32)) {
    throw new Error(`${name} must be configured with at least 32 characters in production.`);
  }
  return !isPlaceholder ? value : crypto.randomBytes(32).toString('hex');
}

const tokenEncryptionKey = process.env.TOKEN_ENCRYPTION_KEY?.trim() || '';
if (isProd && (!tokenEncryptionKey || tokenEncryptionKey.startsWith('change_this_') || tokenEncryptionKey.length < 32)) {
  throw new Error('TOKEN_ENCRYPTION_KEY must be configured with at least 32 characters in production.');
}

export const env = {
  port: parseInt(process.env.PORT || '3010', 10),
  nodeEnv,
  isProd,
  databaseUrl: process.env.DATABASE_URL,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  apiUrl: (process.env.API_URL || 'http://localhost:3010/api').replace(/\/$/, ''),
  strava: {
    clientId: process.env.STRAVA_CLIENT_ID || '',
    clientSecret: process.env.STRAVA_CLIENT_SECRET || '',
    redirectUri: process.env.STRAVA_REDIRECT_URI || 'http://localhost:3010/api/auth/strava/callback',
    webhookVerifyToken: process.env.STRAVA_WEBHOOK_VERIFY_TOKEN || '',
  },
  sessionSecret: resolveSecret('SESSION_SECRET'),
  jwtSecret: resolveSecret('JWT_SECRET'),
  tokenEncryptionKey,
};
