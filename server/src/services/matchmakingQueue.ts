export interface QueueEntry {
  playerId: string;
  playerName: string;
  socketId: string;
  timeControl: string;
  rated: boolean;
  rating: number;
  joinedAt: number;
}

export interface MatchPair {
  white: QueueEntry;
  black: QueueEntry;
  timeControl: string;
  rated: boolean;
}

const BASE_RANGE = 100;
const RANGE_STEP = 100;
const STEP_INTERVAL_MS = 5_000;
const MAX_RANGE = 800;

export function allowedRatingRange(waitMs: number): number {
  const steps = Math.floor(Math.max(0, waitMs) / STEP_INTERVAL_MS);
  return Math.min(MAX_RANGE, BASE_RANGE + steps * RANGE_STEP);
}

export class MatchmakingQueue {
  private entries: QueueEntry[] = [];

  enqueue(entry: QueueEntry): void {
    this.removeByPlayer(entry.playerId);
    this.entries.push(entry);
  }

  removeByPlayer(playerId: string): boolean {
    const before = this.entries.length;
    this.entries = this.entries.filter((e) => e.playerId !== playerId);
    return this.entries.length < before;
  }

  removeBySocket(socketId: string): boolean {
    const before = this.entries.length;
    this.entries = this.entries.filter((e) => e.socketId !== socketId);
    return this.entries.length < before;
  }

  findMatches(now = Date.now()): MatchPair[] {
    const matches: MatchPair[] = [];
    const matchedIds = new Set<string>();

    for (let i = 0; i < this.entries.length; i++) {
      const a = this.entries[i];
      if (matchedIds.has(a.playerId)) continue;

      const rangeA = allowedRatingRange(now - a.joinedAt);

      for (let j = i + 1; j < this.entries.length; j++) {
        const b = this.entries[j];
        if (matchedIds.has(b.playerId)) continue;
        if (a.timeControl !== b.timeControl || a.rated !== b.rated) continue;

        const rangeB = allowedRatingRange(now - b.joinedAt);
        const diff = Math.abs(a.rating - b.rating);
        if (diff <= Math.max(rangeA, rangeB)) {
          matchedIds.add(a.playerId);
          matchedIds.add(b.playerId);
          const swap = Math.random() < 0.5;
          matches.push({
            white: swap ? b : a,
            black: swap ? a : b,
            timeControl: a.timeControl,
            rated: a.rated,
          });
          break;
        }
      }
    }

    if (matchedIds.size > 0) {
      this.entries = this.entries.filter((e) => !matchedIds.has(e.playerId));
    }

    return matches;
  }

  size(): number {
    return this.entries.length;
  }
}

export const matchmakingQueue = new MatchmakingQueue();
