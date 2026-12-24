import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { aiProvider } from '../services/aiProvider.js';

// Uses the real OpenAI client against a local stand-in for the OpenAI API
let server;
let respond;
const reply = (content) => (res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ choices: [{ message: { content } }] }));
};
const complete = () => aiProvider.complete({ system: 's', user: 'u' });

before(async () => {
  server = http.createServer((req, res) => respond(res)).listen(0);
  await once(server, 'listening');
  process.env.OPENAI_BASE_URL = `http://localhost:${server.address().port}/v1`;
  process.env.OPENAI_TIMEOUT_MS = '200';
});
after(() => {
  server.closeAllConnections();
  server.close();
});

test('a placeholder key is reported as not configured', async () => {
  process.env.OPENAI_API_KEY = 'your-openai-api-key';
  await assert.rejects(complete(), { status: 503, code: 'AI_NOT_CONFIGURED' });
  process.env.OPENAI_API_KEY = 'test-key';
});

test('returns the trimmed text', async () => {
  respond = reply('  hello \n');
  assert.equal(await complete(), 'hello');
});

test('a slow response becomes AI_TIMEOUT', async () => {
  respond = () => {};
  await assert.rejects(complete(), { status: 504, code: 'AI_TIMEOUT' });
});

test('a provider error becomes AI_UNAVAILABLE', async (t) => {
  t.mock.method(console, 'error', () => {});
  respond = (res) => {
    res.statusCode = 500;
    res.end('{}');
  };
  await assert.rejects(complete(), { status: 502, code: 'AI_UNAVAILABLE' });
});

test('an empty response becomes AI_EMPTY_RESPONSE', async () => {
  respond = reply('  ');
  await assert.rejects(complete(), { status: 502, code: 'AI_EMPTY_RESPONSE' });
});
