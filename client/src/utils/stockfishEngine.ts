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

export class StockfishEngine {
  private worker: Worker;
  private readyPromise: Promise<void>;
  private pendingResolve: ((move: ParsedUciMove | null) => void) | null = null;
  private pendingReject: ((err: Error) => void) | null = null;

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
        } else if (line.startsWith('bestmove ')) {
          const token = line.split(/\s+/)[1] ?? '';
          const parsed = token === '(none)' ? null : parseUciMove(token);
          const res = this.pendingResolve;
          this.pendingResolve = null;
          this.pendingReject = null;
          res?.(parsed);
        }
      };

      this.worker.addEventListener('message', handleMessage);
      this.worker.addEventListener('error', (err) => {
        clearTimeout(timeout);
        const rej = this.pendingReject;
        this.pendingResolve = null;
        this.pendingReject = null;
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
      this.worker.postMessage('stop');
      this.worker.postMessage(`setoption name Skill Level value ${cfg.skillLevel}`);
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${cfg.depth} movetime ${cfg.moveTimeMs}`);
    });
  }

  terminate() {
    this.pendingResolve = null;
    this.pendingReject = null;
    this.worker.terminate();
  }
}
