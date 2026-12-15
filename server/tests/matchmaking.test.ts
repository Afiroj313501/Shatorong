import { describe, expect, it } from 'vitest';
import { MatchmakingQueue, allowedRatingRange } from '../src/services/matchmakingQueue.js';

describe('MatchmakingQueue', () => {
  it('widens rating range over time', () => {
    expect(allowedRatingRange(0)).toBe(100);
    expect(allowedRatingRange(5_000)).toBe(200);
    expect(allowedRatingRange(15_000)).toBe(400);
    expect(allowedRatingRange(60_000)).toBe(800);
  });

  it('matches players within range immediately and widens for distant ratings', () => {
    const q = new MatchmakingQueue();
    const t0 = 1_000_000;

    q.enqueue({
      playerId: 'p1',
      playerName: 'P1',
      socketId: 's1',
      timeControl: '3+2',
      rated: true,
      rating: 1200,
      joinedAt: t0,
    });
    q.enqueue({
      playerId: 'p2',
      playerName: 'P2',
      socketId: 's2',
      timeControl: '3+2',
      rated: true,
      rating: 1450,
      joinedAt: t0,
    });

    // 250 apart > 100 initial range
    expect(q.findMatches(t0)).toHaveLength(0);
    expect(q.size()).toBe(2);

    // After 10s, range is 300 >= 250 -> matches!
    const matches = q.findMatches(t0 + 10_000);
    expect(matches).toHaveLength(1);
    expect(q.size()).toBe(0);
  });
});
