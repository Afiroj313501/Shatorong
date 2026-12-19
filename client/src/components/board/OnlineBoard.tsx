import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import {
  TIME_CONTROL_PRESETS,
  getIllegalMoveTranslationKey,
  type ChatMessageEvent,
  type GameClockPayload,
  type GameErrorPayload,
  type IllegalMoveReasonCode,
  type OnlineGameState,
  type QueueStatusPayload,
} from '@shatoronj/shared';
import { useSocket } from '../../hooks/useSocket';
import { useAuthStore } from '../../store/useAuthStore';
import { computeCapturedPieces, type MoveRecord } from '../../utils/chessHelpers';
import { explainIllegalMove } from '../../utils/illegalMoveExplainer';
import { CapturedPieces } from './CapturedPieces';
import { GameChat } from './GameChat';
import { MoveList } from './MoveList';
import { pieces3d } from './pieces3d';
import { PromotionModal, type PromotionPiece } from './PromotionModal';

const INITIAL_FEN = new Chess().fen();

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function OnlineBoard({
  initialGameId,
  spectateOnly = false,
}: {
  initialGameId?: string;
  spectateOnly?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { socket, connected, playerId } = useSocket();

  const [selectedTc, setSelectedTc] = useState('5+0');
  const [rated, setRated] = useState(false);
  const [inQueue, setInQueue] = useState(false);
  const [gameState, setGameState] = useState<OnlineGameState | null>(null);
  const [clocks, setClocks] = useState<{ w: number; b: number }>({ w: 300_000, b: 300_000 });
  const [chatMessages, setChatMessages] = useState<ChatMessageEvent[]>([]);
  const [viewIndex, setViewIndex] = useState<number>(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(
    null,
  );
  const [illegalReason, setIllegalReason] = useState<IllegalMoveReasonCode | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!socket) return;

    const onCreated = (state: OnlineGameState) => {
      setGameState(state);
      setClocks({ w: state.whiteTimeMs, b: state.blackTimeMs });
      setViewIndex(state.moves.length);
      navigate(`/play/online/${state.gameId}`, { replace: true });
    };

    const onState = (state: OnlineGameState) => {
      setGameState(state);
      setClocks({ w: state.whiteTimeMs, b: state.blackTimeMs });
      setViewIndex(state.moves.length);
      setServerError(null);
    };

    const onClock = (payload: GameClockPayload) => {
      setClocks({ w: payload.whiteTimeMs, b: payload.blackTimeMs });
    };

    const onError = (err: GameErrorPayload) => {
      setServerError(err.message);
    };

    const onQueueStatus = (status: QueueStatusPayload) => {
      setInQueue(status.inQueue);
    };

    const onChat = (msg: ChatMessageEvent) => {
      setChatMessages((prev) => [...prev.slice(-99), msg]);
    };

    socket.on('game:created', onCreated);
    socket.on('game:state', onState);
    socket.on('game:clock', onClock);
    socket.on('game:error', onError);
    socket.on('queue:status', onQueueStatus);
    socket.on('game:chat', onChat);

    if (initialGameId) {
      socket.emit(spectateOnly ? 'spectator:join' : 'game:join', { gameId: initialGameId });
    }

    return () => {
      socket.off('game:created', onCreated);
      socket.off('game:state', onState);
      socket.off('game:clock', onClock);
      socket.off('game:error', onError);
      socket.off('queue:status', onQueueStatus);
      socket.off('game:chat', onChat);
    };
  }, [initialGameId, navigate, socket, spectateOnly]);

  const myColor: 'w' | 'b' | null =
    gameState?.whiteId === playerId ? 'w' : gameState?.blackId === playerId ? 'b' : null;

  const orientation: 'white' | 'black' = myColor === 'b' ? 'black' : 'white';
  const moves: MoveRecord[] = useMemo(
    () =>
      (gameState?.moves ?? []).map((m) => ({
        ply: m.ply,
        san: m.san,
        fen: m.fenAfter,
        from: m.from as Square,
        to: m.to as Square,
        color: m.ply % 2 === 1 ? 'w' : 'b',
        piece: 'p',
      })),
    [gameState?.moves],
  );

  const isViewingLive = viewIndex === moves.length;
  const displayedFen =
    viewIndex === 0 ? INITIAL_FEN : (moves[viewIndex - 1]?.fen ?? gameState?.fen ?? INITIAL_FEN);
  const displayedMove = viewIndex > 0 ? moves[viewIndex - 1] : null;
  const displayedChess = useMemo(() => new Chess(displayedFen), [displayedFen]);
  const liveChess = useMemo(() => new Chess(gameState?.fen ?? INITIAL_FEN), [gameState?.fen]);
  const captured = useMemo(() => computeCapturedPieces(displayedFen), [displayedFen]);

  const isMyTurn =
    !spectateOnly &&
    Boolean(gameState) &&
    gameState?.status === 'active' &&
    myColor !== null &&
    gameState.turn === myColor;

  const sendMove = (from: Square, to: Square, promotion?: PromotionPiece): boolean => {
    if (!socket || !gameState || !isViewingLive || !isMyTurn) return false;
    socket.emit('game:move', { gameId: gameState.gameId, from, to, promotion });
    setSelectedSquare(null);
    setPendingPromotion(null);
    setIllegalReason(null);
    return true;
  };

  const tryMove = (from: Square, to: Square): boolean => {
    if (!isViewingLive || !isMyTurn || !gameState) return false;
    const legalMoves = liveChess.moves({ square: from, verbose: true });
    const matching = legalMoves.filter((m) => m.to === to);
    if (matching.length === 0) {
      setIllegalReason(explainIllegalMove(gameState.fen, from, to));
      return false;
    }

    if (matching.some((m) => m.flags.includes('p'))) {
      setPendingPromotion({ from, to });
      setSelectedSquare(null);
      setIllegalReason(null);
      return true;
    }

    return sendMove(from, to);
  };

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    if (displayedMove) {
      styles[displayedMove.from] = { backgroundColor: 'rgba(234, 179, 8, 0.35)' };
      styles[displayedMove.to] = { backgroundColor: 'rgba(234, 179, 8, 0.45)' };
    }
    if (displayedChess.inCheck()) {
      const board = displayedChess.board();
      const checkedColor = displayedChess.turn();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && p.type === 'k' && p.color === checkedColor) {
            styles[`${String.fromCharCode(97 + c)}${8 - r}`] = {
              background:
                'radial-gradient(circle, rgba(220,38,38,0.85) 0%, rgba(220,38,38,0.35) 65%, transparent 75%)',
            };
          }
        }
      }
    }
    if (isViewingLive && isMyTurn && selectedSquare) {
      styles[selectedSquare] = {
        ...styles[selectedSquare],
        backgroundColor: 'rgba(16, 185, 129, 0.4)',
      };
      for (const m of liveChess.moves({ square: selectedSquare, verbose: true })) {
        const hasTarget = Boolean(liveChess.get(m.to));
        styles[m.to] = {
          ...styles[m.to],
          background: hasTarget
            ? 'radial-gradient(circle, transparent 58%, rgba(16, 185, 129, 0.6) 60%, rgba(16, 185, 129, 0.6) 72%, transparent 74%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.65) 22%, transparent 24%)',
        };
      }
    }
    return styles;
  }, [displayedChess, displayedMove, isMyTurn, isViewingLive, liveChess, selectedSquare]);

  if (!gameState) {
    return (
      <section className="surface-card mx-auto max-w-md space-y-5 rounded-xl border p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{t('online.title')}</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {connected ? t('online.connected') : t('online.connecting')}
          </p>
        </div>

        {serverError && (
          <div role="alert" className="rounded-md bg-red-50 p-3 text-xs text-red-800">
            {serverError}
          </div>
        )}

        <div className="space-y-2">
          <span className="block text-xs font-medium">{t('online.timeControlLabel')}</span>
          <div className="grid grid-cols-3 gap-2">
            {TIME_CONTROL_PRESETS.map((tc) => (
              <button
                key={tc.id}
                type="button"
                onClick={() => setSelectedTc(tc.id)}
                className={`rounded-md border py-2 text-xs font-semibold transition ${
                  selectedTc === tc.id
                    ? 'border-emerald-800 bg-emerald-800 text-white'
                    : 'border-stone-300 hover:bg-stone-100'
                }`}
              >
                {tc.label}
              </button>
            ))}
          </div>
        </div>

        {user && (
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{t('online.modeLabel')}</span>
            <div className="inline-flex rounded-md border border-stone-300 p-0.5">
              <button
                type="button"
                onClick={() => setRated(false)}
                className={`rounded px-2.5 py-1 font-medium ${
                  !rated ? 'bg-emerald-800 text-white' : ''
                }`}
              >
                {t('online.casual')}
              </button>
              <button
                type="button"
                onClick={() => setRated(true)}
                className={`rounded px-2.5 py-1 font-medium ${
                  rated ? 'bg-emerald-800 text-white' : ''
                }`}
              >
                {t('online.rated')}
              </button>
            </div>
          </div>
        )}

        {inQueue ? (
          <div className="space-y-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-center text-xs text-emerald-950">
            <p className="font-medium">{t('online.searching', { tc: selectedTc })}</p>
            <button
              type="button"
              onClick={() => socket?.emit('queue:leave')}
              className="rounded-md border border-stone-300 bg-white px-4 py-1.5 font-medium text-stone-800 hover:bg-stone-100"
            >
              {t('online.cancelSearch')}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled={!connected}
              onClick={() => socket?.emit('queue:join', { timeControl: selectedTc, rated })}
              className="w-full rounded-md bg-emerald-800 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              {t('online.quickMatch')}
            </button>
            <button
              type="button"
              disabled={!connected}
              onClick={() => socket?.emit('game:create', { timeControl: selectedTc })}
              className="w-full rounded-md border border-stone-300 py-2.5 text-sm font-medium hover:bg-stone-100 disabled:opacity-50"
            >
              {t('online.createInvite')}
            </button>
          </div>
        )}
      </section>
    );
  }

  const topColor = orientation === 'white' ? 'b' : 'w';
  const bottomColor = orientation === 'white' ? 'w' : 'b';
  const inviteUrl = `${window.location.origin}/play/online/${gameState.gameId}`;
  const incomingDrawOffer =
    gameState.status === 'active' &&
    gameState.drawOfferBy !== null &&
    myColor !== null &&
    gameState.drawOfferBy !== myColor;

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
      <div className="w-full max-w-[520px] space-y-2">
        <div
          className="flex items-center justify-between rounded-md px-3 py-1.5 text-sm font-medium"
          style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}
        >
          <span>{topColor === 'w' ? gameState.whiteName : gameState.blackName}</span>
          <span className="font-mono text-base font-bold">
            {formatClock(topColor === 'w' ? clocks.w : clocks.b)}
          </span>
        </div>

        <div className="board-3d-frame">
          <div className="board-3d-inner">
            <Chessboard
              options={{
                id: 'online-board',
                position: displayedFen,
                pieces: pieces3d,
                boardOrientation: orientation,
                allowDragging: isViewingLive && isMyTurn,
                squareStyles,
                onPieceDrop: ({ sourceSquare, targetSquare }) =>
                  targetSquare ? tryMove(sourceSquare as Square, targetSquare as Square) : false,
                onSquareClick: ({ square }) => {
                  if (!isViewingLive || !isMyTurn) return;
                  const sq = square as Square;
                  if (selectedSquare) {
                    if (selectedSquare === sq) {
                      setSelectedSquare(null);
                      return;
                    }
                    if (tryMove(selectedSquare, sq)) return;
                  }
                  const p = liveChess.get(sq);
                  setSelectedSquare(p && p.color === myColor ? sq : null);
                },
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
          <span>{bottomColor === 'w' ? gameState.whiteName : gameState.blackName}</span>
          <span className="font-mono text-base font-bold">
            {formatClock(bottomColor === 'w' ? clocks.w : clocks.b)}
          </span>
        </div>
      </div>

      <aside className="surface-card w-full max-w-[520px] space-y-4 rounded-xl border p-5 md:w-80">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {spectateOnly ? t('online.spectatingTitle') : t('online.title')}
          </h2>
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
              {t('online.viewers', { count: gameState.viewerCount })}
            </span>
            <span className="rounded bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-800">
              {gameState.timeControl}
            </span>
          </div>
        </div>

        {gameState.status === 'waiting' && (
          <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <p className="font-medium">{t('online.waitingOpponent')}</p>
            <div className="flex gap-1.5">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="w-full rounded border border-amber-300 bg-white px-2 py-1 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(inviteUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="shrink-0 rounded bg-emerald-800 px-2.5 py-1 font-medium text-white"
              >
                {copied ? t('online.copied') : t('online.copy')}
              </button>
            </div>
          </div>
        )}

        {gameState.disconnectedPlayer && gameState.status === 'active' && (
          <div className="rounded-md bg-amber-50 p-2.5 text-xs text-amber-900">
            {t('online.opponentDisconnected')}
          </div>
        )}

        {incomingDrawOffer && (
          <div className="space-y-2 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950">
            <p className="font-medium">{t('online.drawOffered')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  socket?.emit('game:draw-response', { gameId: gameState.gameId, accept: true })
                }
                className="flex-1 rounded bg-emerald-800 py-1 font-medium text-white"
              >
                {t('online.accept')}
              </button>
              <button
                type="button"
                onClick={() =>
                  socket?.emit('game:draw-response', { gameId: gameState.gameId, accept: false })
                }
                className="flex-1 rounded border border-stone-300 bg-white py-1 font-medium text-stone-800"
              >
                {t('online.decline')}
              </button>
            </div>
          </div>
        )}

        {gameState.status === 'finished' && (
          <div className="rounded-md bg-emerald-50 p-2.5 text-sm font-medium text-emerald-950">
            {gameState.result} — {gameState.terminationReason}
          </div>
        )}

        {illegalReason && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {t(getIllegalMoveTranslationKey(illegalReason))}
          </div>
        )}

        <CapturedPieces
          whiteLabel={gameState.whiteName}
          blackLabel={gameState.blackName}
          capturedByWhite={captured.capturedByWhite}
          capturedByBlack={captured.capturedByBlack}
          materialDiff={captured.materialDiff}
        />

        <MoveList moves={moves} viewIndex={viewIndex} onJump={setViewIndex} />

        {gameState.status === 'active' && myColor !== null && !spectateOnly && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => socket?.emit('game:draw-offer', { gameId: gameState.gameId })}
              disabled={gameState.drawOfferBy === myColor}
              className="rounded-md border border-stone-300 py-2 text-xs font-medium hover:bg-stone-100 disabled:opacity-50"
            >
              {t('online.offerDraw')}
            </button>
            <button
              type="button"
              onClick={() => socket?.emit('game:resign', { gameId: gameState.gameId })}
              className="rounded-md border border-red-300 bg-red-50 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
            >
              {t('online.resign')}
            </button>
          </div>
        )}

        <GameChat
          messages={chatMessages}
          onSend={(body) => socket?.emit('game:chat', { gameId: gameState.gameId, body })}
        />
      </aside>

      {pendingPromotion && (
        <PromotionModal
          color={myColor ?? 'w'}
          onSelect={(piece) => sendMove(pendingPromotion.from, pendingPromotion.to, piece)}
          onCancel={() => setPendingPromotion(null)}
        />
      )}
    </div>
  );
}
