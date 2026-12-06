import { useEffect } from 'react';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

interface PromotionModalProps {
  color: 'w' | 'b';
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const PROMOTION_OPTIONS: {
  piece: PromotionPiece;
  label: string;
  wSymbol: string;
  bSymbol: string;
}[] = [
  { piece: 'q', label: 'Queen', wSymbol: '♕', bSymbol: '♛' },
  { piece: 'r', label: 'Rook', wSymbol: '♖', bSymbol: '♜' },
  { piece: 'b', label: 'Bishop', wSymbol: '♗', bSymbol: '♝' },
  { piece: 'n', label: 'Knight', wSymbol: '♘', bSymbol: '♞' },
];

export function PromotionModal({ color, onSelect, onCancel }: PromotionModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-xs rounded-xl bg-white p-5 shadow-xl">
        <h3 className="mb-4 text-center text-base font-semibold text-emerald-950">Promote Pawn</h3>
        <div className="grid grid-cols-2 gap-3">
          {PROMOTION_OPTIONS.map((opt) => (
            <button
              key={opt.piece}
              type="button"
              onClick={() => onSelect(opt.piece)}
              className="flex flex-col items-center justify-center rounded-lg border border-stone-200 bg-stone-50 py-3 hover:border-emerald-600 hover:bg-emerald-50"
            >
              <span className="text-3xl leading-none">
                {color === 'w' ? opt.wSymbol : opt.bSymbol}
              </span>
              <span className="mt-1 text-xs font-medium text-stone-700">{opt.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="mt-4 w-full rounded-md border border-stone-300 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
