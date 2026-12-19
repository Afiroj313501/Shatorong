import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { HealthResponse } from '@shatoronj/shared';
import { prisma } from './db.js';
import { authRouter } from './routes/auth.js';
import { friendsRouter } from './routes/friends.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { usersRouter } from './routes/users.js';

export function createApp() {
  const app = express();
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  app.use('/api/auth', authRouter);
  app.use('/api/friends', friendsRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/leaderboard', leaderboardRouter);

  app.get('/api/health', async (_req, res) => {
    let dbStatus: HealthResponse['db'] = 'unavailable';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'unavailable';
    }

    const payload: HealthResponse = {
      status: 'ok',
      service: 'shatoronj-server',
      db: dbStatus,
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  return app;
}
