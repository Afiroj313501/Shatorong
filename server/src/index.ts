import 'dotenv/config';
import http from 'node:http';
import { createApp } from './app.js';
import { initSocketServer } from './socket/index.js';

const port = Number(process.env.PORT) || 4000;
const app = createApp();
const httpServer = http.createServer(app);
initSocketServer(httpServer);

httpServer.listen(port, () => {
  console.log(`[shatoronj-server] listening on http://localhost:${port}`);
});
