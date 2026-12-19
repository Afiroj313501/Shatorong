import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const friendsRouter = Router();

friendsRouter.use(requireAuth);

friendsRouter.get('/', async (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;
  const rows = await prisma.friendship.findMany({
    where: { OR: [{ userId }, { friendId: userId }] },
    include: {
      user: { select: { id: true, username: true, avatarUrl: true } },
      friend: { select: { id: true, username: true, avatarUrl: true } },
    },
  });

  const friends = rows
    .filter((r) => r.status === 'accepted')
    .map((r) => (r.userId === userId ? r.friend : r.user));

  const incoming = rows
    .filter((r) => r.status === 'pending' && r.friendId === userId)
    .map((r) => r.user);

  const outgoing = rows
    .filter((r) => r.status === 'pending' && r.userId === userId)
    .map((r) => r.friend);

  res.json({ friends, incoming, outgoing });
});

const requestSchema = z.object({
  username: z.string().trim().min(1),
});

friendsRouter.post('/request', async (req: AuthenticatedRequest, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Username is required' });
    return;
  }

  const userId = req.userId!;
  const target = await prisma.user.findFirst({
    where: { username: { equals: parsed.data.username, mode: 'insensitive' } },
    select: { id: true, username: true },
  });

  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (target.id === userId) {
    res.status(400).json({ error: 'Cannot add yourself as a friend' });
    return;
  }

  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { userId, friendId: target.id },
        { userId: target.id, friendId: userId },
      ],
    },
  });

  if (existing) {
    res.status(409).json({ error: 'Friendship or request already exists' });
    return;
  }

  await prisma.friendship.create({
    data: { userId, friendId: target.id, status: 'pending' },
  });

  res.status(201).json({ ok: true });
});

const respondSchema = z.object({
  friendId: z.string().uuid(),
  accept: z.boolean(),
});

friendsRouter.post('/respond', async (req: AuthenticatedRequest, res) => {
  const parsed = respondSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }

  const userId = req.userId!;
  const { friendId, accept } = parsed.data;

  if (accept) {
    await prisma.friendship.updateMany({
      where: { userId: friendId, friendId: userId, status: 'pending' },
      data: { status: 'accepted' },
    });
  } else {
    await prisma.friendship.deleteMany({
      where: {
        OR: [
          { userId: friendId, friendId: userId },
          { userId, friendId },
        ],
      },
    });
  }

  res.json({ ok: true });
});
