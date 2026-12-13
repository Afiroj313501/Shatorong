export type TimeControlCategory = 'bullet' | 'blitz' | 'rapid';

export interface TimeControlConfig {
  id: string;
  label: string;
  baseMs: number;
  incrementMs: number;
  category: TimeControlCategory;
}

export const TIME_CONTROL_PRESETS: TimeControlConfig[] = [
  { id: '1+0', label: '1+0', baseMs: 60_000, incrementMs: 0, category: 'bullet' },
  { id: '3+2', label: '3+2', baseMs: 180_000, incrementMs: 2_000, category: 'blitz' },
  { id: '5+0', label: '5+0', baseMs: 300_000, incrementMs: 0, category: 'blitz' },
  { id: '10+0', label: '10+0', baseMs: 600_000, incrementMs: 0, category: 'rapid' },
  { id: '15+10', label: '15+10', baseMs: 900_000, incrementMs: 10_000, category: 'rapid' },
];

export function classifyTimeControl(baseMs: number, incrementMs: number): TimeControlCategory {
  const estimatedSeconds = baseMs / 1000 + 40 * (incrementMs / 1000);
  if (estimatedSeconds < 180) return 'bullet';
  if (estimatedSeconds < 600) return 'blitz';
  return 'rapid';
}

export function parseTimeControl(spec?: string): TimeControlConfig {
  const trimmed = (spec || '5+0').trim();
  const preset = TIME_CONTROL_PRESETS.find((p) => p.id === trimmed);
  if (preset) return preset;

  const match = /^(\d{1,3})\+(\d{1,3})$/.exec(trimmed);
  if (!match) {
    return TIME_CONTROL_PRESETS[2]; // 5+0 default
  }

  const minutes = Math.min(180, Math.max(1, Number(match[1])));
  const incrementSec = Math.min(180, Math.max(0, Number(match[2])));
  const baseMs = minutes * 60_000;
  const incrementMs = incrementSec * 1_000;

  return {
    id: `${minutes}+${incrementSec}`,
    label: `${minutes}+${incrementSec}`,
    baseMs,
    incrementMs,
    category: classifyTimeControl(baseMs, incrementMs),
  };
}
