import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { isValidSignature, sign } from '../src/services/signature.js';

const SECRET = 'test_whsec_7f3a9c';
process.env.WEBHOOK_SECRET = SECRET;

const body = JSON.stringify({
  event_id: 'evt_5521',
  type: 'order.status_changed',
  order_id: 'BO-88213',
  status: 'dispatched',
  timestamp: '2026-12-03T04:12:55Z',
});

test('accepts a correct signature', () => {
  assert.equal(isValidSignature(Buffer.from(body), sign(body, SECRET), SECRET), true);
});

test('rejects a signature made with the wrong secret', () => {
  assert.equal(isValidSignature(Buffer.from(body), sign(body, 'wrong_secret'), SECRET), false);
});

test('rejects a body changed after signing', () => {
  const tampered = body.replace('dispatched', 'delivered');
  assert.equal(isValidSignature(Buffer.from(tampered), sign(body, SECRET), SECRET), false);
});

test('rejects a missing or malformed signature', () => {
  assert.equal(isValidSignature(Buffer.from(body), undefined, SECRET), false);
  assert.equal(isValidSignature(Buffer.from(body), 'not-hex', SECRET), false);
});

test('webhook endpoint returns 401 for a bad signature', async () => {
  const res = await request(app)
    .post('/api/webhooks/supplier')
    .set('Content-Type', 'application/json')
    .set('X-Brightline-Signature', sign(body, 'wrong_secret'))
    .send(body);

  assert.equal(res.status, 401);
});

test('webhook endpoint returns 401 when the signature header is missing', async () => {
  const res = await request(app)
    .post('/api/webhooks/supplier')
    .set('Content-Type', 'application/json')
    .send(body);

  assert.equal(res.status, 401);
});
