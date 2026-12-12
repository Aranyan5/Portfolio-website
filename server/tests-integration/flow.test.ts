import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app';
import { Admin, PortfolioContent, ThemeConfig, Project, Skill, Experience, Certificate } from '../src/models';
import { defaultContent, defaultTheme, seedProjects, seedSkills, seedExperience, seedCertificates } from '../src/seedData';
import { hashPassword } from '../src/auth';

/**
 * Full-flow integration test against an in-memory MongoDB:
 * seed → public site → contact submission → admin login → inbox →
 * draft edit → publish → public reflects it → restore previous → upload.
 * Run with: npm run test:integration   (downloads a mongod binary on first run)
 */
let mongo: MongoMemoryServer;
const app = createApp();
const agent = request.agent(app);

beforeAll(async () => {
  process.env.JWT_SECRET = 'integration-secret-at-least-16-chars';
  process.env.NODE_ENV = 'test';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Admin.create({ email: 'aranyan098@gmail.com', passwordHash: await hashPassword('test-admin-password') });
  await PortfolioContent.create({ key: 'main', draft: defaultContent, published: defaultContent });
  await ThemeConfig.create({ key: 'main', draft: defaultTheme, published: defaultTheme });
  await Project.insertMany(seedProjects);
  await Skill.insertMany(seedSkills);
  await Experience.insertMany(seedExperience);
  await Certificate.insertMany(seedCertificates);
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('public site + contact → live inbox', () => {
  it('serves published content with Aranyan’s real data', async () => {
    const res = await request(app).get('/api/public/site');
    expect(res.status).toBe(200);
    expect(res.body.content.hero.headline).toBe('Aranyan T.');
    expect(res.body.theme.bg).toBe('#081114'); // vibrant coastal ink-teal
    expect(res.body.theme.accent).toBe('#2DD4BF');
    expect(res.body.theme.accent2).toBe('#8B9DFF');
    expect(res.body.theme.headingFont).toContain('Inter');
    expect(res.body.theme.fontFamily).toContain('Inter');
    expect(res.body.projects).toHaveLength(4);
    expect(res.body.skills.length).toBeGreaterThan(20);
    expect(res.body.certificates).toHaveLength(7);
  });

  it('rejects wrong admin password, accepts correct one with HttpOnly cookie', async () => {
    const bad = await agent.post('/api/admin/login').send({ email: 'aranyan098@gmail.com', password: 'wrong-password' });
    expect(bad.status).toBe(401);
    const ok = await agent.post('/api/admin/login').send({ email: 'aranyan098@gmail.com', password: 'test-admin-password' });
    expect(ok.status).toBe(200);
    expect(String(ok.headers['set-cookie'])).toContain('HttpOnly');
    const me = await agent.get('/api/admin/me');
    expect(me.body.admin.email).toBe('aranyan098@gmail.com');
  });

  it('saves a contact submission and shows it unread in the inbox', async () => {
    const res = await request(app).post('/api/contact').send({
      name: 'Jane Recruiter', email: 'jane@example.com', subject: 'Data internship',
      message: 'Hello Aranyan, we would love to discuss an internship.',
    });
    expect(res.status).toBe(201);
    const inbox = await agent.get('/api/admin/messages');
    expect(inbox.body.unread).toBe(1);
    expect(inbox.body.messages[0].subject).toBe('Data internship');
    const id = inbox.body.messages[0]._id;
    const read = await agent.patch(`/api/admin/messages/${id}/read`).send({ read: true });
    expect(read.body.unread).toBe(0);
  });
});

describe('draft → publish → restore', () => {
  it('draft edits are not public until published, then restore rolls back', async () => {
    const site = await agent.get('/api/admin/site');
    const draft = structuredClone(site.body.draftContent);
    draft.hero.headline = 'Aranyan T. — Updated';
    const save = await agent.put('/api/admin/draft/content').send({ data: draft });
    expect(save.status).toBe(200);

    let pub = await request(app).get('/api/public/site');
    expect(pub.body.content.hero.headline).toBe('Aranyan T.');

    const publish = await agent.post('/api/admin/publish');
    expect(publish.status).toBe(200);
    pub = await request(app).get('/api/public/site');
    expect(pub.body.content.hero.headline).toBe('Aranyan T. — Updated');

    const restore = await agent.post('/api/admin/restore-previous');
    expect(restore.status).toBe(200);
    pub = await request(app).get('/api/public/site');
    expect(pub.body.content.hero.headline).toBe('Aranyan T.');
    expect(pub.body.projects).toHaveLength(4);
  });

  it('Visual Studio theme validates, publishes, section order + version restore work', async () => {
    const site = await agent.get('/api/admin/site');
    expect(site.body.draftTheme.designVersion).toBe(4);
    expect(site.body.draftTheme.bg).toBe('#081114');

    const bad = await agent.put('/api/admin/draft/theme').send({ data: { ...site.body.draftTheme, cardRadius: 999 } });
    expect(bad.status).toBe(400);

    const theme = { ...site.body.draftTheme, accent: '#22D3EE', glassOpacity: 0.4, animationPreset: 'subtle' };
    expect((await agent.put('/api/admin/draft/theme').send({ data: theme })).status).toBe(200);

    const content = structuredClone(site.body.draftContent);
    content.sectionsOrder = ['hero', 'projects', 'about', 'skills', 'experience', 'certifications', 'contact'];
    content.hiddenSections = ['certifications'];
    expect((await agent.put('/api/admin/draft/content').send({ data: content })).status).toBe(200);
    const badOrder = await agent.put('/api/admin/draft/content').send({ data: { ...content, sectionsOrder: ['hero', 'hero'] } });
    expect(badOrder.status).toBe(400);

    expect((await agent.post('/api/admin/publish')).status).toBe(200);
    let pub = await request(app).get('/api/public/site');
    expect(pub.body.theme.accent).toBe('#22D3EE');
    expect(pub.body.theme.glassOpacity).toBe(0.4);
    expect(pub.body.content.sectionsOrder[1]).toBe('projects');
    expect(pub.body.content.hiddenSections).toContain('certifications');

    const after = await agent.get('/api/admin/site');
    const version = after.body.versions.find((v: { label: string }) => v.label === 'before-publish');
    expect(version).toBeTruthy();
    const restored = await agent.post(`/api/admin/restore-version/${version._id}`);
    expect(restored.status).toBe(200);
    pub = await request(app).get('/api/public/site');
    expect(pub.body.content.sectionsOrder[1]).toBe('about');
    expect((await agent.post('/api/admin/restore-version/not-an-id')).status).toBe(404);
  });

  it('admin CRUD creates and deletes a project', async () => {
    const created = await agent.post('/api/admin/projects').send({
      slug: 'integration-project', title: 'Integration Project', summary: 's', description: 'd',
      tags: ['TypeScript'], category: 'Software', githubUrl: 'https://github.com/Aranyan5',
      liveUrl: '', imageUrl: '', featured: false, order: 99, published: true,
    });
    expect(created.status).toBe(201);
    const detail = await request(app).get('/api/public/projects/integration-project');
    expect(detail.status).toBe(200);
    const del = await agent.delete(`/api/admin/projects/${created.body.item._id}`);
    expect(del.status).toBe(200);
  });

  it('stores an upload in MongoDB, serves it publicly, rejects bad type/oversize', async () => {
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
    const ok = await agent.post('/api/admin/upload').attach('file', png, { filename: 'test.png', contentType: 'image/png' });
    expect(ok.status).toBe(201);
    expect(ok.body.url).toMatch(/^\/api\/uploads\/[a-f0-9]{24}$/);

    // Public download: correct type, cache headers, exact bytes.
    const download = await request(app).get(ok.body.url).buffer(true).parse((res, cb) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    });
    expect(download.status).toBe(200);
    expect(download.headers['content-type']).toContain('image/png');
    expect(download.headers['cache-control']).toContain('immutable');
    expect(Buffer.compare(download.body as Buffer, png)).toBe(0);

    // Unknown / malformed ids 404 as JSON.
    expect((await request(app).get('/api/uploads/507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await request(app).get('/api/uploads/not-an-id')).status).toBe(404);

    const bad = await agent.post('/api/admin/upload').attach('file', Buffer.from('echo hi'), { filename: 'evil.sh', contentType: 'application/x-sh' });
    expect(bad.status).toBe(400);

    const oversize = Buffer.alloc(4 * 1024 * 1024 + 1, 1);
    const tooBig = await agent.post('/api/admin/upload').attach('file', oversize, { filename: 'big.png', contentType: 'image/png' });
    expect(tooBig.status).toBe(400);
    expect(String(tooBig.body.error)).toContain('4 MB');
  });

  it('logout clears the session', async () => {
    await agent.post('/api/admin/logout');
    const me = await agent.get('/api/admin/me');
    expect(me.status).toBe(401);
  });
});

describe('change password', () => {
  it('rejects unauthenticated, wrong-current, short and mismatched attempts', async () => {
    const unauth = await request(app).post('/api/admin/change-password')
      .send({ currentPassword: 'test-admin-password', newPassword: 'new-admin-password', confirmPassword: 'new-admin-password' });
    expect(unauth.status).toBe(401);

    const login = await agent.post('/api/admin/login').send({ email: 'aranyan098@gmail.com', password: 'test-admin-password' });
    expect(login.status).toBe(200);

    const wrong = await agent.post('/api/admin/change-password')
      .send({ currentPassword: 'not-the-password', newPassword: 'new-admin-password', confirmPassword: 'new-admin-password' });
    expect(wrong.status).toBe(401);

    const short = await agent.post('/api/admin/change-password')
      .send({ currentPassword: 'test-admin-password', newPassword: 'short', confirmPassword: 'short' });
    expect(short.status).toBe(400);

    const mismatch = await agent.post('/api/admin/change-password')
      .send({ currentPassword: 'test-admin-password', newPassword: 'new-admin-password', confirmPassword: 'different-password' });
    expect(mismatch.status).toBe(400);
  });

  it('changes the password, revokes old tokens, old login fails and new succeeds', async () => {
    // A second "session" holding a token issued before the change.
    const other = request.agent(app);
    const otherLogin = await other.post('/api/admin/login').send({ email: 'aranyan098@gmail.com', password: 'test-admin-password' });
    expect(otherLogin.status).toBe(200);
    expect((await other.get('/api/admin/me')).status).toBe(200);

    const changed = await agent.post('/api/admin/change-password')
      .send({ currentPassword: 'test-admin-password', newPassword: 'new-admin-password', confirmPassword: 'new-admin-password' });
    expect(changed.status).toBe(200);
    expect(String(changed.headers['set-cookie'])).toContain('HttpOnly');

    // Current session stays signed in via the reissued cookie…
    expect((await agent.get('/api/admin/me')).status).toBe(200);
    // …but the pre-change token from the other session is now rejected.
    expect((await other.get('/api/admin/me')).status).toBe(401);

    const oldLogin = await request(app).post('/api/admin/login')
      .send({ email: 'aranyan098@gmail.com', password: 'test-admin-password' });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post('/api/admin/login')
      .send({ email: 'aranyan098@gmail.com', password: 'new-admin-password' });
    expect(newLogin.status).toBe(200);

    // Restore the original password for cleanliness.
    const restored = await agent.post('/api/admin/change-password')
      .send({ currentPassword: 'new-admin-password', newPassword: 'test-admin-password', confirmPassword: 'test-admin-password' });
    expect(restored.status).toBe(200);
  });
});


describe('first-run setup + auto-seed (no manual seed)', () => {
  it('auto-seeds content, creates admin once via setup, then login works', async () => {
    // Simulate a fresh production database.
    await Promise.all([
      Admin.deleteMany({}), PortfolioContent.deleteMany({}), ThemeConfig.deleteMany({}),
      Project.deleteMany({}), Skill.deleteMany({}), Experience.deleteMany({}), Certificate.deleteMany({}),
    ]);
    process.env.ADMIN_EMAIL = 'aranyan098@gmail.com';
    const fresh = request.agent(app);

    const status = await fresh.get('/api/admin/setup-status');
    expect(status.status).toBe(200);
    expect(status.body.needsSetup).toBe(true);
    expect(status.body.adminEmail).toBe('aranyan098@gmail.com');

    // Public site auto-seeds defaults on an empty DB.
    const site = await fresh.get('/api/public/site');
    expect(site.status).toBe(200);
    expect(site.body.content.hero.headline).toBe('Aranyan T.');
    expect(site.body.projects).toHaveLength(4);
    expect(site.body.skills.length).toBeGreaterThan(20);
    expect(site.body.certificates).toHaveLength(7);

    // Auto-seed must not overwrite existing data.
    const contentDoc = await PortfolioContent.findOne({ key: 'main' });
    const published = contentDoc!.published as { hero: { headline: string } };
    published.hero.headline = 'Edited Headline';
    contentDoc!.markModified('published');
    await contentDoc!.save();
    const siteAgain = await fresh.get('/api/public/site');
    expect(siteAgain.body.content.hero.headline).toBe('Edited Headline');
    expect(await Project.countDocuments()).toBe(4);

    // Wrong email, short password and mismatch are rejected; still no admin.
    const wrongEmail = await fresh.post('/api/admin/setup').send({
      email: 'someone-else@example.com', password: 'a-long-password', confirmPassword: 'a-long-password',
    });
    expect(wrongEmail.status).toBe(403);
    const short = await fresh.post('/api/admin/setup').send({
      email: 'aranyan098@gmail.com', password: 'short', confirmPassword: 'short',
    });
    expect(short.status).toBe(400);
    const mismatch = await fresh.post('/api/admin/setup').send({
      email: 'aranyan098@gmail.com', password: 'a-long-password', confirmPassword: 'different-pass',
    });
    expect(mismatch.status).toBe(400);
    expect(await Admin.countDocuments()).toBe(0);

    // Correct setup creates the admin and signs in via HttpOnly cookie.
    const setup = await fresh.post('/api/admin/setup').send({
      email: 'Aranyan098@Gmail.com', password: 'a-long-password', confirmPassword: 'a-long-password',
    });
    expect(setup.status).toBe(201);
    expect(String(setup.headers['set-cookie'])).toContain('HttpOnly');
    const me = await fresh.get('/api/admin/me');
    expect(me.body.admin.email).toBe('aranyan098@gmail.com');

    // Setup is one-time only.
    const statusAfter = await fresh.get('/api/admin/setup-status');
    expect(statusAfter.body.needsSetup).toBe(false);
    const second = await request(app).post('/api/admin/setup').send({
      email: 'aranyan098@gmail.com', password: 'another-password', confirmPassword: 'another-password',
    });
    expect(second.status).toBe(409);
    expect(await Admin.countDocuments()).toBe(1);

    // Login with the created password works; wrong password fails.
    const badLogin = await request(app).post('/api/admin/login').send({
      email: 'aranyan098@gmail.com', password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);
    const goodLogin = await request(app).post('/api/admin/login').send({
      email: 'aranyan098@gmail.com', password: 'a-long-password',
    });
    expect(goodLogin.status).toBe(200);
    delete process.env.ADMIN_EMAIL;
  });
});
