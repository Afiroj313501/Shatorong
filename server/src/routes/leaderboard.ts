import { Router } from 'express';
import { prisma } from '../db.js';

export const leaderboardRouter = Router();

const VALID_CATEGORIES = new Set(['bullet', 'blitz', 'rapid', 'puzzle']);

leaderboardRouter.get('/', async (req, res) => {
  const rawCategory = String(req.query.category || 'blitz').toLowerCase();
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'blitz';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  if (skip >= 100) {
    res.json({ category, page, limit, total: 0, entries: [] });
    return;
  }

  const take = Math.min(limit, 100 - skip);

  const [totalCount, rows] = await Promise.all([
    prisma.rating.count({ where: { category } }),
    prisma.rating.findMany({
      where: { category },
      orderBy: { rating: 'desc' },
      skip,
      take,
      select: {
        userId: true,
        rating: true,
        rd: true,
        user: { select: { username: true, avatarUrl: true } },
      },
    }),
  ]);

  const cappedTotal = Math.min(100, totalCount);
  res.json({
    category,
    page,
    limit,
    total: cappedTotal,
    totalPages: Math.max(1, Math.ceil(cappedTotal / limit)),
    entries: rows.map((r, idx) => ({
      rank: skip + idx + 1,
      userId: r.userId,
      username: r.user.username,
      avatarUrl: r.user.avatarUrl,
      rating: Math.round(r.rating),
      rd: Math.round(r.rd),
    })),
  });
});
