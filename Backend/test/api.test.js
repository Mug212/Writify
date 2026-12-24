import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestApp } from './helpers.js';

let api;
before(async () => {
  api = await startTestApp();
});
after(() => api.stop());

const post = (path, body, token) => api.call(path, { method: 'POST', body, token });

test('register validates input and rejects duplicate emails', async () => {
  const user = { name: 'A', email: 'A@example.com', password: 'secret1' };
  assert.equal((await post('/auth/register', { ...user, password: '123' })).status, 400);
  const created = await post('/auth/register', user);
  assert.equal(created.status, 201);
  assert.equal(created.body.user.credits, 10);
  assert.equal((await post('/auth/register', { ...user, email: 'a@EXAMPLE.com' })).status, 400);
});

test('simultaneous sign-ups with one email create one account', async () => {
  const user = { name: 'R', email: 'race@example.com', password: 'secret1' };
  const results = await Promise.all([1, 2, 3].map(() => post('/auth/register', user)));
  assert.deepEqual(results.map((result) => result.status).sort(), [201, 400, 400]);
});

test('login checks the password and rejects query operators', async () => {
  const { email } = await api.createUser();
  const login = (body) => post('/auth/login', body);
  assert.equal((await login({ email: ` ${email.toUpperCase()}`, password: 'secret1' })).status, 200);
  assert.equal((await login({ email, password: 'wrong-password' })).status, 401);
  assert.equal((await login({ email: { $ne: null }, password: 'secret1' })).status, 400);
  assert.equal((await login('{bad json')).status, 400);
});

test('documents can be created, read, updated and deleted', async () => {
  const { token } = await api.createUser();
  const created = await post('/documents', { title: 'T' }, token);
  assert.equal(created.status, 201);
  const path = `/documents/${created.body._id}`;
  assert.equal((await api.call(path, { method: 'PUT', token, body: { title: 'U' } })).body.title, 'U');
  assert.equal((await api.call('/documents', { token })).body.length, 1);
  assert.equal((await api.call(path, { method: 'DELETE', token })).status, 200);
  assert.equal((await api.call(path, { token })).status, 404);
});

test('documents are private and validated', async () => {
  const owner = await api.createUser();
  const other = await api.createUser();
  const { body } = await post('/documents', { title: 'T' }, owner.token);
  assert.equal((await api.call(`/documents/${body._id}`, { token: other.token })).status, 404);
  assert.equal((await api.call('/documents/not-an-id', { token: owner.token })).status, 404);
  assert.equal((await api.call('/documents')).status, 401);
  assert.equal((await post('/documents', { title: 'T', status: 'nope' }, owner.token)).status, 400);
});
