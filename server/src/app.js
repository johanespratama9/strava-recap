import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import activitiesRoutes from './routes/activitiesRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import wrappedRoutes from './routes/wrappedRoutes.js';
import photoWrappedRoutes from './routes/photoWrappedRoutes.js';
import systemRoutes from './routes/systemRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    if (req.method === 'TRACE' || req.method === 'TRACK') {
      return res.status(405).type('text/plain').send('Method Not Allowed');
    }
    next();
  });

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors({
      origin: env.isProd ? [env.clientUrl] : ['http://localhost:5173', 'http://127.0.0.1:5173', env.clientUrl],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(morgan(env.isProd ? 'combined' : 'dev'));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/activities', activitiesRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/wrapped', wrappedRoutes);
  app.use('/api/photo-wrapped', photoWrappedRoutes);
  app.use('/api', systemRoutes);

  // Serve built React frontend in production if present
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
