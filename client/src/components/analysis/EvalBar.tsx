import { useTranslation } from 'react-i18next';
import { evalToWhitePercentage, formatEval } from '../../utils/stockfishEngine';

interface EvalBarProps {
  cp: number | null;
  mate: number | null;
  flipped?: boolean;
}

export function EvalBar({ cp, mate, flipped = false }: EvalBarProps) {
  const { t } = useTranslation();
  const whitePct = evalToWhitePercentage(cp, mate);
  const label = formatEval(cp, mate);
  const whiteAdvantage = whitePct >= 50;

  return (
    <div
      role="meter"
      aria-label={t('analysis.evalBarLabel', { score: label })}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(whitePct)}
      className="relative flex h-[320px] w-7 shrink-0 flex-col overflow-hidden rounded-md border border-stone-400/60 bg-stone-900 shadow-inner sm:h-[420px] md:h-[480px]"
    >
      <div
        className="w-full transition-all duration-300"
        style={{
          height: `${flipped ? whitePct : 100 - whitePct}%`,
          backgroundColor: flipped ? '#faf7f0' : '#1e2422',
        }}
      />
      <div
        className="w-full transition-all duration-300"
        style={{
          height: `${flipped ? 100 - whitePct : whitePct}%`,
          backgroundColor: flipped ? '#1e2422' : '#faf7f0',
        }}
      />
      <span
        className={`pointer-events-none absolute inset-x-0 text-center font-mono text-[10px] font-bold leading-none ${
          (flipped ? !whiteAdvantage : whiteAdvantage)
            ? 'bottom-1.5 text-stone-900'
            : 'top-1.5 text-stone-100'
        }`}
      >
        {label}
      </span>
    </div>
  );
}
