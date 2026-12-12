export interface OnlineMovePayload {
  gameId: string;
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface OnlineMoveRecord {
  ply: number;
  san: string;
  from: string;
  to: string;
  fenAfter: string;
  timeSpentMs: number;
}

export interface OnlineGameState {
  gameId: string;
  fen: string;
  turn: 'w' | 'b';
  whiteId: string | null;
  blackId: string | null;
  whiteName: string;
  blackName: string;
  status: 'waiting' | 'active' | 'finished';
  result: '1-0' | '0-1' | '1/2-1/2' | null;
  terminationReason: string | null;
  moves: OnlineMoveRecord[];
  viewerCount: number;
}

export interface GameJoinPayload {
  gameId: string;
}

export interface GameErrorPayload {
  message: string;
  code?: string;
}
