import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';

import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

// Kept separate from server.js so tests can run the app without the real database
const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Writify backend is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/ai', aiRoutes);

// In production (for example on Render) the built React app is served from here too,
// so the site and the API share one URL. Locally the Vite dev server serves it instead.
const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../Frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^(?!\/api(\/|$)).*/, (req, res) => res.sendFile(path.join(frontendDist, 'index.html')));
}

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Express identifies error handlers by their four arguments
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({ message: status < 500 ? err.message : 'Internal server error' });
});

export default app;
