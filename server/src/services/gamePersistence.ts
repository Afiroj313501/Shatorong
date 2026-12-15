import { parseTimeControl, type OnlineGameState } from '@shatoronj/shared';
import { prisma } from '../db.js';
import { updateGlicko2Pair } from './glicko2.js';

function isRegisteredUserId(id: string | null): id is string {
  return Boolean(id && !id.startsWith('guest:'));
}

export async function persistFinishedGame(
  state: OnlineGameState,
  rated = false,
  pgn?: string,
): Promise<void> {
  if (state.status !== 'finished' || !state.result) return;

  const whiteUserId = isRegisteredUserId(state.whiteId) ? state.whiteId : null;
  const blackUserId = isRegisteredUserId(state.blackId) ? state.blackId : null;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.game.upsert({
        where: { id: state.gameId },
        update: {
          result: state.result,
          terminationReason: state.terminationReason,
          pgn: pgn ?? null,
          fenFinal: state.fen,
          endedAt: new Date(),
        },
        create: {
          id: state.gameId,
          whiteId: whiteUserId,
          blackId: blackUserId,
          timeControl: state.timeControl,
          rated: rated && Boolean(whiteUserId && blackUserId),
          result: state.result,
          terminationReason: state.terminationReason,
          pgn: pgn ?? null,
          fenFinal: state.fen,
          endedAt: new Date(),
        },
      });

      if (state.moves.length > 0) {
        await tx.move.createMany({
          data: state.moves.map((m) => ({
            gameId: state.gameId,
            ply: m.ply,
            san: m.san,
            fenAfter: m.fenAfter,
            timeSpentMs: m.timeSpentMs,
            clockRemainingMs: m.clockRemainingMs,
          })),
          skipDuplicates: true,
        });
      }

      if (
        rated &&
        whiteUserId &&
        blackUserId &&
        (state.result === '1-0' || state.result === '0-1' || state.result === '1/2-1/2')
      ) {
        const category = parseTimeControl(state.timeControl).category;
        const [whiteRating, blackRating] = await Promise.all([
          tx.rating.findUnique({ where: { userId_category: { userId: whiteUserId, category } } }),
          tx.rating.findUnique({ where: { userId_category: { userId: blackUserId, category } } }),
        ]);

        const wCurrent = whiteRating ?? { rating: 1200, rd: 350, volatility: 0.06 };
        const bCurrent = blackRating ?? { rating: 1200, rd: 350, volatility: 0.06 };
        const updated = updateGlicko2Pair(wCurrent, bCurrent, state.result);

        await Promise.all([
          tx.rating.upsert({
            where: { userId_category: { userId: whiteUserId, category } },
            update: updated.white,
            create: { userId: whiteUserId, category, ...updated.white },
          }),
          tx.rating.upsert({
            where: { userId_category: { userId: blackUserId, category } },
            update: updated.black,
            create: { userId: blackUserId, category, ...updated.black },
          }),
        ]);
      }
    });
  } catch {
    // Do not crash socket loop if DB is unavailable
  }
}
