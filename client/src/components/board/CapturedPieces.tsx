import { useTranslation } from 'react-i18next';
import type { PieceSymbol } from 'chess.js';
import { pieces3d } from './pieces3d';

interface CapturedTrayProps {
  whiteLabel: string;
  blackLabel: string;
  capturedByWhite: Exclude<PieceSymbol, 'k'>[];
  capturedByBlack: Exclude<PieceSymbol, 'k'>[];
  materialDiff: number;
}

function PieceRow({
  label,
  pieces,
  capturedColor,
  advantage,
}: {
  label: string;
  pieces: Exclude<PieceSymbol, 'k'>[];
  capturedColor: 'w' | 'b';
  advantage: number;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </span>
        {advantage > 0 && (
          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-900">
            +{advantage}
          </span>
        )}
      </div>
      <div
        aria-label={t('board.capturedPieces')}
        className="flex min-h-9 flex-wrap items-center gap-0.5 rounded-lg border p-1.5 shadow-inner"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-muted)',
        }}
      >
        {pieces.length === 0 ? (
          <span className="px-1 text-[11px] opacity-50">—</span>
        ) : (
          pieces.map((p, idx) => {
            const key = `${capturedColor}${p.toUpperCase()}`;
            const renderPiece = pieces3d[key];
            return (
              <span
                key={`${key}-${idx}`}
                title={t(`pieces.${p}`)}
                className="inline-block h-6 w-6 drop-shadow-sm"
              >
                {renderPiece ? renderPiece() : p}
              </span>
            );
          })
        )}
      </div>
    </div>
  );
}

export function CapturedPieces({
  whiteLabel,
  blackLabel,
  capturedByWhite,
  capturedByBlack,
  materialDiff,
}: CapturedTrayProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-2.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide opacity-75">
        {t('board.capturedPieces')}
      </h3>
      <PieceRow
        label={whiteLabel}
        pieces={capturedByWhite}
        capturedColor="b"
        advantage={Math.max(0, materialDiff)}
      />
      <PieceRow
        label={blackLabel}
        pieces={capturedByBlack}
        capturedColor="w"
        advantage={Math.max(0, -materialDiff)}
      />
    </div>
  );
}
