import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const usersRouter = Router();

const avatarSchema = z.object({
  avatarUrl: z
    .string()
    .trim()
    .max(200_000, 'Avatar payload too large')
    .refine(
      (val) =>
        val === '' ||
        val.startsWith('https://') ||
        val.startsWith('http://') ||
        val.startsWith('data:image/'),
      'Avatar must be an image URL or data URI',
    ),
});

usersRouter.patch('/me/avatar', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = avatarSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid avatar' });
    return;
  }

  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { avatarUrl: parsed.data.avatarUrl || null },
    select: { id: true, username: true, avatarUrl: true },
  });

  res.json({ user });
});

usersRouter.get('/:id', async (req, res) => {
  const { id } = req.params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      avatarUrl: true,
      preferredLanguage: true,
      createdAt: true,
      ratings: {
        select: { category: true, rating: true, rd: true, updatedAt: true },
      },
    },
  });

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const games = await prisma.game.findMany({
    where: {
      OR: [{ whiteId: id }, { blackId: id }],
      result: { not: null },
    },
    orderBy: { startedAt: 'desc' },
    take: 20,
    select: {
      id: true,
      whiteId: true,
      blackId: true,
      timeControl: true,
      rated: true,
      result: true,
      terminationReason: true,
      startedAt: true,
      white: { select: { id: true, username: true } },
      black: { select: { id: true, username: true } },
    },
  });

  let wins = 0;
  let losses = 0;
  let draws = 0;
  for (const g of games) {
    if (g.result === '1/2-1/2') {
      draws++;
    } else if (
      (g.result === '1-0' && g.whiteId === id) ||
      (g.result === '0-1' && g.blackId === id)
    ) {
      wins++;
    } else {
      losses++;
    }
  }

  res.json({
    user,
    stats: { wins, losses, draws, total: games.length },
    recentGames: games,
  });
});
