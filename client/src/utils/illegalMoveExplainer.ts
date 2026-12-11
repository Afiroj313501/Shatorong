import { Chess, type Color, type Square } from 'chess.js';
import type { IllegalMoveReasonCode } from '@shatoronj/shared';

function squareCoords(sq: Square): { file: number; rank: number } {
  return {
    file: sq.charCodeAt(0) - 97,
    rank: Number(sq[1]) - 1,
  };
}

function toSquare(file: number, rank: number): Square {
  return `${String.fromCharCode(97 + file)}${rank + 1}` as Square;
}

function isRayBlocked(chess: Chess, from: Square, to: Square): boolean {
  const a = squareCoords(from);
  const b = squareCoords(to);
  const stepF = Math.sign(b.file - a.file);
  const stepR = Math.sign(b.rank - a.rank);

  let f = a.file + stepF;
  let r = a.rank + stepR;
  while (f !== b.file || r !== b.rank) {
    if (chess.get(toSquare(f, r))) {
      return true;
    }
    f += stepF;
    r += stepR;
  }
  return false;
}

function explainCastling(
  chess: Chess,
  color: Color,
  from: Square,
  to: Square,
): IllegalMoveReasonCode {
  if (chess.inCheck()) return 'CASTLE_IN_CHECK';

  const a = squareCoords(from);
  const b = squareCoords(to);
  const isKingside = b.file > a.file;
  const rights = chess.getCastlingRights(color);
  if (isKingside ? !rights.k : !rights.q) {
    return 'CASTLE_RIGHTS_LOST';
  }

  const rank = a.rank;
  const betweenFiles = isKingside ? [5, 6] : [1, 2, 3];
  for (const f of betweenFiles) {
    if (chess.get(toSquare(f, rank))) {
      return 'CASTLE_PATH_BLOCKED';
    }
  }

  const opp: Color = color === 'w' ? 'b' : 'w';
  const passFile = isKingside ? 5 : 3;
  if (chess.isAttacked(toSquare(passFile, rank), opp)) {
    return 'CASTLE_THROUGH_CHECK';
  }

  if (chess.isAttacked(to, opp)) {
    return 'CASTLE_INTO_CHECK';
  }

  return 'CASTLE_RIGHTS_LOST';
}

export function explainIllegalMove(
  fen: string,
  from: Square,
  to: Square,
): IllegalMoveReasonCode | null {
  if (from === to) return null;

  const chess = new Chess(fen);
  if (chess.isGameOver()) return 'GAME_OVER';

  const piece = chess.get(from);
  if (!piece) return 'NO_PIECE';

  const turn = chess.turn();
  if (piece.color !== turn) return 'NOT_YOUR_TURN';

  const legalMoves = chess.moves({ square: from, verbose: true });
  if (legalMoves.some((m) => m.to === to)) {
    return null;
  }

  const target = chess.get(to);
  if (target && target.color === piece.color) {
    return 'CANNOT_CAPTURE_OWN_PIECE';
  }

  const a = squareCoords(from);
  const b = squareCoords(to);
  const df = b.file - a.file;
  const dr = b.rank - a.rank;
  const absDf = Math.abs(df);
  const absDr = Math.abs(dr);
  const inCheck = chess.inCheck();

  switch (piece.type) {
    case 'k': {
      if (dr === 0 && absDf === 2) {
        return explainCastling(chess, piece.color, from, to);
      }
      if (absDf <= 1 && absDr <= 1) {
        return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
      }
      return 'KING_INVALID_MOVE';
    }
    case 'n': {
      if ((absDf === 1 && absDr === 2) || (absDf === 2 && absDr === 1)) {
        return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
      }
      return 'KNIGHT_INVALID_MOVE';
    }
    case 'r': {
      if (df !== 0 && dr !== 0) return 'ROOK_INVALID_MOVE';
      if (isRayBlocked(chess, from, to)) return 'PATH_BLOCKED';
      return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
    }
    case 'b': {
      if (absDf !== absDr) return 'BISHOP_INVALID_MOVE';
      if (isRayBlocked(chess, from, to)) return 'PATH_BLOCKED';
      return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
    }
    case 'q': {
      if (df !== 0 && dr !== 0 && absDf !== absDr) return 'QUEEN_INVALID_MOVE';
      if (isRayBlocked(chess, from, to)) return 'PATH_BLOCKED';
      return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
    }
    case 'p': {
      const dir = piece.color === 'w' ? 1 : -1;
      const startRank = piece.color === 'w' ? 1 : 6;
      if (df === 0 && dr === dir) {
        if (target) return 'PAWN_BLOCKED';
        return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
      }
      if (df === 0 && dr === 2 * dir && a.rank === startRank) {
        const mid = toSquare(a.file, a.rank + dir);
        if (chess.get(mid) || target) return 'PAWN_BLOCKED';
        return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
      }
      if (absDf === 1 && dr === dir) {
        if (!target) return 'PAWN_CAPTURE_EMPTY';
        return inCheck ? 'KING_IN_CHECK' : 'LEAVES_KING_IN_CHECK';
      }
      return 'PAWN_INVALID_MOVE';
    }
    default:
      return 'UNKNOWN_ILLEGAL_MOVE';
  }
}
