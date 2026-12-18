import { describe, expect, it } from 'vitest';
import { updateGlicko2Pair } from '../src/services/glicko2.js';

describe('Glicko-2 rating calculation', () => {
  const defaultPlayer = { rating: 1200, rd: 350, volatility: 0.06 };

  it('increases winner rating, decreases loser rating, and lowers RD', () => {
    const res = updateGlicko2Pair(defaultPlayer, defaultPlayer, '1-0');

    expect(res.white.rating).toBeGreaterThan(1200);
    expect(res.black.rating).toBeLessThan(1200);
    expect(res.white.rd).toBeLessThan(350);
    expect(res.black.rd).toBeLessThan(350);
  });

  it('keeps equal players symmetric on a draw', () => {
    const res = updateGlicko2Pair(defaultPlayer, defaultPlayer, '1/2-1/2');

    expect(res.white.rating).toBe(1200);
    expect(res.black.rating).toBe(1200);
    expect(res.white.rd).toBeLessThan(350);
  });

  it('awards a larger gain for an upset win than an expected win', () => {
    const underdog = { rating: 1100, rd: 200, volatility: 0.06 };
    const favorite = { rating: 1500, rd: 200, volatility: 0.06 };

    const upset = updateGlicko2Pair(underdog, favorite, '1-0');
    const expected = updateGlicko2Pair(favorite, underdog, '1-0');

    const upsetGain = upset.white.rating - underdog.rating;
    const expectedGain = expected.white.rating - favorite.rating;
    expect(upsetGain).toBeGreaterThan(expectedGain);
  });
});
