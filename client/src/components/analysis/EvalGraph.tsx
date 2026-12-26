import { useTranslation } from 'react-i18next';
import { evalToWhitePercentage, formatEval, type PositionEval } from '../../utils/stockfishEngine';

interface EvalGraphProps {
  evals: (PositionEval | null)[];
  viewIndex: number;
  onJump: (ply: number) => void;
}

export function EvalGraph({ evals, viewIndex, onJump }: EvalGraphProps) {
  const { t } = useTranslation();
  const width = 320;
  const height = 110;
  const count = Math.max(1, evals.length);

  const points = evals.map((ev, i) => {
    const x = count === 1 ? 0 : (i / (count - 1)) * width;
    const pct = ev ? evalToWhitePercentage(ev.cp, ev.mate) : 50;
    const y = height - (pct / 100) * height;
    return { x, y, i, ev };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const currentX = count === 1 ? 0 : (Math.min(viewIndex, count - 1) / (count - 1)) * width;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wide opacity-75">
          {t('analysis.evalGraphTitle')}
        </span>
        {evals[viewIndex] && (
          <span className="font-mono font-semibold">
            {formatEval(evals[viewIndex]!.cp, evals[viewIndex]!.mate)}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-28 w-full cursor-pointer overflow-hidden rounded-md border bg-stone-900"
        style={{ borderColor: 'var(--border-subtle)' }}
        role="img"
        aria-label={t('analysis.evalGraphTitle')}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const targetPly = Math.round(ratio * (evals.length - 1));
          onJump(targetPly);
        }}
      >
        <path d={areaPath} fill="rgba(250, 247, 240, 0.88)" />
        <line
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="#c9932f"
          strokeDasharray="4 3"
          strokeWidth="1"
        />
        <path d={linePath} fill="none" stroke="#134e4a" strokeWidth="2" />
        <line x1={currentX} y1="0" x2={currentX} y2={height} stroke="#dc2626" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
