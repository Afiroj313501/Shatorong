import { describe, expect, it } from 'vitest';
import { getIllegalMoveTranslationKey } from '@shatoronj/shared';
import { explainIllegalMove } from '../src/utils/illegalMoveExplainer';

describe('explainIllegalMove', () => {
  it('returns null for legal moves and same-square drops', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(explainIllegalMove(startFen, 'e2', 'e4')).toBeNull();
    expect(explainIllegalMove(startFen, 'e2', 'e2')).toBeNull();
  });

  it('detects wrong turn and capturing own piece', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(explainIllegalMove(startFen, 'e7', 'e5')).toBe('NOT_YOUR_TURN');
    expect(explainIllegalMove(startFen, 'd1', 'd2')).toBe('CANNOT_CAPTURE_OWN_PIECE');
  });

  it('explains piece movement rules (bishop, knight, rook, pawn)', () => {
    const openFen = '4k3/8/8/3p4/3P4/8/8/R1B1K1N1 w - - 0 1';
    expect(explainIllegalMove(openFen, 'c1', 'c4')).toBe('BISHOP_INVALID_MOVE');
    expect(explainIllegalMove(openFen, 'g1', 'g3')).toBe('KNIGHT_INVALID_MOVE');
    expect(explainIllegalMove(openFen, 'a1', 'b2')).toBe('ROOK_INVALID_MOVE');
    expect(explainIllegalMove(openFen, 'd4', 'd5')).toBe('PAWN_BLOCKED');
    expect(explainIllegalMove(openFen, 'd4', 'e5')).toBe('PAWN_CAPTURE_EMPTY');
  });

  it('explains blocked sliding paths', () => {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    expect(explainIllegalMove(startFen, 'a1', 'a4')).toBe('PATH_BLOCKED');
  });

  it('explains pinned piece leaving king in check', () => {
    // White rook on e2 pinned by black rook on e8 against white king on e1
    const pinFen = '4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1';
    expect(explainIllegalMove(pinFen, 'e2', 'd2')).toBe('LEAVES_KING_IN_CHECK');
  });

  it('explains castling restrictions (in check, through check, lost rights)', () => {
    const castleInCheck = '4r2k/8/8/8/8/8/8/4K2R w K - 0 1';
    expect(explainIllegalMove(castleInCheck, 'e1', 'g1')).toBe('CASTLE_IN_CHECK');

    const castleThroughCheck = '5r1k/8/8/8/8/8/8/4K2R w K - 0 1';
    expect(explainIllegalMove(castleThroughCheck, 'e1', 'g1')).toBe('CASTLE_THROUGH_CHECK');

    const castleNoRights = '7k/8/8/8/8/8/8/4K2R w - - 0 1';
    expect(explainIllegalMove(castleNoRights, 'e1', 'g1')).toBe('CASTLE_RIGHTS_LOST');
  });

  it('maps reason codes to i18n translation keys', () => {
    expect(getIllegalMoveTranslationKey('BISHOP_INVALID_MOVE')).toBe(
      'illegalMove.bishopInvalidMove',
    );
    expect(getIllegalMoveTranslationKey('LEAVES_KING_IN_CHECK')).toBe(
      'illegalMove.leavesKingInCheck',
    );
  });
});
