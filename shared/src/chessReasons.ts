export type IllegalMoveReasonCode =
  | 'NO_PIECE'
  | 'NOT_YOUR_TURN'
  | 'CANNOT_CAPTURE_OWN_PIECE'
  | 'KING_IN_CHECK'
  | 'LEAVES_KING_IN_CHECK'
  | 'KING_INVALID_MOVE'
  | 'CASTLE_IN_CHECK'
  | 'CASTLE_THROUGH_CHECK'
  | 'CASTLE_INTO_CHECK'
  | 'CASTLE_PATH_BLOCKED'
  | 'CASTLE_RIGHTS_LOST'
  | 'QUEEN_INVALID_MOVE'
  | 'ROOK_INVALID_MOVE'
  | 'BISHOP_INVALID_MOVE'
  | 'KNIGHT_INVALID_MOVE'
  | 'PAWN_INVALID_MOVE'
  | 'PAWN_BLOCKED'
  | 'PAWN_CAPTURE_EMPTY'
  | 'PATH_BLOCKED'
  | 'GAME_OVER'
  | 'UNKNOWN_ILLEGAL_MOVE';

export const ILLEGAL_MOVE_TRANSLATION_KEYS: Record<IllegalMoveReasonCode, string> = {
  NO_PIECE: 'illegalMove.noPiece',
  NOT_YOUR_TURN: 'illegalMove.notYourTurn',
  CANNOT_CAPTURE_OWN_PIECE: 'illegalMove.cannotCaptureOwnPiece',
  KING_IN_CHECK: 'illegalMove.kingInCheck',
  LEAVES_KING_IN_CHECK: 'illegalMove.leavesKingInCheck',
  KING_INVALID_MOVE: 'illegalMove.kingInvalidMove',
  CASTLE_IN_CHECK: 'illegalMove.castleInCheck',
  CASTLE_THROUGH_CHECK: 'illegalMove.castleThroughCheck',
  CASTLE_INTO_CHECK: 'illegalMove.castleIntoCheck',
  CASTLE_PATH_BLOCKED: 'illegalMove.castlePathBlocked',
  CASTLE_RIGHTS_LOST: 'illegalMove.castleRightsLost',
  QUEEN_INVALID_MOVE: 'illegalMove.queenInvalidMove',
  ROOK_INVALID_MOVE: 'illegalMove.rookInvalidMove',
  BISHOP_INVALID_MOVE: 'illegalMove.bishopInvalidMove',
  KNIGHT_INVALID_MOVE: 'illegalMove.knightInvalidMove',
  PAWN_INVALID_MOVE: 'illegalMove.pawnInvalidMove',
  PAWN_BLOCKED: 'illegalMove.pawnBlocked',
  PAWN_CAPTURE_EMPTY: 'illegalMove.pawnCaptureEmpty',
  PATH_BLOCKED: 'illegalMove.pathBlocked',
  GAME_OVER: 'illegalMove.gameOver',
  UNKNOWN_ILLEGAL_MOVE: 'illegalMove.unknown',
};

export function getIllegalMoveTranslationKey(code: IllegalMoveReasonCode): string {
  return ILLEGAL_MOVE_TRANSLATION_KEYS[code] ?? ILLEGAL_MOVE_TRANSLATION_KEYS.UNKNOWN_ILLEGAL_MOVE;
}
