import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { AuthResponse, AuthUser, LanguageCode } from '@shatoronj/shared';
import { prisma } from '../db.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  REFRESH_COOKIE_NAME,
  hashToken,
  refreshCookieOptions,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

export const authRouter = Router();

const INITIAL_RATING_CATEGORIES = ['bullet', 'blitz', 'rapid', 'puzzle'] as const;

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  preferredLanguage: z.enum(['en', 'bn']).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

function toAuthUser(user: {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  preferredLanguage: string;
  createdAt: Date;
}): AuthUser {
  const lang: LanguageCode = user.preferredLanguage === 'bn' ? 'bn' : 'en';
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    preferredLanguage: lang,
    createdAt: user.createdAt.toISOString(),
  };
}

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
    return;
  }

  const { username, email, password, preferredLanguage } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { username: { equals: username, mode: 'insensitive' } }],
    },
    select: { email: true, username: true },
  });

  if (existing) {
    const field = existing.email === email ? 'Email' : 'Username';
    res.status(409).json({ error: `${field} is already in use` });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        username,
        email,
        passwordHash,
        preferredLanguage: preferredLanguage ?? 'en',
      },
    });

    await tx.rating.createMany({
      data: INITIAL_RATING_CATEGORIES.map((category) => ({
        userId: created.id,
        category,
        rating: 1200,
        rd: 350,
        volatility: 0.06,
      })),
    });

    return created;
  });

  const accessToken = signAccessToken(user.id);
  const refreshToken = signRefreshToken(user.id);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());

  const payload: AuthResponse = { user: toAuthUser(user), accessToken };
  res.status(201).json(payload);
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
    return;
  }

  const { identifier, password } = parsed.data;
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: identifier.toLowerCase() },
        { username: { equals: identifier, mode: 'insensitive' } },
      ],
    },
  });

  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const accessToken = signAccessToken(user.id);
  const refreshToken = signRefreshToken(user.id);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());

  const payload: AuthResponse = { user: toAuthUser(user), accessToken };
  res.json(payload);
});

authRouter.post('/refresh', async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (!token) {
    res.status(401).json({ error: 'Missing refresh token' });
    return;
  }

  try {
    const payload = verifyRefreshToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      res.status(401).json({ error: 'User no longer exists' });
      return;
    }

    const accessToken = signAccessToken(user.id);
    const nextRefresh = signRefreshToken(user.id);
    res.cookie(REFRESH_COOKIE_NAME, nextRefresh, refreshCookieOptions());

    const response: AuthResponse = { user: toAuthUser(user), accessToken };
    res.json(response);
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: toAuthUser(user) });
});

const preferencesSchema = z.object({
  preferredLanguage: z.enum(['en', 'bn']),
});

authRouter.patch('/preferences', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = preferencesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid language preference' });
    return;
  }

  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { preferredLanguage: parsed.data.preferredLanguage },
  });

  res.json({ user: toAuthUser(user) });
});

authRouter.post('/forgot-password', async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    if (process.env.NODE_ENV !== 'production') {
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      console.log(
        `[shatoronj-auth] Password reset link for ${user.email}: ${clientUrl}/reset-password?token=${rawToken}`,
      );
    }
  }

  res.json({ ok: true });
});

authRouter.post('/reset-password', async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
    return;
  }

  const tokenHash = hashToken(parsed.data.token);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    res.status(400).json({ error: 'Invalid or expired reset token' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  res.json({ ok: true });
});
