import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decryptToken,
  encryptToken,
  signOAuthState,
  verifyOAuthState,
} from '../src/utils/crypto.js';
import { signAuthToken } from '../src/middleware/auth.js';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

test('encryptToken and decryptToken round-trip OAuth tokens securely', () => {
  const original = 'strava_access_token_sample_987654321';
  const encrypted = encryptToken(original);
  assert.notEqual(encrypted, original);
  assert.equal(encrypted.split(':').length, 3);
  const decrypted = decryptToken(encrypted);
  assert.equal(decrypted, original);
});

test('signOAuthState and verifyOAuthState validate integrity and reject tampering', () => {
  const state = signOAuthState({ includePrivate: true });
  const verified = verifyOAuthState(state);
  assert.ok(verified);
  assert.equal(verified.includePrivate, true);

  const tampered = state.slice(0, -2) + 'xx';
  assert.equal(verifyOAuthState(tampered), null);
});

test('signAuthToken creates a verifiable JWT for the user', () => {
  const token = signAuthToken({ id: 42, name: 'Test Runner' });
  const decoded = jwt.verify(token, env.jwtSecret);
  assert.equal(decoded.sub, '42');
  assert.equal(decoded.name, 'Test Runner');
});
