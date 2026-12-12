import { describe, expect, it } from 'vitest';
import {
  DIFFICULTY_LEVELS,
  parseUciMove,
  type DifficultyLevel,
} from '../src/utils/stockfishEngine';

describe('Stockfish configuration & UCI parser', () => {
  it('defines monotonic skill, depth, and movetime across levels 1 to 8', () => {
    const levels: DifficultyLevel[] = [1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = 1; i < levels.length; i++) {
      const prev = DIFFICULTY_LEVELS[levels[i - 1]];
      const curr = DIFFICULTY_LEVELS[levels[i]];
      expect(curr.skillLevel).toBeGreaterThan(prev.skillLevel);
      expect(curr.depth).toBeGreaterThan(prev.depth);
      expect(curr.moveTimeMs).toBeGreaterThan(prev.moveTimeMs);
    }
  });

  it('parses standard and promotion UCI moves', () => {
    expect(parseUciMove('e2e4')).toEqual({ from: 'e2', to: 'e4' });
    expect(parseUciMove('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' });
    expect(parseUciMove('a7a8n')).toEqual({ from: 'a7', to: 'a8', promotion: 'n' });
    expect(parseUciMove('invalid')).toBeNull();
  });
});
