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
  clockRemainingMs: number;
}

export interface OnlineGameState {
  gameId: string;
  fen: string;
  turn: 'w' | 'b';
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
  drawOfferBy: 'w' | 'b' | null;
  disconnectedPlayer: 'w' | 'b' | null;
  moves: OnlineMoveRecord[];
  viewerCount: number;
}

export interface DrawResponsePayload {
  gameId: string;
  accept: boolean;
}

export interface QueueJoinPayload {
  timeControl: string;
  rated?: boolean;
}

export interface QueueStatusPayload {
  inQueue: boolean;
  timeControl?: string;
  rated?: boolean;
}

export interface ChatSendPayload {
  gameId: string;
  body: string;
}

export interface ChatMessageEvent {
  gameId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface GameCreatePayload {
  timeControl?: string;
}

export interface GameClockPayload {
  gameId: string;
  whiteTimeMs: number;
  blackTimeMs: number;
  turn: 'w' | 'b';
}

export interface GameJoinPayload {
  gameId: string;
}

export interface GameErrorPayload {
  message: string;
  code?: string;
}
