import express from 'express';
import cors from 'cors';
import type { HealthResponse } from '@shatoronj/shared';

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

  app.get('/api/health', (_req, res) => {
    const payload: HealthResponse = {
      status: 'ok',
      service: 'shatoronj-server',
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  return app;
}
