import crypto from 'node:crypto';
import { Chess } from 'chess.js';
import {
  parseTimeControl,
  type GameClockPayload,
  type OnlineGameState,
  type OnlineMovePayload,
  type OnlineMoveRecord,
} from '@shatoronj/shared';

interface RoomRecord {
  gameId: string;
  chess: Chess;
  whiteId: string | null;
  blackId: string | null;
  whiteName: string;
  blackName: string;
  timeControl: string;
  whiteTimeMs: number;
  blackTimeMs: number;
  incrementMs: number;
  status: 'waiting' | 'active' | 'finished';
  result: '1-0' | '0-1' | '1/2-1/2' | null;
  terminationReason: string | null;
  moves: OnlineMoveRecord[];
  spectators: Set<string>;
  lastMoveAt: number;
}

export interface PlayerIdentity {
  id: string;
  name: string;
}

export class GameManager {
  private rooms = new Map<string, RoomRecord>();

  createRoom(host: PlayerIdentity, timeControlSpec?: string): OnlineGameState {
    const tc = parseTimeControl(timeControlSpec);
    const gameId = crypto.randomUUID();
    const room: RoomRecord = {
      gameId,
      chess: new Chess(),
      whiteId: host.id,
      blackId: null,
      whiteName: host.name,
      blackName: 'Waiting...',
      timeControl: tc.id,
      whiteTimeMs: tc.baseMs,
      blackTimeMs: tc.baseMs,
      incrementMs: tc.incrementMs,
      status: 'waiting',
      result: null,
      terminationReason: null,
      moves: [],
      spectators: new Set(),
      lastMoveAt: Date.now(),
    };
    this.rooms.set(gameId, room);
    return this.toState(room);
  }

  joinRoom(
    gameId: string,
    player: PlayerIdentity,
  ):
    | { ok: true; state: OnlineGameState; role: 'w' | 'b' | 'spectator' }
    | { ok: false; error: string } {
    const room = this.rooms.get(gameId);
    if (!room) {
      return { ok: false, error: 'Game not found' };
    }

    if (room.whiteId === player.id) {
      return { ok: true, state: this.toState(room), role: 'w' };
    }

    if (room.blackId === player.id) {
      return { ok: true, state: this.toState(room), role: 'b' };
    }

    if (room.status === 'waiting' && room.blackId === null) {
      room.blackId = player.id;
      room.blackName = player.name;
      room.status = 'active';
      room.lastMoveAt = Date.now();
      return { ok: true, state: this.toState(room), role: 'b' };
    }

    room.spectators.add(player.id);
    return { ok: true, state: this.toState(room), role: 'spectator' };
  }

  joinSpectator(
    gameId: string,
    viewerId: string,
  ): { ok: true; state: OnlineGameState } | { ok: false; error: string } {
    const room = this.rooms.get(gameId);
    if (!room) {
      return { ok: false, error: 'Game not found' };
    }
    if (viewerId !== room.whiteId && viewerId !== room.blackId) {
      room.spectators.add(viewerId);
    }
    return { ok: true, state: this.toState(room) };
  }

  removeSpectator(gameId: string, viewerId: string): OnlineGameState | null {
    const room = this.rooms.get(gameId);
    if (!room) return null;
    room.spectators.delete(viewerId);
    return this.toState(room);
  }

  makeMove(
    gameId: string,
    playerId: string,
    payload: OnlineMovePayload,
  ): { ok: true; state: OnlineGameState } | { ok: false; error: string; code: string } {
    const room = this.rooms.get(gameId);
    if (!room) {
      return { ok: false, error: 'Game not found', code: 'GAME_NOT_FOUND' };
    }

    if (room.status !== 'active') {
      return { ok: false, error: 'Game is not active', code: 'GAME_NOT_ACTIVE' };
    }

    const turn = room.chess.turn();
    const expectedPlayerId = turn === 'w' ? room.whiteId : room.blackId;
    if (playerId !== expectedPlayerId) {
      return { ok: false, error: 'Not your turn', code: 'NOT_YOUR_TURN' };
    }

    const now = Date.now();
    const timeSpentMs = room.moves.length >= 1 ? Math.max(0, now - room.lastMoveAt) : 0;

    if (room.moves.length >= 1) {
      if (turn === 'w') {
        room.whiteTimeMs = Math.max(0, room.whiteTimeMs - timeSpentMs);
        if (room.whiteTimeMs === 0) {
          this.flagPlayer(room, 'w');
          return { ok: false, error: 'Time expired', code: 'TIME_EXPIRED' };
        }
      } else {
        room.blackTimeMs = Math.max(0, room.blackTimeMs - timeSpentMs);
        if (room.blackTimeMs === 0) {
          this.flagPlayer(room, 'b');
          return { ok: false, error: 'Time expired', code: 'TIME_EXPIRED' };
        }
      }
    }

    try {
      const move = room.chess.move({
        from: payload.from,
        to: payload.to,
        promotion: payload.promotion,
      });
      if (!move) {
        return { ok: false, error: 'Illegal move', code: 'ILLEGAL_MOVE' };
      }

      if (turn === 'w') {
        room.whiteTimeMs += room.incrementMs;
      } else {
        room.blackTimeMs += room.incrementMs;
      }

      const clockRemainingMs = turn === 'w' ? room.whiteTimeMs : room.blackTimeMs;
      room.lastMoveAt = now;
      room.moves.push({
        ply: room.moves.length + 1,
        san: move.san,
        from: move.from,
        to: move.to,
        fenAfter: room.chess.fen(),
        timeSpentMs,
        clockRemainingMs,
      });

      this.evaluateGameEnd(room);
      return { ok: true, state: this.toState(room) };
    } catch {
      return { ok: false, error: 'Illegal move', code: 'ILLEGAL_MOVE' };
    }
  }

  tickClocks(now = Date.now()): { clocks: GameClockPayload[]; timedOut: OnlineGameState[] } {
    const clocks: GameClockPayload[] = [];
    const timedOut: OnlineGameState[] = [];

    for (const room of this.rooms.values()) {
      if (room.status !== 'active' || room.moves.length < 1) continue;

      const elapsed = Math.max(0, now - room.lastMoveAt);
      const turn = room.chess.turn();
      const whiteTimeMs = turn === 'w' ? Math.max(0, room.whiteTimeMs - elapsed) : room.whiteTimeMs;
      const blackTimeMs = turn === 'b' ? Math.max(0, room.blackTimeMs - elapsed) : room.blackTimeMs;

      if ((turn === 'w' && whiteTimeMs === 0) || (turn === 'b' && blackTimeMs === 0)) {
        room.whiteTimeMs = whiteTimeMs;
        room.blackTimeMs = blackTimeMs;
        this.flagPlayer(room, turn);
        timedOut.push(this.toState(room));
      } else {
        clocks.push({
          gameId: room.gameId,
          whiteTimeMs,
          blackTimeMs,
          turn,
        });
      }
    }

    return { clocks, timedOut };
  }

  private flagPlayer(room: RoomRecord, flaggedColor: 'w' | 'b') {
    room.status = 'finished';
    room.terminationReason = 'timeout';
    room.result = flaggedColor === 'w' ? '0-1' : '1-0';
  }

  getState(gameId: string): OnlineGameState | null {
    const room = this.rooms.get(gameId);
    return room ? this.toState(room) : null;
  }

  private evaluateGameEnd(room: RoomRecord) {
    const chess = room.chess;
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? '0-1' : '1-0';
      room.status = 'finished';
      room.result = winner;
      room.terminationReason = 'checkmate';
      return;
    }

    if (chess.isStalemate()) {
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.terminationReason = 'stalemate';
      return;
    }

    if (chess.isInsufficientMaterial()) {
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.terminationReason = 'insufficient_material';
      return;
    }

    if (chess.isThreefoldRepetition()) {
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.terminationReason = 'threefold_repetition';
      return;
    }

    if (chess.isDrawByFiftyMoves()) {
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.terminationReason = 'fifty_move';
      return;
    }

    if (chess.isDraw()) {
      room.status = 'finished';
      room.result = '1/2-1/2';
      room.terminationReason = 'draw';
    }
  }

  private toState(room: RoomRecord): OnlineGameState {
    return {
      gameId: room.gameId,
      fen: room.chess.fen(),
      turn: room.chess.turn(),
      whiteId: room.whiteId,
      blackId: room.blackId,
      whiteName: room.whiteName,
      blackName: room.blackName,
      timeControl: room.timeControl,
      whiteTimeMs: room.whiteTimeMs,
      blackTimeMs: room.blackTimeMs,
      incrementMs: room.incrementMs,
      status: room.status,
      result: room.result,
      terminationReason: room.terminationReason,
      moves: room.moves,
      viewerCount: room.spectators.size,
    };
  }
}

export const gameManager = new GameManager();
