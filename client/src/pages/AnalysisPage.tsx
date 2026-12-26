import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { EvalBar } from '../components/analysis/EvalBar';
import { EvalGraph } from '../components/analysis/EvalGraph';
import { MoveList } from '../components/board/MoveList';
import { pieces3d } from '../components/board/pieces3d';
import type { MoveRecord } from '../utils/chessHelpers';
import { StockfishEngine, type PositionEval } from '../utils/stockfishEngine';

const INITIAL_FEN = new Chess().fen();
const SAMPLE_PGN = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6';

interface AnalysisLocationState {
  pgn?: string;
}

function buildMovesFromPgn(pgn: string): { moves: MoveRecord[]; fens: string[] } | null {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn.trim());
  } catch {
    return null;
  }

  const verboseMoves = chess.history({ verbose: true });
  const replay = new Chess();
  const fens: string[] = [replay.fen()];
  const moves: MoveRecord[] = [];

  for (let i = 0; i < verboseMoves.length; i++) {
    const m = verboseMoves[i];
    const applied = replay.move(m.san);
    fens.push(replay.fen());
    moves.push({
      ply: i + 1,
      san: applied.san,
      fen: replay.fen(),
      from: applied.from as Square,
      to: applied.to as Square,
      color: applied.color,
      piece: applied.piece,
      captured: applied.captured,
    });
  }

  return { moves, fens };
}

export function AnalysisPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const state = (location.state as AnalysisLocationState | null) ?? null;

  const [pgnInput, setPgnInput] = useState(state?.pgn || SAMPLE_PGN);
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [fens, setFens] = useState<string[]>([INITIAL_FEN]);
  const [evals, setEvals] = useState<(PositionEval | null)[]>([null]);
  const [viewIndex, setViewIndex] = useState(0);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const engineRef = useRef<StockfishEngine | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    const parsed = buildMovesFromPgn(state?.pgn || SAMPLE_PGN);
    if (parsed) {
      setMoves(parsed.moves);
      setFens(parsed.fens);
      setEvals(new Array<PositionEval | null>(parsed.fens.length).fill(null));
      setViewIndex(0);
    }
    return () => {
      runIdRef.current += 1;
      engineRef.current?.terminate();
      engineRef.current = null;
    };
  }, [state?.pgn]);

  const handleLoadGame = () => {
    const parsed = buildMovesFromPgn(pgnInput);
    if (!parsed) {
      setError(t('analysis.invalidPgn'));
      return;
    }
    runIdRef.current += 1;
    engineRef.current?.stop();
    setAnalyzing(false);
    setProgress(0);
    setError(null);
    setMoves(parsed.moves);
    setFens(parsed.fens);
    setEvals(new Array<PositionEval | null>(parsed.fens.length).fill(null));
    setViewIndex(0);
  };

  const handleAnalyze = useCallback(async () => {
    const runId = ++runIdRef.current;
    setError(null);
    setAnalyzing(true);
    setProgress(0);

    try {
      if (!engineRef.current) {
        engineRef.current = new StockfishEngine();
      }
      const nextEvals = new Array<PositionEval | null>(fens.length).fill(null);
      setEvals([...nextEvals]);

      for (let i = 0; i < fens.length; i++) {
        if (runId !== runIdRef.current) return;
        const result = await engineRef.current.analyzePosition(fens[i], 10, 350);
        if (runId !== runIdRef.current) return;
        nextEvals[i] = result;
        setEvals([...nextEvals]);
        setProgress(Math.round(((i + 1) / fens.length) * 100));
      }
    } catch {
      if (runId === runIdRef.current) {
        setError(t('analysis.engineError'));
      }
    } finally {
      if (runId === runIdRef.current) {
        setAnalyzing(false);
      }
    }
  }, [fens, t]);

  const handleStop = () => {
    runIdRef.current += 1;
    engineRef.current?.stop();
    setAnalyzing(false);
  };

  const displayedFen = fens[viewIndex] ?? INITIAL_FEN;
  const displayedMove = viewIndex > 0 ? moves[viewIndex - 1] : null;
  const currentEval = evals[viewIndex] ?? null;

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    if (displayedMove) {
      styles[displayedMove.from] = { backgroundColor: 'rgba(234, 179, 8, 0.35)' };
      styles[displayedMove.to] = { backgroundColor: 'rgba(234, 179, 8, 0.45)' };
    }
    return styles;
  }, [displayedMove]);

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
      <div className="flex w-full max-w-[560px] items-center gap-3">
        <EvalBar
          cp={currentEval?.cp ?? 0}
          mate={currentEval?.mate ?? null}
          flipped={orientation === 'black'}
        />
        <div className="w-full">
          <div className="board-3d-frame">
            <div className="board-3d-inner">
              <Chessboard
                options={{
                  id: 'analysis-board',
                  position: displayedFen,
                  pieces: pieces3d,
                  boardOrientation: orientation,
                  allowDragging: false,
                  squareStyles,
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
        </div>
      </div>

      <aside className="surface-card w-full max-w-[520px] space-y-4 rounded-xl border p-5 md:w-80">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">{t('analysis.title')}</h1>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
            className="rounded border px-2 py-1 text-xs font-medium hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {t('board.flipBoard', {
              bottom: orientation === 'white' ? t('board.whiteBottom') : t('board.blackBottom'),
            })}
          </button>
        </div>

        <div className="flex gap-2">
          {analyzing ? (
            <button
              type="button"
              onClick={handleStop}
              className="flex-1 rounded-md border border-red-300 bg-red-50 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
            >
              {t('analysis.stopButton', { progress })}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              className="flex-1 rounded-md bg-emerald-800 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              {t('analysis.runButton')}
            </button>
          )}
        </div>

        {analyzing && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full bg-emerald-700 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {error && (
          <div role="alert" className="rounded bg-red-50 p-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <EvalGraph evals={evals} viewIndex={viewIndex} onJump={setViewIndex} />

        <MoveList moves={moves} viewIndex={viewIndex} onJump={setViewIndex} />

        <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <label htmlFor="pgn-input" className="block text-xs font-medium">
            {t('analysis.loadPgnLabel')}
          </label>
          <textarea
            id="pgn-input"
            rows={2}
            value={pgnInput}
            onChange={(e) => setPgnInput(e.target.value)}
            className="w-full rounded border border-stone-300 p-2 font-mono text-[11px] focus:border-emerald-700 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleLoadGame}
            className="w-full rounded border border-stone-300 py-1.5 text-xs font-medium hover:bg-stone-100"
          >
            {t('analysis.loadButton')}
          </button>
        </div>
      </aside>
    </div>
  );
}
