import { Chess, type PieceSymbol, type Square } from 'chess.js';

export type GameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient_material'
  | 'threefold_repetition'
  | 'fifty_move'
  | 'draw';

export interface GameStatus {
  over: boolean;
  result: '1-0' | '0-1' | '1/2-1/2' | null;
  reason: GameEndReason | null;
  winner: 'w' | 'b' | null;
}

export interface MoveRecord {
  ply: number;
  san: string;
  fen: string;
  from: Square;
  to: Square;
  color: 'w' | 'b';
  piece: PieceSymbol;
  captured?: PieceSymbol;
}

export function getGameStatus(chess: Chess): GameStatus {
  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'b' : 'w';
    return {
      over: true,
      result: winner === 'w' ? '1-0' : '0-1',
      reason: 'checkmate',
      winner,
    };
  }

  if (chess.isStalemate()) {
    return { over: true, result: '1/2-1/2', reason: 'stalemate', winner: null };
  }

  if (chess.isInsufficientMaterial()) {
    return { over: true, result: '1/2-1/2', reason: 'insufficient_material', winner: null };
  }

  if (chess.isThreefoldRepetition()) {
    return { over: true, result: '1/2-1/2', reason: 'threefold_repetition', winner: null };
  }

  if (chess.isDrawByFiftyMoves()) {
    return { over: true, result: '1/2-1/2', reason: 'fifty_move', winner: null };
  }

  if (chess.isDraw()) {
    return { over: true, result: '1/2-1/2', reason: 'draw', winner: null };
  }

  return { over: false, result: null, reason: null, winner: null };
}

const STARTING_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const PIECE_VALUES: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

const PIECE_ORDER: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];

export interface CapturedPiecesInfo {
  capturedByWhite: Exclude<PieceSymbol, 'k'>[];
  capturedByBlack: Exclude<PieceSymbol, 'k'>[];
  materialDiff: number;
}

export function computeCapturedPieces(fen: string): CapturedPiecesInfo {
  const chess = new Chess(fen);
  const board = chess.board();

  const whiteOnBoard: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  const blackOnBoard: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };

  for (const row of board) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      if (sq.color === 'w') {
        whiteOnBoard[sq.type]++;
      } else {
        blackOnBoard[sq.type]++;
      }
    }
  }

  const capturedByWhite: Exclude<PieceSymbol, 'k'>[] = [];
  const capturedByBlack: Exclude<PieceSymbol, 'k'>[] = [];
  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const type of PIECE_ORDER) {
    whiteMaterial += whiteOnBoard[type] * PIECE_VALUES[type];
    blackMaterial += blackOnBoard[type] * PIECE_VALUES[type];

    const missingBlack = Math.max(0, STARTING_COUNTS[type] - blackOnBoard[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(type);

    const missingWhite = Math.max(0, STARTING_COUNTS[type] - whiteOnBoard[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(type);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    materialDiff: whiteMaterial - blackMaterial,
  };
}
