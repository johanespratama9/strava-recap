import axios from 'axios';
import { env } from '../src/config/env.js';

const STRAVA_PUSH_SUBSCRIPTION_URL = 'https://www.strava.com/api/v3/push_subscriptions';

async function main() {
  const { clientId, clientSecret, webhookVerifyToken } = env.strava;
  const callbackUrl = `${env.apiUrl}/webhooks/strava`;

  if (!clientId || !clientSecret || !webhookVerifyToken) {
    console.error('Missing STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, or STRAVA_WEBHOOK_VERIFY_TOKEN in server/.env');
    process.exit(1);
  }

  const listRes = await axios.get(STRAVA_PUSH_SUBSCRIPTION_URL, {
    params: { client_id: clientId, client_secret: clientSecret },
    timeout: 15000,
  });

  const existing = Array.isArray(listRes.data) ? listRes.data : [];
  if (existing.length > 0) {
    const match = existing.find((s) => s.callback_url === callbackUrl);
    if (match) {
      console.log(`Webhook subscription already active (id=${match.id}, callback_url=${match.callback_url})`);
      return;
    }
    console.log('Existing webhook subscription(s) found for a different URL:', existing);
    console.log('Delete old subscription first or update callback URL before creating a new one.');
    return;
  }

  const createRes = await axios.post(
    STRAVA_PUSH_SUBSCRIPTION_URL,
    new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      callback_url: callbackUrl,
      verify_token: webhookVerifyToken,
    }).toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 15000,
    }
  );

  console.log('Webhook subscription registered:', createRes.data);
}

main().catch((err) => {
  console.error('Webhook registration failed:', err?.response?.data || err.message);
  process.exit(1);
});
