import { describe, expect, it } from 'vitest';
import { evalToWhitePercentage, formatEval, parseInfoLine } from '../src/utils/stockfishEngine';

describe('Analysis evaluation helpers', () => {
  it('parses cp and mate info lines normalized to White perspective', () => {
    const whiteCp = parseInfoLine('info depth 12 score cp 145 nodes 1000 pv e2e4 e7e5', 'w');
    expect(whiteCp).toEqual({ cp: 145, mate: null, depth: 12, pv: ['e2e4', 'e7e5'] });

    const blackCp = parseInfoLine('info depth 10 score cp 200 pv d7d5', 'b');
    expect(blackCp).toEqual({ cp: -200, mate: null, depth: 10, pv: ['d7d5'] });

    const blackMate = parseInfoLine('info depth 8 score mate 2 pv d8h4 g2g3', 'b');
    expect(blackMate).toEqual({ cp: null, mate: -2, depth: 8, pv: ['d8h4', 'g2g3'] });

    expect(parseInfoLine('info string NNUE evaluation', 'w')).toBeNull();
  });

  it('maps cp and mate scores to eval bar percentage and display strings', () => {
    expect(evalToWhitePercentage(0, null)).toBe(50);
    expect(evalToWhitePercentage(500, null)).toBeGreaterThan(80);
    expect(evalToWhitePercentage(-500, null)).toBeLessThan(20);
    expect(evalToWhitePercentage(null, 3)).toBe(100);
    expect(evalToWhitePercentage(null, -2)).toBe(0);

    expect(formatEval(0, null)).toBe('+0.0');
    expect(formatEval(145, null)).toBe('+1.5');
    expect(formatEval(-230, null)).toBe('-2.3');
    expect(formatEval(null, 4)).toBe('M4');
    expect(formatEval(null, -1)).toBe('-M1');
  });
});
