import crypto from 'node:crypto';
import { Chess } from 'chess.js';
import type { OnlineGameState, OnlineMovePayload, OnlineMoveRecord } from '@shatoronj/shared';

interface RoomRecord {
  gameId: string;
  chess: Chess;
  whiteId: string | null;
  blackId: string | null;
  whiteName: string;
  blackName: string;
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

  createRoom(host: PlayerIdentity): OnlineGameState {
    const gameId = crypto.randomUUID();
    const room: RoomRecord = {
      gameId,
      chess: new Chess(),
      whiteId: host.id,
      blackId: null,
      whiteName: host.name,
      blackName: 'Waiting...',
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
    const timeSpentMs = Math.max(0, now - room.lastMoveAt);

    try {
      const move = room.chess.move({
        from: payload.from,
        to: payload.to,
        promotion: payload.promotion,
      });
      if (!move) {
        return { ok: false, error: 'Illegal move', code: 'ILLEGAL_MOVE' };
      }

      room.lastMoveAt = now;
      room.moves.push({
        ply: room.moves.length + 1,
        san: move.san,
        from: move.from,
        to: move.to,
        fenAfter: room.chess.fen(),
        timeSpentMs,
      });

      this.evaluateGameEnd(room);
      return { ok: true, state: this.toState(room) };
    } catch {
      return { ok: false, error: 'Illegal move', code: 'ILLEGAL_MOVE' };
    }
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
      status: room.status,
      result: room.result,
      terminationReason: room.terminationReason,
      moves: room.moves,
      viewerCount: room.spectators.size,
    };
  }
}

export const gameManager = new GameManager();
