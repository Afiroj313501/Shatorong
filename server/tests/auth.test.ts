import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';

const app = createApp();
const testRunId = Date.now();
const testUser = {
  username: `player_${testRunId}`,
  email: `player_${testRunId}@example.com`,
  password: 'Password123!',
  preferredLanguage: 'bn' as const,
};

describe('Auth API (/api/auth)', () => {
  let accessToken = '';
  let refreshCookie = '';

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: testUser.email },
    });
    await prisma.$disconnect();
  });

  it('registers a new user, initializes ratings, and sets refresh cookie', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe(testUser.username);
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.body.user.preferredLanguage).toBe('bn');
    expect(res.body.accessToken).toBeTypeOf('string');
    expect(res.headers['set-cookie']).toBeDefined();

    accessToken = res.body.accessToken;
    refreshCookie = res.headers['set-cookie'][0];

    const ratings = await prisma.rating.findMany({ where: { userId: res.body.user.id } });
    expect(ratings).toHaveLength(4);
    expect(ratings.every((r) => r.rating === 1200)).toBe(true);
  });

  it('rejects duplicate email or username with 409', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser);
    expect(res.status).toBe(409);
  });

  it('returns current user on GET /api/auth/me with valid Bearer token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe(testUser.username);
  });

  it('rejects GET /api/auth/me without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('logs in with username and rejects wrong password', async () => {
    const bad = await request(app)
      .post('/api/auth/login')
      .send({ identifier: testUser.username, password: 'WrongPassword' });
    expect(bad.status).toBe(401);

    const good = await request(app)
      .post('/api/auth/login')
      .send({ identifier: testUser.username, password: testUser.password });
    expect(good.status).toBe(200);
    expect(good.body.accessToken).toBeTypeOf('string');
    refreshCookie = good.headers['set-cookie'][0];
  });

  it('refreshes access token using httpOnly cookie', async () => {
    const res = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf('string');
    expect(res.body.user.email).toBe(testUser.email);
  });

  it('supports forgot-password and single-use reset-password', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: testUser.email });
    expect(forgotRes.status).toBe(200);
    expect(logSpy).toHaveBeenCalled();

    const logMessage = logSpy.mock.calls.flat().find((c) => String(c).includes('token='));
    expect(logMessage).toBeDefined();
    const rawToken = String(logMessage).split('token=')[1].trim();
    logSpy.mockRestore();

    const newPassword = 'NewPassword456!';
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: rawToken, newPassword });
    expect(resetRes.status).toBe(200);

    // Token cannot be reused
    const reuseRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: rawToken, newPassword });
    expect(reuseRes.status).toBe(400);

    // Login works with new password
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: testUser.email, password: newPassword });
    expect(loginRes.status).toBe(200);
  });

  it('clears refresh cookie on logout', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.headers['set-cookie']?.[0]).toContain('shatoronj_refresh=;');
  });
});
