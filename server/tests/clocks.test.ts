import { describe, expect, it, vi } from 'vitest';
import { TIME_CONTROL_PRESETS, parseTimeControl } from '@shatoronj/shared';
import { GameManager } from '../src/services/gameManager.js';

describe('Time-control presets and server clocks', () => {
  it('parses all standard presets and custom time controls', () => {
    expect(TIME_CONTROL_PRESETS.map((p) => p.id)).toEqual(['1+0', '3+2', '5+0', '10+0', '15+10']);
    expect(parseTimeControl('1+0').category).toBe('bullet');
    expect(parseTimeControl('3+2')).toMatchObject({
      baseMs: 180_000,
      incrementMs: 2_000,
      category: 'blitz',
    });
    expect(parseTimeControl('15+10').category).toBe('rapid');
    expect(parseTimeControl('2+1')).toMatchObject({
      baseMs: 120_000,
      incrementMs: 1_000,
      category: 'bullet',
    });
  });

  it('deducts think time, adds increment, and flags on timeout', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));

    const gm = new GameManager();
    const white = { id: 'w1', name: 'White' };
    const black = { id: 'b1', name: 'Black' };

    const created = gm.createRoom(white, '3+2');
    expect(created.whiteTimeMs).toBe(180_000);
    expect(created.blackTimeMs).toBe(180_000);
    expect(created.incrementMs).toBe(2_000);

    gm.joinRoom(created.gameId, black);

    // White's 1st move: clock hasn't started deducting yet, but increment is added
    const m1 = gm.makeMove(created.gameId, 'w1', { gameId: created.gameId, from: 'e2', to: 'e4' });
    expect(m1.ok).toBe(true);
    if (m1.ok) {
      expect(m1.state.whiteTimeMs).toBe(182_000);
    }

    // Black thinks for 5 seconds, then moves -> 180_000 - 5_000 + 2_000 = 177_000
    vi.advanceTimersByTime(5_000);
    const m2 = gm.makeMove(created.gameId, 'b1', { gameId: created.gameId, from: 'e7', to: 'e5' });
    expect(m2.ok).toBe(true);
    if (m2.ok) {
      expect(m2.state.blackTimeMs).toBe(177_000);
      expect(m2.state.moves[1]?.clockRemainingMs).toBe(177_000);
    }

    // White runs out of time via tickClocks
    vi.advanceTimersByTime(182_000);
    const tick = gm.tickClocks();
    expect(tick.timedOut).toHaveLength(1);
    expect(tick.timedOut[0]?.status).toBe('finished');
    expect(tick.timedOut[0]?.terminationReason).toBe('timeout');
    expect(tick.timedOut[0]?.result).toBe('0-1');

    vi.useRealTimers();
  });
});
