import { useTranslation } from 'react-i18next';
import type { MoveRecord } from '../../utils/chessHelpers';

interface MoveListProps {
  moves: MoveRecord[];
  viewIndex: number;
  onJump: (plyIndex: number) => void;
}

export function MoveList({ moves, viewIndex, onJump }: MoveListProps) {
  const { t } = useTranslation();
  const pairs: { moveNumber: number; white?: MoveRecord; black?: MoveRecord }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onJump(0)}
          disabled={viewIndex === 0}
          aria-label={t('board.firstMove')}
          className="flex-1 rounded border border-stone-300 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-40"
        >
          |&lt;
        </button>
        <button
          type="button"
          onClick={() => onJump(Math.max(0, viewIndex - 1))}
          disabled={viewIndex === 0}
          aria-label={t('board.previousMove')}
          className="flex-1 rounded border border-stone-300 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-40"
        >
          &lt;
        </button>
        <button
          type="button"
          onClick={() => onJump(Math.min(moves.length, viewIndex + 1))}
          disabled={viewIndex >= moves.length}
          aria-label={t('board.nextMove')}
          className="flex-1 rounded border border-stone-300 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-40"
        >
          &gt;
        </button>
        <button
          type="button"
          onClick={() => onJump(moves.length)}
          disabled={viewIndex >= moves.length}
          aria-label={t('board.latestMove')}
          className="flex-1 rounded border border-stone-300 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-40"
        >
          &gt;|
        </button>
      </div>

      <div className="max-h-60 overflow-y-auto rounded-md border border-stone-200 bg-stone-50 p-2 text-sm">
        {pairs.length === 0 ? (
          <p className="py-4 text-center text-xs text-stone-500">{t('board.noMovesYet')}</p>
        ) : (
          <div className="space-y-1">
            {pairs.map((pair) => (
              <div
                key={pair.moveNumber}
                className="grid grid-cols-[2rem_1fr_1fr] items-center gap-1"
              >
                <span className="text-xs text-stone-400">{pair.moveNumber}.</span>
                {pair.white ? (
                  <button
                    type="button"
                    onClick={() => onJump(pair.white!.ply)}
                    className={`rounded px-2 py-0.5 text-left font-mono text-xs ${
                      viewIndex === pair.white.ply
                        ? 'bg-emerald-800 font-semibold text-white'
                        : 'text-stone-800 hover:bg-stone-200'
                    }`}
                  >
                    {pair.white.san}
                  </button>
                ) : (
                  <span />
                )}
                {pair.black ? (
                  <button
                    type="button"
                    onClick={() => onJump(pair.black!.ply)}
                    className={`rounded px-2 py-0.5 text-left font-mono text-xs ${
                      viewIndex === pair.black.ply
                        ? 'bg-emerald-800 font-semibold text-white'
                        : 'text-stone-800 hover:bg-stone-200'
                    }`}
                  >
                    {pair.black.san}
                  </button>
                ) : (
                  <span />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
