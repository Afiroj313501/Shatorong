import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import type {
  DrawResponsePayload,
  GameCreatePayload,
  GameJoinPayload,
  OnlineMovePayload,
} from '@shatoronj/shared';
import { prisma } from '../db.js';
import { gameManager, type PlayerIdentity } from '../services/gameManager.js';
import { verifyAccessToken } from '../utils/tokens.js';

interface SocketData {
  player: PlayerIdentity;
  joinedGames: Set<string>;
}

function roomName(gameId: string): string {
  return `game:${gameId}`;
}

export function initSocketServer(httpServer: HttpServer) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const auth = socket.handshake.auth as { token?: string; guestId?: string; guestName?: string };
    let player: PlayerIdentity = {
      id: `guest:${auth?.guestId || socket.id}`,
      name: auth?.guestName || 'Guest',
    };

    if (auth?.token) {
      try {
        const payload = verifyAccessToken(auth.token);
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, username: true },
        });
        if (user) {
          player = { id: user.id, name: user.username };
        }
      } catch {
        // Fallback to guest identity if token is expired or invalid
      }
    }

    (socket.data as SocketData).player = player;
    (socket.data as SocketData).joinedGames = new Set();
    next();
  });

  io.on('connection', (socket: Socket) => {
    const data = socket.data as SocketData;

    socket.on('game:create', (payload?: GameCreatePayload) => {
      const state = gameManager.createRoom(data.player, payload?.timeControl);
      void socket.join(roomName(state.gameId));
      data.joinedGames.add(state.gameId);
      socket.emit('game:created', state);
      socket.emit('game:state', state);
    });

    socket.on('game:join', (payload: GameJoinPayload) => {
      if (!payload?.gameId) {
        socket.emit('game:error', { message: 'Missing gameId', code: 'INVALID_PAYLOAD' });
        return;
      }

      const result = gameManager.joinRoom(payload.gameId, data.player);
      if (!result.ok) {
        socket.emit('game:error', { message: result.error, code: 'GAME_NOT_FOUND' });
        return;
      }

      void socket.join(roomName(payload.gameId));
      data.joinedGames.add(payload.gameId);
      io.to(roomName(payload.gameId)).emit('game:state', result.state);
    });

    socket.on('spectator:join', (payload: GameJoinPayload) => {
      if (!payload?.gameId) {
        socket.emit('game:error', { message: 'Missing gameId', code: 'INVALID_PAYLOAD' });
        return;
      }

      const result = gameManager.joinSpectator(payload.gameId, data.player.id);
      if (!result.ok) {
        socket.emit('game:error', { message: result.error, code: 'GAME_NOT_FOUND' });
        return;
      }

      void socket.join(roomName(payload.gameId));
      data.joinedGames.add(payload.gameId);
      io.to(roomName(payload.gameId)).emit('game:state', result.state);
    });

    socket.on('game:move', (payload: OnlineMovePayload) => {
      if (!payload?.gameId || !payload.from || !payload.to) {
        socket.emit('game:error', { message: 'Invalid move payload', code: 'INVALID_PAYLOAD' });
        return;
      }

      const result = gameManager.makeMove(payload.gameId, data.player.id, payload);
      if (!result.ok) {
        socket.emit('game:error', { message: result.error, code: result.code });
        return;
      }

      io.to(roomName(payload.gameId)).emit('game:state', result.state);
      if (result.state.status === 'finished') {
        io.to(roomName(payload.gameId)).emit('game:over', result.state);
      }
    });

    socket.on('game:resign', (payload: GameJoinPayload) => {
      if (!payload?.gameId) return;
      const result = gameManager.resign(payload.gameId, data.player.id);
      if (!result.ok) {
        socket.emit('game:error', { message: result.error, code: 'RESIGN_FAILED' });
        return;
      }
      io.to(roomName(payload.gameId)).emit('game:state', result.state);
      io.to(roomName(payload.gameId)).emit('game:over', result.state);
    });

    socket.on('game:draw-offer', (payload: GameJoinPayload) => {
      if (!payload?.gameId) return;
      const result = gameManager.offerDraw(payload.gameId, data.player.id);
      if (!result.ok) {
        socket.emit('game:error', { message: result.error, code: 'DRAW_OFFER_FAILED' });
        return;
      }
      io.to(roomName(payload.gameId)).emit('game:state', result.state);
    });

    socket.on('game:draw-response', (payload: DrawResponsePayload) => {
      if (!payload?.gameId) return;
      const result = gameManager.respondDraw(payload.gameId, data.player.id, payload.accept);
      if (!result.ok) {
        socket.emit('game:error', { message: result.error, code: 'DRAW_RESPONSE_FAILED' });
        return;
      }
      io.to(roomName(payload.gameId)).emit('game:state', result.state);
      if (result.state.status === 'finished') {
        io.to(roomName(payload.gameId)).emit('game:over', result.state);
      }
    });

    socket.on('disconnect', () => {
      for (const gameId of data.joinedGames) {
        const updated = gameManager.removeSpectator(gameId, data.player.id);
        if (updated) {
          io.to(roomName(gameId)).emit('game:state', updated);
        }

        const disconnectedState = gameManager.handlePlayerDisconnect(
          gameId,
          data.player.id,
          (forfeitedState) => {
            io.to(roomName(gameId)).emit('game:state', forfeitedState);
            io.to(roomName(gameId)).emit('game:over', forfeitedState);
          },
        );
        if (disconnectedState) {
          io.to(roomName(gameId)).emit('game:state', disconnectedState);
        }
      }
    });
  });

  const clockTimer = setInterval(() => {
    const { clocks, timedOut } = gameManager.tickClocks();
    for (const clock of clocks) {
      io.to(roomName(clock.gameId)).emit('game:clock', clock);
    }
    for (const state of timedOut) {
      io.to(roomName(state.gameId)).emit('game:state', state);
      io.to(roomName(state.gameId)).emit('game:over', state);
    }
  }, 1000);

  io.engine.on('close', () => {
    clearInterval(clockTimer);
  });

  return io;
}
