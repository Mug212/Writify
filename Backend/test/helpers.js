import { once } from 'node:events';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';

/** Starts the real app on a free port against an in-memory MongoDB. */
export const startTestApp = async () => {
  process.env.JWT_SECRET = 'test-secret';
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('writify-test'));
  await User.init();
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://localhost:${server.address().port}/api`;

  const call = async (path, { method = 'GET', body, token } = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };

  let count = 0;
  /** Registers a user, optionally with a specific balance. */
  const createUser = async ({ credits } = {}) => {
    const email = `user${++count}@example.com`;
    const { body } = await call('/auth/register', {
      method: 'POST',
      body: { name: 'Test', email, password: 'secret1' },
    });
    if (credits !== undefined) {
      await User.updateOne({ _id: body.user.id }, { credits });
    }
    return { id: body.user.id, token: body.token, email };
  };

  const stop = async () => {
    server.closeAllConnections();
    server.close();
    await mongoose.disconnect();
    await mongo.stop();
  };

  return { call, createUser, stop };
};
