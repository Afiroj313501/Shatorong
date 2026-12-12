import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { getIllegalMoveTranslationKey, type IllegalMoveReasonCode } from '@shatoronj/shared';
import { computeCapturedPieces, getGameStatus, type MoveRecord } from '../../utils/chessHelpers';
import { explainIllegalMove } from '../../utils/illegalMoveExplainer';
import { StockfishEngine, type DifficultyLevel } from '../../utils/stockfishEngine';
import { CapturedPieces } from './CapturedPieces';
import { MoveList } from './MoveList';
import { pieces3d } from './pieces3d';
import { PromotionModal, type PromotionPiece } from './PromotionModal';

const INITIAL_FEN = new Chess().fen();

type ColorChoice = 'w' | 'b' | 'random';

interface PendingPromotion {
  from: Square;
  to: Square;
  color: 'w' | 'b';
}

function resolveColor(choice: ColorChoice): 'w' | 'b' {
  if (choice === 'random') {
    return Math.random() < 0.5 ? 'w' : 'b';
  }
  return choice;
}

export function ComputerBoard() {
  const { t } = useTranslation();

  const [difficulty, setDifficulty] = useState<DifficultyLevel>(3);
  const [colorChoice, setColorChoice] = useState<ColorChoice>('w');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [game, setGame] = useState(() => new Chess());
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [viewIndex, setViewIndex] = useState<number>(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [illegalReason, setIllegalReason] = useState<IllegalMoveReasonCode | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');

  const engineRef = useRef<StockfishEngine | null>(null);
  const gameSessionRef = useRef(0);

  useEffect(() => {
    const engine = new StockfishEngine();
    engineRef.current = engine;
    return () => {
      engine.terminate();
      engineRef.current = null;
    };
  }, []);

  const isViewingLive = viewIndex === history.length;
  const displayedFen = viewIndex === 0 ? INITIAL_FEN : (history[viewIndex - 1]?.fen ?? game.fen());
  const displayedMove = viewIndex > 0 ? history[viewIndex - 1] : null;

  const displayedChess = useMemo(() => new Chess(displayedFen), [displayedFen]);
  const turn = game.turn();
  const inCheck = displayedChess.inCheck();
  const status = useMemo(() => getGameStatus(game), [game]);
  const captured = useMemo(() => computeCapturedPieces(displayedFen), [displayedFen]);
  const isPlayerTurn = turn === playerColor;

  const applyMove = useCallback(
    (from: Square, to: Square, promotion?: PromotionPiece): boolean => {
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
    },
    [history],
  );

  // Trigger Stockfish move when it's the computer's turn
  useEffect(() => {
    if (status.over || isPlayerTurn || !engineRef.current) return;

    const session = gameSessionRef.current;
    const fenToSolve = game.fen();
    let cancelled = false;

    setAiThinking(true);
    setAiError(null);

    engineRef.current
      .getBestMove(fenToSolve, difficulty)
      .then((best) => {
        if (cancelled || session !== gameSessionRef.current || !best) return;
        applyMove(best.from as Square, best.to as Square, best.promotion);
      })
      .catch(() => {
        if (!cancelled) {
          setAiError(t('computer.engineError'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAiThinking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyMove, difficulty, game, isPlayerTurn, status.over, t]);

  const tryPlayerMove = (from: Square, to: Square): boolean => {
    if (!isViewingLive || status.over || !isPlayerTurn || aiThinking) return false;

    const legalMoves = game.moves({ square: from, verbose: true });
    const matching = legalMoves.filter((m) => m.to === to);
    if (matching.length === 0) {
      setIllegalReason(explainIllegalMove(game.fen(), from, to));
      return false;
    }

    if (matching.some((m) => m.flags.includes('p'))) {
      setPendingPromotion({ from, to, color: turn });
      setSelectedSquare(null);
      setIllegalReason(null);
      return true;
    }

    return applyMove(from, to);
  };

  const handlePieceDrop = ({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }): boolean => {
    if (!targetSquare) return false;
    return tryPlayerMove(sourceSquare as Square, targetSquare as Square);
  };

  const handleSquareClick = ({ square }: { square: string }) => {
    if (!isViewingLive || status.over || !isPlayerTurn || aiThinking) return;
    const sq = square as Square;

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (tryPlayerMove(selectedSquare, sq)) {
        return;
      }
    }

    const piece = game.get(sq);
    if (piece && piece.color === playerColor) {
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

    if (isViewingLive && !status.over && isPlayerTurn && selectedSquare) {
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
  }, [
    displayedChess,
    displayedMove,
    game,
    inCheck,
    isPlayerTurn,
    isViewingLive,
    selectedSquare,
    status.over,
  ]);

  const handleNewGame = () => {
    gameSessionRef.current += 1;
    const assignedColor = resolveColor(colorChoice);
    setPlayerColor(assignedColor);
    setOrientation(assignedColor === 'w' ? 'white' : 'black');
    setGame(new Chess());
    setHistory([]);
    setViewIndex(0);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setIllegalReason(null);
    setAiThinking(false);
    setAiError(null);
  };

  const topPlayer = orientation === 'white' ? 'b' : 'w';
  const bottomPlayer = orientation === 'white' ? 'w' : 'b';
  const winnerLabel = status.winner === 'w' ? t('board.white') : t('board.black');

  const topLabel =
    topPlayer === playerColor
      ? t('computer.youLabel', {
          color: topPlayer === 'w' ? t('board.white') : t('board.black'),
        })
      : t('computer.engineLabel', { level: difficulty });
  const bottomLabel =
    bottomPlayer === playerColor
      ? t('computer.youLabel', {
          color: bottomPlayer === 'w' ? t('board.white') : t('board.black'),
        })
      : t('computer.engineLabel', { level: difficulty });

  const whiteTrayLabel =
    playerColor === 'w'
      ? t('computer.youLabel', { color: t('board.white') })
      : t('computer.engineLabel', { level: difficulty });
  const blackTrayLabel =
    playerColor === 'b'
      ? t('computer.youLabel', { color: t('board.black') })
      : t('computer.engineLabel', { level: difficulty });

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
      <div className="w-full max-w-[520px] space-y-2">
        <div
          className="flex items-center justify-between rounded-md px-3 py-1.5 text-sm font-medium"
          style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}
        >
          <span>{topLabel}</span>
        </div>

        <div className="board-3d-frame">
          <div className="board-3d-inner">
            <Chessboard
              options={{
                id: 'computer-board',
                position: displayedFen,
                pieces: pieces3d,
                boardOrientation: orientation,
                allowDragging: isViewingLive && !status.over && isPlayerTurn && !aiThinking,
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
                boardStyle: { borderRadius: '4px' },
              }}
            />
          </div>
        </div>

        <div
          className="flex items-center justify-between rounded-md px-3 py-1.5 text-sm font-medium"
          style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}
        >
          <span>{bottomLabel}</span>
        </div>
      </div>

      <aside className="surface-card w-full max-w-[520px] space-y-4 rounded-xl border p-5 md:w-80">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t('computer.title')}</h2>
          {status.over ? (
            <div className="rounded-md bg-emerald-50 p-2.5 text-sm font-medium text-emerald-950">
              {status.result} — {t(`board.end.${status.reason ?? 'draw'}`, { winner: winnerLabel })}
            </div>
          ) : aiThinking ? (
            <p className="text-sm font-medium text-amber-700">{t('computer.thinking')}</p>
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

        {aiError && (
          <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-800">
            {aiError}
          </div>
        )}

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

        <div className="space-y-3 rounded-lg border border-stone-200/70 p-3 text-xs">
          <div>
            <label htmlFor="ai-difficulty" className="mb-1 block font-medium">
              {t('computer.difficultyLabel', { level: difficulty })}
            </label>
            <input
              id="ai-difficulty"
              type="range"
              min={1}
              max={8}
              value={difficulty}
              onChange={(e) => setDifficulty(Number(e.target.value) as DifficultyLevel)}
              className="w-full accent-emerald-800"
            />
            <div className="flex justify-between text-[11px] opacity-70">
              <span>1</span>
              <span>4</span>
              <span>8</span>
            </div>
          </div>

          <div>
            <span className="mb-1 block font-medium">{t('computer.playAsLabel')}</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['w', 'random', 'b'] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setColorChoice(choice)}
                  aria-pressed={colorChoice === choice}
                  className={`rounded border py-1.5 font-medium transition ${
                    colorChoice === choice
                      ? 'border-emerald-800 bg-emerald-800 text-white'
                      : 'border-stone-300 hover:bg-stone-100'
                  }`}
                >
                  {t(`computer.color.${choice}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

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

        <CapturedPieces
          whiteLabel={whiteTrayLabel}
          blackLabel={blackTrayLabel}
          capturedByWhite={captured.capturedByWhite}
          capturedByBlack={captured.capturedByBlack}
          materialDiff={captured.materialDiff}
        />

        <MoveList moves={history} viewIndex={viewIndex} onJump={setViewIndex} />

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-100"
          >
            {t('board.flipBoard', {
              bottom: orientation === 'white' ? t('board.whiteBottom') : t('board.blackBottom'),
            })}
          </button>
          <button
            type="button"
            onClick={handleNewGame}
            className="rounded-md bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            {t('computer.startNewGame')}
          </button>
        </div>
      </aside>

      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          onSelect={(piece) => applyMove(pendingPromotion.from, pendingPromotion.to, piece)}
          onCancel={() => setPendingPromotion(null)}
        />
      )}
    </div>
  );
}
