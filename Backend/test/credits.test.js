import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import User from '../models/User.js';
import {
  backfillCredits,
  chargeCredit,
  releaseCredit,
  releaseStaleCredits,
  reserveCredit,
  STALE_AFTER_MS,
} from '../services/credits.js';
import { startTestApp } from './helpers.js';

let api;
before(async () => {
  api = await startTestApp();
});
after(() => api.stop());

const balance = async (id) => (await User.findById(id)).credits;

test('many simultaneous reservations never overspend', async () => {
  const { id } = await api.createUser({ credits: 3 });
  const results = await Promise.all(Array.from({ length: 20 }, () => reserveCredit(id)));
  assert.equal(results.filter(Boolean).length, 3);
  assert.equal(await balance(id), 0);
});

test('releasing the same reservation repeatedly refunds it once', async () => {
  const { id } = await api.createUser({ credits: 1 });
  const reservation = await reserveCredit(id);
  const results = await Promise.all([1, 2, 3].map(() => releaseCredit(id, reservation.id)));
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(await releaseCredit(id, reservation.id), false);
  assert.equal(await balance(id), 1);
});

test('a charged credit cannot be refunded', async () => {
  const { id } = await api.createUser({ credits: 1 });
  const reservation = await reserveCredit(id);
  assert.equal(await chargeCredit(id, reservation.id), true);
  assert.equal(await releaseCredit(id, reservation.id), false);
  assert.equal(await balance(id), 0);
});

test('only abandoned reservations are refunded', async () => {
  const { id, token } = await api.createUser({ credits: 2 });
  const abandoned = await reserveCredit(id);
  await reserveCredit(id);
  await User.updateOne(
    { _id: id, 'reservations._id': abandoned.id },
    { $set: { 'reservations.$.createdAt': new Date(Date.now() - STALE_AFTER_MS - 1000) } }
  );

  await releaseStaleCredits(id);
  assert.equal(await balance(id), 1);

  const { body } = await api.call('/auth/me', { token });
  assert.equal(body.user.credits, 1);
});

test('accounts without a balance receive the starting credits', async () => {
  const { id, email } = await api.createUser();
  const other = await api.createUser({ credits: 0 });
  await User.collection.updateOne({ email }, { $unset: { credits: '' } });
  assert.equal((await User.collection.findOne({ email })).credits, undefined);
  await backfillCredits();
  assert.ok(await reserveCredit(id));
  assert.equal(await balance(other.id), 0);
});
