import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as createClient, type Socket } from 'socket.io-client';
import type { GameErrorPayload, OnlineGameState } from '@shatoronj/shared';
import { createApp } from '../src/app.js';
import { initSocketServer } from '../src/socket/index.js';

function waitForEvent<T>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve) => {
    socket.once(event, (payload: T) => resolve(payload));
  });
}

function waitForState(
  socket: Socket,
  predicate: (state: OnlineGameState) => boolean,
): Promise<OnlineGameState> {
  return new Promise((resolve) => {
    const handler = (state: OnlineGameState) => {
      if (predicate(state)) {
        socket.off('game:state', handler);
        resolve(state);
      }
    };
    socket.on('game:state', handler);
  });
}

describe('Socket.IO authoritative game server', () => {
  let httpServer: http.Server;
  let baseUrl: string;
  let whiteSocket: Socket;
  let blackSocket: Socket;

  beforeAll(async () => {
    const app = createApp();
    httpServer = http.createServer(app);
    initSocketServer(httpServer);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = httpServer.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    whiteSocket = createClient(baseUrl, {
      auth: { guestId: 'white-test-1', guestName: 'WhitePlayer' },
    });
    blackSocket = createClient(baseUrl, {
      auth: { guestId: 'black-test-2', guestName: 'BlackPlayer' },
    });

    await Promise.all([
      waitForEvent<void>(whiteSocket, 'connect'),
      waitForEvent<void>(blackSocket, 'connect'),
    ]);
  });

  afterAll(async () => {
    whiteSocket?.disconnect();
    blackSocket?.disconnect();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  it('creates a room, joins opponent, rejects illegal/out-of-turn moves, and detects checkmate', async () => {
    const createdPromise = waitForEvent<OnlineGameState>(whiteSocket, 'game:created');
    whiteSocket.emit('game:create');
    const created = await createdPromise;

    expect(created.status).toBe('waiting');
    expect(created.whiteName).toBe('WhitePlayer');

    const activePromise = waitForEvent<OnlineGameState>(blackSocket, 'game:state');
    blackSocket.emit('game:join', { gameId: created.gameId });
    const active = await activePromise;

    expect(active.status).toBe('active');
    expect(active.blackName).toBe('BlackPlayer');

    // Out-of-turn move by Black must be rejected
    const outOfTurnPromise = waitForEvent<GameErrorPayload>(blackSocket, 'game:error');
    blackSocket.emit('game:move', { gameId: created.gameId, from: 'e7', to: 'e5' });
    const outOfTurnErr = await outOfTurnPromise;
    expect(outOfTurnErr.code).toBe('NOT_YOUR_TURN');

    // Illegal move by White must be rejected
    const illegalPromise = waitForEvent<GameErrorPayload>(whiteSocket, 'game:error');
    whiteSocket.emit('game:move', { gameId: created.gameId, from: 'e2', to: 'e5' });
    const illegalErr = await illegalPromise;
    expect(illegalErr.code).toBe('ILLEGAL_MOVE');

    // Play Fool's Mate: 1. f3 e5 2. g4 Qh4#
    const move1 = waitForState(blackSocket, (s) => s.moves.length === 1);
    whiteSocket.emit('game:move', { gameId: created.gameId, from: 'f2', to: 'f3' });
    expect((await move1).moves.at(-1)?.san).toBe('f3');

    const move2 = waitForState(whiteSocket, (s) => s.moves.length === 2);
    blackSocket.emit('game:move', { gameId: created.gameId, from: 'e7', to: 'e5' });
    expect((await move2).moves.at(-1)?.san).toBe('e5');

    const move3 = waitForState(blackSocket, (s) => s.moves.length === 3);
    whiteSocket.emit('game:move', { gameId: created.gameId, from: 'g2', to: 'g4' });
    expect((await move3).moves.at(-1)?.san).toBe('g4');

    const gameOverPromise = waitForEvent<OnlineGameState>(whiteSocket, 'game:over');
    blackSocket.emit('game:move', { gameId: created.gameId, from: 'd8', to: 'h4' });
    const overState = await gameOverPromise;

    expect(overState.status).toBe('finished');
    expect(overState.result).toBe('0-1');
    expect(overState.terminationReason).toBe('checkmate');
  });

  it('supports resign and draw offers', async () => {
    const createdPromise = waitForEvent<OnlineGameState>(whiteSocket, 'game:created');
    whiteSocket.emit('game:create', { timeControl: '3+2' });
    const created = await createdPromise;

    const activePromise = waitForState(
      blackSocket,
      (s) => s.gameId === created.gameId && s.status === 'active',
    );
    blackSocket.emit('game:join', { gameId: created.gameId });
    await activePromise;

    // White offers draw, Black declines
    const offerPromise = waitForState(blackSocket, (s) => s.drawOfferBy === 'w');
    whiteSocket.emit('game:draw-offer', { gameId: created.gameId });
    expect((await offerPromise).drawOfferBy).toBe('w');

    const declinePromise = waitForState(whiteSocket, (s) => s.drawOfferBy === null);
    blackSocket.emit('game:draw-response', { gameId: created.gameId, accept: false });
    expect((await declinePromise).drawOfferBy).toBeNull();

    // Black resigns
    const resignOver = waitForEvent<OnlineGameState>(whiteSocket, 'game:over');
    blackSocket.emit('game:resign', { gameId: created.gameId });
    const resigned = await resignOver;
    expect(resigned.result).toBe('1-0');
    expect(resigned.terminationReason).toBe('resign');
  });
});
