import { useTranslation } from 'react-i18next';
import type { PieceSymbol } from 'chess.js';

interface CapturedPiecesProps {
  label: string;
  capturedPieces: Exclude<PieceSymbol, 'k'>[];
  capturedColor: 'w' | 'b';
  advantage: number;
}

const SYMBOLS: Record<'w' | 'b', Record<Exclude<PieceSymbol, 'k'>, string>> = {
  w: { q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

export function CapturedPieces({
  label,
  capturedPieces,
  capturedColor,
  advantage,
}: CapturedPiecesProps) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-7 items-center justify-between rounded-md bg-stone-100 px-3 py-1 text-sm">
      <span className="font-medium text-stone-700">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="tracking-tight text-stone-800" aria-label={t('board.capturedPieces')}>
          {capturedPieces.map((p, idx) => (
            <span key={`${p}-${idx}`} className="text-base leading-none">
              {SYMBOLS[capturedColor][p]}
            </span>
          ))}
        </span>
        {advantage > 0 && (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-900">
            +{advantage}
          </span>
        )}
      </div>
    </div>
  );
}
