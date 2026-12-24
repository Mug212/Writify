// Must stay first: loads .env before any other module reads process.env
import 'dotenv/config';
import mongoose from 'mongoose';

import app from './app.js';
import { backfillCredits } from './services/credits.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not set. Add it to Backend/.env');
    }

    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('MongoDB connected successfully');
      await backfillCredits();
    } else {
      console.log('No MONGODB_URI provided; running without database connection');
    }

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
