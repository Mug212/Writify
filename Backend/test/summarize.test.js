import assert from 'node:assert/strict';
import { after, afterEach, before, mock, test } from 'node:test';
import User from '../models/User.js';
import { aiProvider, ProviderError } from '../services/aiProvider.js';
import { startTestApp } from './helpers.js';

let api;
before(async () => {
  api = await startTestApp();
});
after(() => api.stop());
afterEach(() => mock.restoreAll());

const mockAi = (implementation) => mock.method(aiProvider, 'complete', implementation);
const summarize = (token, text) =>
  api.call('/ai/summarize', { method: 'POST', token, body: { text } });
const account = async (id) => {
  const { credits, reservations } = await User.findById(id);
  return { credits, pending: reservations.length };
};

test('valid text returns a summary and costs one credit', async () => {
  const user = await api.createUser();
  const ai = mockAi(async () => 'Short summary.');

  const { status, body } = await summarize(user.token, '  Some long text.  ');

  assert.equal(status, 200);
  assert.equal(body.summary, 'Short summary.');
  assert.equal(body.credits, 9);
  assert.ok(body.requestId);
  assert.equal(ai.mock.calls[0].arguments[0].user, 'Some long text.');
  assert.deepEqual(await account(user.id), { credits: 9, pending: 0 });
});

for (const [name, text, code] of [
  ['blank', '   \n ', 'TEXT_REQUIRED'],
  ['missing', undefined, 'TEXT_REQUIRED'],
  ['non-string', { $ne: null }, 'TEXT_REQUIRED'],
  ['too long', 'a'.repeat(10_001), 'TEXT_TOO_LONG'],
]) {
  test(`${name} text returns 400 and costs nothing`, async () => {
    const user = await api.createUser();
    const ai = mockAi(async () => 'unused');

    const { status, body } = await summarize(user.token, text);

    assert.equal(status, 400);
    assert.equal(body.code, code);
    assert.equal(ai.mock.callCount(), 0);
    assert.deepEqual(await account(user.id), { credits: 10, pending: 0 });
  });
}

test('text at the length limit is accepted', async () => {
  const user = await api.createUser();
  mockAi(async () => 'ok');
  assert.equal((await summarize(user.token, 'a'.repeat(10_000))).status, 200);
});

test('a missing or invalid session returns 401 without calling the AI', async () => {
  const ai = mockAi(async () => 'unused');
  for (const token of [undefined, 'not-a-token']) {
    const { status, body } = await summarize(token, 'Hello');
    assert.equal(status, 401);
    assert.equal(body.code, 'UNAUTHENTICATED');
  }
  assert.equal(ai.mock.callCount(), 0);
});

test('an AI timeout returns 504 and gives the credit back', async () => {
  const user = await api.createUser();
  let duringCall;
  mockAi(async () => {
    duringCall = await account(user.id);
    throw new ProviderError(504, 'AI_TIMEOUT', 'The request timed out. Try again.');
  });

  const { status, body } = await summarize(user.token, 'Hello');

  assert.equal(status, 504);
  assert.equal(body.code, 'AI_TIMEOUT');
  assert.deepEqual(duringCall, { credits: 9, pending: 1 });
  assert.deepEqual(await account(user.id), { credits: 10, pending: 0 });
});

test('an unexpected error returns 500, hides details and gives the credit back', async (t) => {
  t.mock.method(console, 'error', () => {});
  const user = await api.createUser();
  mockAi(async () => {
    throw new Error('internal detail');
  });

  const { status, body } = await summarize(user.token, 'Hello');

  assert.equal(status, 500);
  assert.ok(!JSON.stringify(body).includes('internal detail'));
  assert.deepEqual(await account(user.id), { credits: 10, pending: 0 });
});

test('no credits returns 402 without calling the AI', async () => {
  const user = await api.createUser({ credits: 0 });
  const ai = mockAi(async () => 'unused');

  const { status, body } = await summarize(user.token, 'Hello');

  assert.equal(status, 402);
  assert.equal(body.code, 'INSUFFICIENT_CREDITS');
  assert.equal(ai.mock.callCount(), 0);
});

test('two simultaneous requests cannot both spend the last credit', async () => {
  const user = await api.createUser({ credits: 1 });
  // Slow enough that both requests are in progress together
  const ai = mockAi(() => new Promise((resolve) => setTimeout(resolve, 200, 'ok')));

  const results = await Promise.all([
    summarize(user.token, 'First'),
    summarize(user.token, 'Second'),
  ]);

  assert.deepEqual(results.map((result) => result.status).sort(), [200, 402]);
  assert.equal(ai.mock.callCount(), 1);
  assert.deepEqual(await account(user.id), { credits: 0, pending: 0 });
});

test('logs the outcome without the text or the token', async (t) => {
  const user = await api.createUser();
  mockAi(async () => 'SECRET-SUMMARY');
  const log = t.mock.method(console, 'log', () => {});

  const { body } = await summarize(user.token, 'SECRET-TEXT');
  await new Promise((resolve) => setTimeout(resolve, 50));

  const lines = log.mock.calls.map((call) => String(call.arguments[0]));
  const entry = JSON.parse(lines.find((line) => line.includes(body.requestId)));
  assert.equal(entry.outcome, 'OK');
  assert.equal(entry.status, 200);
  assert.equal(typeof entry.ms, 'number');
  assert.ok(!lines.join().includes('SECRET'));
  assert.ok(!lines.join().includes(user.token));
});
