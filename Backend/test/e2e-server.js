// Backend for the browser tests: in-memory database and a fake AI. Never use in production.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../app.js';
import { aiProvider, ProviderError } from '../services/aiProvider.js';

process.env.JWT_SECRET = 'e2e-secret';

aiProvider.complete = async ({ user }) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (user.includes('[timeout]')) {
    throw new ProviderError(504, 'AI_TIMEOUT', 'The request timed out. Try again.');
  }
  return 'This is a test summary.';
};

const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri('writify-e2e'));
app.listen(process.env.PORT || 5055, () => console.log('E2E backend ready'));
