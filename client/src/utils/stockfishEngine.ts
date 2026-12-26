export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface DifficultyConfig {
  level: DifficultyLevel;
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
}

export const DIFFICULTY_LEVELS: Record<DifficultyLevel, DifficultyConfig> = {
  1: { level: 1, skillLevel: 0, depth: 1, moveTimeMs: 100 },
  2: { level: 2, skillLevel: 3, depth: 2, moveTimeMs: 150 },
  3: { level: 3, skillLevel: 6, depth: 4, moveTimeMs: 250 },
  4: { level: 4, skillLevel: 9, depth: 6, moveTimeMs: 400 },
  5: { level: 5, skillLevel: 12, depth: 8, moveTimeMs: 600 },
  6: { level: 6, skillLevel: 15, depth: 10, moveTimeMs: 900 },
  7: { level: 7, skillLevel: 18, depth: 13, moveTimeMs: 1200 },
  8: { level: 8, skillLevel: 20, depth: 16, moveTimeMs: 1600 },
};

export interface ParsedUciMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface PositionEval {
  fen: string;
  /** Centipawn score from White's perspective, or null if forced mate. */
  cp: number | null;
  /** Mate in N moves from White's perspective (positive = White mates). */
  mate: number | null;
  bestMove: ParsedUciMove | null;
  pv: string[];
  depth: number;
}

export function parseUciMove(uci: string): ParsedUciMove | null {
  const trimmed = uci.trim();
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(trimmed)) {
    return null;
  }
  const from = trimmed.slice(0, 2);
  const to = trimmed.slice(2, 4);
  const promo = trimmed[4] as 'q' | 'r' | 'b' | 'n' | undefined;
  return promo ? { from, to, promotion: promo } : { from, to };
}

/** Parses a Stockfish UCI `info` line and normalizes scores to White's perspective. */
export function parseInfoLine(
  line: string,
  turn: 'w' | 'b',
): { cp: number | null; mate: number | null; depth: number; pv: string[] } | null {
  if (!line.startsWith('info ')) return null;
  const depthMatch = /\bdepth\s+(\d+)/.exec(line);
  const scoreMatch = /\bscore\s+(cp|mate)\s+(-?\d+)/.exec(line);
  if (!scoreMatch) return null;

  const sign = turn === 'w' ? 1 : -1;
  const kind = scoreMatch[1];
  const rawValue = Number(scoreMatch[2]) * sign;
  const depth = depthMatch ? Number(depthMatch[1]) : 0;
  const pvMatch = /\bpv\s+(.+)$/.exec(line);
  const pv = pvMatch ? pvMatch[1].trim().split(/\s+/) : [];

  if (kind === 'mate') {
    return { cp: null, mate: rawValue, depth, pv };
  }
  return { cp: rawValue, mate: null, depth, pv };
}

/** Maps a White-perspective evaluation to a [0, 100] bar percentage (50 = equal). */
export function evalToWhitePercentage(cp: number | null, mate: number | null): number {
  if (mate !== null) {
    if (mate > 0) return 100;
    if (mate < 0) return 0;
    return 50;
  }
  if (cp === null) return 50;
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return Math.round((50 + 50 * (2 / (1 + Math.exp(-0.004 * clamped)) - 1)) * 10) / 10;
}

export function formatEval(cp: number | null, mate: number | null): string {
  if (mate !== null) {
    return mate > 0 ? `M${mate}` : `-M${Math.abs(mate)}`;
  }
  if (cp === null) return '0.0';
  const pawns = Math.round(cp / 10) / 10;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export class StockfishEngine {
  private worker: Worker;
  private readyPromise: Promise<void>;
  private pendingResolve: ((move: ParsedUciMove | null) => void) | null = null;
  private pendingReject: ((err: Error) => void) | null = null;
  private onInfo: ((line: string) => void) | null = null;

  constructor() {
    this.worker = new Worker('/stockfish/stockfish-19-lite-single.js');

    this.readyPromise = new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Stockfish initialization timed out'));
      }, 15000);

      const handleMessage = (event: MessageEvent<string>) => {
        const line = String(event.data || '').trim();
        if (line === 'uciok') {
          clearTimeout(timeout);
          resolve();
        } else if (line.startsWith('info ')) {
          this.onInfo?.(line);
        } else if (line.startsWith('bestmove ')) {
          const token = line.split(/\s+/)[1] ?? '';
          const parsed = token === '(none)' ? null : parseUciMove(token);
          const res = this.pendingResolve;
          this.pendingResolve = null;
          this.pendingReject = null;
          this.onInfo = null;
          res?.(parsed);
        }
      };

      this.worker.addEventListener('message', handleMessage);
      this.worker.addEventListener('error', (err) => {
        clearTimeout(timeout);
        const rej = this.pendingReject;
        this.pendingResolve = null;
        this.pendingReject = null;
        this.onInfo = null;
        const error = new Error(err.message || 'Stockfish worker error');
        rej?.(error);
        reject(error);
      });

      this.worker.postMessage('uci');
    });
  }

  async getBestMove(fen: string, level: DifficultyLevel): Promise<ParsedUciMove | null> {
    await this.readyPromise;
    const cfg = DIFFICULTY_LEVELS[level];

    return new Promise<ParsedUciMove | null>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;
      this.onInfo = null;
      this.worker.postMessage('stop');
      this.worker.postMessage(`setoption name Skill Level value ${cfg.skillLevel}`);
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${cfg.depth} movetime ${cfg.moveTimeMs}`);
    });
  }

  async analyzePosition(fen: string, depth = 12, moveTimeMs = 500): Promise<PositionEval> {
    await this.readyPromise;
    const turn: 'w' | 'b' = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    let best: { cp: number | null; mate: number | null; depth: number; pv: string[] } = {
      cp: 0,
      mate: null,
      depth: 0,
      pv: [],
    };

    const bestMove = await new Promise<ParsedUciMove | null>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;
      this.onInfo = (line) => {
        const parsed = parseInfoLine(line, turn);
        if (parsed && parsed.depth >= best.depth) {
          best = parsed;
        }
      };
      this.worker.postMessage('stop');
      this.worker.postMessage('setoption name Skill Level value 20');
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${depth} movetime ${moveTimeMs}`);
    });

    return {
      fen,
      cp: best.cp,
      mate: best.mate,
      bestMove,
      pv: best.pv,
      depth: best.depth,
    };
  }

  stop() {
    this.worker.postMessage('stop');
  }

  terminate() {
    this.pendingResolve = null;
    this.pendingReject = null;
    this.onInfo = null;
    this.worker.terminate();
  }
}
