import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { getIllegalMoveTranslationKey, type IllegalMoveReasonCode } from '@shatoronj/shared';
import { computeCapturedPieces, getGameStatus, type MoveRecord } from '../../utils/chessHelpers';
import { explainIllegalMove } from '../../utils/illegalMoveExplainer';
import { CapturedPieces } from './CapturedPieces';
import { MoveList } from './MoveList';
import { pieces3d } from './pieces3d';
import { PromotionModal, type PromotionPiece } from './PromotionModal';

const INITIAL_FEN = new Chess().fen();

interface PendingPromotion {
  from: Square;
  to: Square;
  color: 'w' | 'b';
}

export function LocalBoard() {
  const { t } = useTranslation();
  const [game, setGame] = useState(() => new Chess());
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [viewIndex, setViewIndex] = useState<number>(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [illegalReason, setIllegalReason] = useState<IllegalMoveReasonCode | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');

  const isViewingLive = viewIndex === history.length;
  const displayedFen = viewIndex === 0 ? INITIAL_FEN : (history[viewIndex - 1]?.fen ?? game.fen());
  const displayedMove = viewIndex > 0 ? history[viewIndex - 1] : null;

  const displayedChess = useMemo(() => new Chess(displayedFen), [displayedFen]);
  const turn = game.turn();
  const inCheck = displayedChess.inCheck();
  const status = useMemo(() => getGameStatus(game), [game]);
  const captured = useMemo(() => computeCapturedPieces(displayedFen), [displayedFen]);

  const executeMove = (from: Square, to: Square, promotion?: PromotionPiece): boolean => {
    if (!isViewingLive || status.over) return false;

    const next = new Chess();
    for (const m of history) {
      next.move(m.san);
    }

    try {
      const move = next.move({ from, to, promotion });
      if (!move) return false;

      const record: MoveRecord = {
        ply: history.length + 1,
        san: move.san,
        fen: next.fen(),
        from: move.from,
        to: move.to,
        color: move.color,
        piece: move.piece,
        captured: move.captured,
      };

      const nextHistory = [...history, record];
      setGame(next);
      setHistory(nextHistory);
      setViewIndex(nextHistory.length);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setIllegalReason(null);
      return true;
    } catch {
      return false;
    }
  };

  const tryMove = (from: Square, to: Square): boolean => {
    if (!isViewingLive || status.over) return false;

    const legalMoves = game.moves({ square: from, verbose: true });
    const matching = legalMoves.filter((m) => m.to === to);
    if (matching.length === 0) {
      const reason = explainIllegalMove(game.fen(), from, to);
      setIllegalReason(reason);
      return false;
    }

    if (matching.some((m) => m.flags.includes('p'))) {
      setPendingPromotion({ from, to, color: turn });
      setSelectedSquare(null);
      setIllegalReason(null);
      return true;
    }

    return executeMove(from, to);
  };

  const handlePieceDrop = ({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }): boolean => {
    if (!targetSquare) return false;
    return tryMove(sourceSquare as Square, targetSquare as Square);
  };

  const handleSquareClick = ({ square }: { square: string }) => {
    if (!isViewingLive || status.over) return;
    const sq = square as Square;

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (tryMove(selectedSquare, sq)) {
        return;
      }
    }

    const piece = game.get(sq);
    if (piece && piece.color === turn) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};

    if (displayedMove) {
      styles[displayedMove.from] = { backgroundColor: 'rgba(234, 179, 8, 0.35)' };
      styles[displayedMove.to] = { backgroundColor: 'rgba(234, 179, 8, 0.45)' };
    }

    if (inCheck) {
      const board = displayedChess.board();
      const checkedColor = displayedChess.turn();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (piece && piece.type === 'k' && piece.color === checkedColor) {
            const file = String.fromCharCode(97 + c);
            const rank = String(8 - r);
            styles[`${file}${rank}`] = {
              background:
                'radial-gradient(circle, rgba(220,38,38,0.85) 0%, rgba(220,38,38,0.35) 65%, transparent 75%)',
            };
          }
        }
      }
    }

    if (isViewingLive && !status.over && selectedSquare) {
      styles[selectedSquare] = {
        ...styles[selectedSquare],
        backgroundColor: 'rgba(16, 185, 129, 0.4)',
      };

      const moves = game.moves({ square: selectedSquare, verbose: true });
      for (const m of moves) {
        const hasTarget = Boolean(game.get(m.to));
        styles[m.to] = {
          ...styles[m.to],
          background: hasTarget
            ? 'radial-gradient(circle, transparent 58%, rgba(16, 185, 129, 0.6) 60%, rgba(16, 185, 129, 0.6) 72%, transparent 74%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.65) 22%, transparent 24%)',
        };
      }
    }

    return styles;
  }, [displayedChess, displayedMove, game, inCheck, isViewingLive, selectedSquare, status.over]);

  const handleReset = () => {
    setGame(new Chess());
    setHistory([]);
    setViewIndex(0);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setIllegalReason(null);
  };

  const topPlayer = orientation === 'white' ? 'b' : 'w';
  const bottomPlayer = orientation === 'white' ? 'w' : 'b';
  const winnerLabel = status.winner === 'w' ? t('board.white') : t('board.black');

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
      <div className="w-full max-w-[520px] space-y-2">
        <CapturedPieces
          label={topPlayer === 'w' ? t('board.white') : t('board.black')}
          capturedPieces={topPlayer === 'w' ? captured.capturedByWhite : captured.capturedByBlack}
          capturedColor={topPlayer === 'w' ? 'b' : 'w'}
          advantage={
            topPlayer === 'w'
              ? Math.max(0, captured.materialDiff)
              : Math.max(0, -captured.materialDiff)
          }
        />

        <div className="board-3d-frame">
          <div className="board-3d-inner">
            <Chessboard
              options={{
                id: 'local-board',
                position: displayedFen,
                pieces: pieces3d,
                boardOrientation: orientation,
                allowDragging: isViewingLive && !status.over,
                squareStyles,
                onPieceDrop: handlePieceDrop,
                onSquareClick: handleSquareClick,
                darkSquareStyle: {
                  backgroundColor: '#4a7761',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.18)',
                },
                lightSquareStyle: {
                  backgroundColor: '#f1e8d6',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -1px 0 rgba(0,0,0,0.08)',
                },
                boardStyle: {
                  borderRadius: '4px',
                },
              }}
            />
          </div>
        </div>

        <CapturedPieces
          label={bottomPlayer === 'w' ? t('board.white') : t('board.black')}
          capturedPieces={
            bottomPlayer === 'w' ? captured.capturedByWhite : captured.capturedByBlack
          }
          capturedColor={bottomPlayer === 'w' ? 'b' : 'w'}
          advantage={
            bottomPlayer === 'w'
              ? Math.max(0, captured.materialDiff)
              : Math.max(0, -captured.materialDiff)
          }
        />
      </div>

      <aside className="surface-card w-full max-w-[520px] space-y-4 rounded-xl border p-5 md:w-80">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t('board.localTitle')}</h2>
          {status.over ? (
            <div className="rounded-md bg-emerald-50 p-2.5 text-sm font-medium text-emerald-950">
              {status.result} — {t(`board.end.${status.reason ?? 'draw'}`, { winner: winnerLabel })}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t('board.turnLabel')}{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {turn === 'w' ? t('board.white') : t('board.black')}
              </strong>
              {inCheck && (
                <span className="ml-2 font-semibold text-red-600">{t('board.checkBadge')}</span>
              )}
            </p>
          )}
        </div>

        {illegalReason && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            <span>{t(getIllegalMoveTranslationKey(illegalReason))}</span>
            <button
              type="button"
              onClick={() => setIllegalReason(null)}
              aria-label={t('common.cancel')}
              className="font-bold text-red-700 hover:text-red-900"
            >
              ×
            </button>
          </div>
        )}

        {!isViewingLive && (
          <div className="flex items-center justify-between rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span>{t('board.viewingMove', { ply: viewIndex })}</span>
            <button
              type="button"
              onClick={() => setViewIndex(history.length)}
              className="font-semibold underline"
            >
              {t('board.jumpToLive')}
            </button>
          </div>
        )}

        <MoveList moves={history} viewIndex={viewIndex} onJump={setViewIndex} />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            {t('board.flipBoard', {
              bottom: orientation === 'white' ? t('board.whiteBottom') : t('board.blackBottom'),
            })}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            {t('board.newGame')}
          </button>
        </div>
      </aside>

      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          onSelect={(piece) => executeMove(pendingPromotion.from, pendingPromotion.to, piece)}
          onCancel={() => setPendingPromotion(null)}
        />
      )}
    </div>
  );
}
