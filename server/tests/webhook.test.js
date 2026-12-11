import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import { prisma } from '../src/config/prisma.js';
import { handleStravaWebhook, verifyStravaWebhook } from '../src/controllers/webhookController.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('verifyStravaWebhook returns challenge when mode and verify_token match', () => {
  const prevToken = env.strava.webhookVerifyToken;
  env.strava.webhookVerifyToken = 'test-verify-token';
  try {
    const req = {
      query: {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'test-verify-token',
        'hub.challenge': 'challenge-123',
      },
    };
    const res = createMockRes();
    verifyStravaWebhook(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { 'hub.challenge': 'challenge-123' });
  } finally {
    env.strava.webhookVerifyToken = prevToken;
  }
});

test('verifyStravaWebhook rejects invalid verify_token with 403', () => {
  const prevToken = env.strava.webhookVerifyToken;
  env.strava.webhookVerifyToken = 'test-verify-token';
  try {
    const req = {
      query: {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'wrong-token',
        'hub.challenge': 'challenge-123',
      },
    };
    const res = createMockRes();
    verifyStravaWebhook(req, res);
    assert.equal(res.statusCode, 403);
  } finally {
    env.strava.webhookVerifyToken = prevToken;
  }
});

test('handleStravaWebhook purges user data on athlete deauthorization event', async () => {
  const origFindUnique = prisma.stravaAccount.findUnique;
  const origDeleteMany = prisma.user.deleteMany;
  let deletedWhere = null;

  prisma.stravaAccount.findUnique = async () => ({ userId: 42 });
  prisma.user.deleteMany = async (args) => {
    deletedWhere = args.where;
    return { count: 1 };
  };

  try {
    const req = {
      body: {
        object_type: 'athlete',
        aspect_type: 'update',
        owner_id: 987654,
        updates: { authorized: 'false' },
      },
    };
    const res = createMockRes();
    await handleStravaWebhook(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body, 'EVENT_RECEIVED');
    assert.deepEqual(deletedWhere, { id: 42 });
  } finally {
    prisma.stravaAccount.findUnique = origFindUnique;
    prisma.user.deleteMany = origDeleteMany;
  }
});

test('handleStravaWebhook deletes activity on activity delete event', async () => {
  const origFindUnique = prisma.stravaAccount.findUnique;
  const origActivityDelete = prisma.activity.deleteMany;
  let deletedWhere = null;

  prisma.stravaAccount.findUnique = async () => ({ userId: 42 });
  prisma.activity.deleteMany = async (args) => {
    deletedWhere = args.where;
    return { count: 1 };
  };

  try {
    const req = {
      body: {
        object_type: 'activity',
        aspect_type: 'delete',
        object_id: 555666,
        owner_id: 987654,
      },
    };
    const res = createMockRes();
    await handleStravaWebhook(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body, 'EVENT_RECEIVED');
    assert.deepEqual(deletedWhere, { userId: 42, stravaActivityId: BigInt(555666) });
  } finally {
    prisma.stravaAccount.findUnique = origFindUnique;
    prisma.activity.deleteMany = origActivityDelete;
  }
});
