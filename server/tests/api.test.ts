import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import { contactSchema, loginSchema, changePasswordSchema, projectSchema } from '../src/validation';
import { hashPassword, verifyPassword, requireAdmin, signAdminToken, COOKIE_NAME } from '../src/auth';
import { createApp } from '../src/app';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-at-least-16-chars-long';
  process.env.NODE_ENV = 'test';
});

describe('contact validation', () => {
  it('accepts a valid message', () => {
    const r = contactSchema.safeParse({ name: 'Recruiter', email: 'hr@example.com', subject: 'Internship', message: 'Hello Aranyan, we would like to talk.' });
    expect(r.success).toBe(true);
  });
  it('rejects bad email and short message', () => {
    expect(contactSchema.safeParse({ name: 'A', email: 'nope', message: 'hi' }).success).toBe(false);
  });
  it('rejects honeypot-filled submissions', () => {
    expect(contactSchema.safeParse({ name: 'Bot', email: 'b@example.com', message: 'spam spam spam', website: 'http://spam' }).success).toBe(false);
  });
});

describe('login + project validation', () => {
  it('validates login payload shape', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'nope', password: '' }).success).toBe(false);
  });
  it('requires kebab-case project slug and valid URLs', () => {
    expect(projectSchema.safeParse({ slug: 'my-project', title: 'My Project' }).success).toBe(true);
    expect(projectSchema.safeParse({ slug: 'My Project!', title: 'My Project' }).success).toBe(false);
    expect(projectSchema.safeParse({ slug: 'ok', title: 'Ok', liveUrl: 'not-a-url' }).success).toBe(false);
  });
});

describe('change password validation', () => {
  it('accepts a valid change payload', () => {
    expect(changePasswordSchema.safeParse({
      currentPassword: 'old-password-1', newPassword: 'new-password-2', confirmPassword: 'new-password-2',
    }).success).toBe(true);
  });
  it('rejects a short new password', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'old-password-1', newPassword: 'short' }).success).toBe(false);
  });
  it('rejects mismatched confirmation and reusing the current password', () => {
    expect(changePasswordSchema.safeParse({
      currentPassword: 'old-password-1', newPassword: 'new-password-2', confirmPassword: 'different-22',
    }).success).toBe(false);
    expect(changePasswordSchema.safeParse({
      currentPassword: 'same-password-1', newPassword: 'same-password-1',
    }).success).toBe(false);
  });
});

describe('password hashing (bcrypt)', () => {
  it('hashes and verifies, rejects wrong password', async () => {
    const hash = await hashPassword('correct horse battery staple');
    expect(hash).not.toContain('correct horse');
    expect(await verifyPassword('correct horse battery staple', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
});

describe('requireAdmin middleware', () => {
  const mockRes = () => {
    const res = { statusCode: 0, body: undefined as unknown } as { statusCode: number; body: unknown; status: (c: number) => unknown; json: (b: unknown) => unknown };
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.json = (b: unknown) => { res.body = b; return res; };
    return res;
  };
  it('rejects requests without a cookie', async () => {
    const res = mockRes(); let nextCalled = false;
    await requireAdmin({ cookies: {} } as never, res as unknown as Response, () => { nextCalled = true; });
    expect(res.statusCode).toBe(401); expect(nextCalled).toBe(false);
  });
  it('rejects a tampered token', async () => {
    const res = mockRes(); let nextCalled = false;
    await requireAdmin({ cookies: { [COOKIE_NAME]: 'tampered.token.value' } } as never, res as unknown as Response, () => { nextCalled = true; });
    expect(res.statusCode).toBe(401); expect(nextCalled).toBe(false);
  });
  it('signs tokens with role, subject and token version claims', () => {
    const token = signAdminToken({ id: '507f1f77bcf86cd799439011', email: 'aranyan098@gmail.com', tokenVersion: 3 });
    const payload = jwt.decode(token) as jwt.JwtPayload;
    expect(payload.role).toBe('admin');
    expect(payload.sub).toBe('507f1f77bcf86cd799439011');
    expect(payload.tv).toBe(3);
  });
  it('rejects a well-signed token whose subject is not a real admin id', async () => {
    const token = signAdminToken({ id: 'admin1', email: 'aranyan098@gmail.com' });
    const res = mockRes(); let nextCalled = false;
    await requireAdmin({ cookies: { [COOKIE_NAME]: token } } as never, res as unknown as Response, () => { nextCalled = true; });
    expect(res.statusCode).toBe(401); expect(nextCalled).toBe(false);
  });
});

describe('HTTP surface (no Mongo required)', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200); expect(res.body.ok).toBe(true);
  });
  it('admin routes reject unauthenticated requests', async () => {
    const app = createApp();
    for (const path of ['/api/admin/me', '/api/admin/messages', '/api/admin/site']) {
      const res = await request(app).get(path);
      expect(res.status, path).toBe(401);
    }
    const change = await request(app).post('/api/admin/change-password')
      .send({ currentPassword: 'whatever-123', newPassword: 'brand-new-pass-1', confirmPassword: 'brand-new-pass-1' });
    expect(change.status).toBe(401);
  });
  it('invalid contact payload is rejected with 400 before touching the DB', async () => {
    const res = await request(createApp()).post('/api/contact').send({ name: 'A', email: 'bad', message: 'hi' });
    expect(res.status).toBe(400);
    expect(String(res.body.error)).toContain('email');
  });
  it('unknown API route returns JSON 404', async () => {
    const res = await request(createApp()).get('/api/does-not-exist');
    expect(res.status).toBe(404);
  });
});
