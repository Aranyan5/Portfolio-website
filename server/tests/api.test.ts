import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import { contactSchema, loginSchema, setupSchema, changePasswordSchema, projectSchema, themeSchema, contentSchema } from '../src/validation';
import { normalizeTheme, V3_THEME } from '../src/design';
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

describe('first-run setup validation', () => {
  it('accepts a valid setup payload', () => {
    expect(setupSchema.safeParse({
      email: 'aranyan098@gmail.com', password: 'a-long-password', confirmPassword: 'a-long-password',
    }).success).toBe(true);
  });
  it('rejects short and mismatched passwords', () => {
    expect(setupSchema.safeParse({
      email: 'aranyan098@gmail.com', password: 'short', confirmPassword: 'short',
    }).success).toBe(false);
    expect(setupSchema.safeParse({
      email: 'aranyan098@gmail.com', password: 'a-long-password', confirmPassword: 'different-pass',
    }).success).toBe(false);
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

describe('vibrant coastal design config', () => {
  it('accepts a valid Visual Studio theme', () => {
    expect(themeSchema.safeParse({ ...V3_THEME }).success).toBe(true);
  });
  it('rejects out-of-range / invalid design values', () => {
    expect(themeSchema.safeParse({ cardRadius: 999 }).success).toBe(false);
    expect(themeSchema.safeParse({ accent: 'red; background:url(x)' }).success).toBe(false);
    expect(themeSchema.safeParse({ animationPreset: 'wild' }).success).toBe(false);
    expect(themeSchema.safeParse({ glassOpacity: 2 }).success).toBe(false);
  });
  it('upgrades a pre-V3 theme to the vibrant coastal palette, keeping layout choices', () => {
    const old = { bg: '#0F1416', accent: '#6FA8A0', cardRadius: 4, sectionSpacing: 96, containerWidth: 1100, animationsEnabled: false };
    const upgraded = normalizeTheme(old);
    expect(upgraded.designVersion).toBe(4);
    expect(upgraded.bg).toBe('#081114');
    expect(upgraded.accent).toBe('#2DD4BF');
    expect(upgraded.accent2).toBe('#8B9DFF');
    expect(upgraded.accent3).toBe('#EFC27F');
    expect(upgraded.cardRadius).toBe(18);
    expect(upgraded.sectionSpacing).toBe(96);
    expect(upgraded.containerWidth).toBe(1100);
    expect(upgraded.animationsEnabled).toBe(false);
  });
  it('upgrades untouched V3 defaults to vibrant coastal, preserving admin-chosen colours', () => {
    const t = normalizeTheme({
      designVersion: 3, bg: '#090B10', accent: '#FF0000', accent2: '#22D3EE',
      gradientFrom: '#8B5CF6', glowIntensity: 0.9, particleDensity: 1,
    });
    expect(t.designVersion).toBe(4);
    expect(t.bg).toBe('#081114'); // untouched default -> vibrant
    expect(t.accent).toBe('#FF0000'); // admin-chosen -> preserved
    expect(t.accent2).toBe('#8B9DFF');
    expect(t.gradientFrom).toBe('#2DD4BF');
    expect(t.accent3).toBe('#EFC27F');
    expect(t.glowIntensity).toBe(0.9); // admin-chosen -> preserved
    expect(t.particleDensity).toBe(1.2); // untouched -> vibrant
  });
  it('keeps a current theme intact and fills missing fields', () => {
    const t = normalizeTheme({ designVersion: 4, bg: '#000000' });
    expect(t.bg).toBe('#000000');
    expect(t.glassOpacity).toBe(V3_THEME.glassOpacity);
  });
  it('validates section order', () => {
    expect(contentSchema.safeParse({ sectionsOrder: ['hero', 'projects', 'about'], hiddenSections: ['skills'] }).success).toBe(true);
    expect(contentSchema.safeParse({ sectionsOrder: ['hero', 'hero'] }).success).toBe(false);
    expect(contentSchema.safeParse({ sectionsOrder: ['nope'] }).success).toBe(false);
  });
});

describe('Vercel API rewrite URL reconstruction (api/_url.mjs)', () => {
  it('rebuilds nested API paths from __path', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api/index?__path=admin/login')).toBe('/api/admin/login');
    expect(reconstructApiUrl('/api/index?__path=admin/me')).toBe('/api/admin/me');
    expect(reconstructApiUrl('/api/index?__path=public/site')).toBe('/api/public/site');
    expect(reconstructApiUrl('/api/index?__path=health')).toBe('/api/health');
    expect(reconstructApiUrl('/api/index?__path=admin/messages/abc123/read')).toBe('/api/admin/messages/abc123/read');
  });
  it('preserves other query params and drops __path', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api/index?__path=public/projects/my-slug&ref=home')).toBe('/api/public/projects/my-slug?ref=home');
    expect(reconstructApiUrl('/api/index?page=2&__path=admin/messages')).toBe('/api/admin/messages?page=2');
  });
  it('leaves bare /api and direct hits unchanged', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api')).toBe('/api');
    expect(reconstructApiUrl('/api/health')).toBe('/api/health');
    expect(reconstructApiUrl('/api/index?__path=')).toBe('/api');
    expect(reconstructApiUrl(undefined)).toBe('/api');
  });
  it('cannot escape the /api prefix via dot segments', async () => {
    // @ts-expect-error plain .mjs helper shared with the Vercel function
    const { reconstructApiUrl } = await import('../../api/_url.mjs');
    expect(reconstructApiUrl('/api/index?__path=../admin/login')).toBe('/api/admin/login');
    expect(reconstructApiUrl('/api/index?__path=../../etc/passwd')).toBe('/api/etc/passwd');
    expect(reconstructApiUrl('/api/index?__path=%2e%2e%2fadmin')).toBe('/api/admin');
  });
});
