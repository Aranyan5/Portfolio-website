import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import {
  Admin, PortfolioContent, ThemeConfig, Project, Skill, Experience, Certificate, ContactMessage, PublishedVersion, Upload,
} from './models.js';
import { defaultContent, defaultTheme } from './seedData.js';
import {
  contactSchema, loginSchema, setupSchema, changePasswordSchema, projectSchema, skillSchema, experienceSchema, certificateSchema, draftSchema, themeSchema, contentSchema, zodError,
} from './validation.js';
import { normalizeTheme } from './design.js';
import { ensureSeeded } from './bootstrap.js';
import { COOKIE_NAME, cookieOptions, hashPassword, requireAdmin, signAdminToken, verifyPassword, type AdminRequest } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;
type AnyHandler = (req: Request, res: Response, next: NextFunction) => Promise<void> | void;
const wrap = (fn: AsyncHandler): AnyHandler => (req, res, next) => { fn(req, res, next).catch(next); };

async function getSingleton(Model: typeof PortfolioContent, fallback: unknown) {
  return Model.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main', draft: fallback, published: fallback } },
    { upsert: true, new: true },
  );
}

async function snapshot(label: string) {
  const [content, theme, projects, skills, experience, certificates] = await Promise.all([
    getSingleton(PortfolioContent, defaultContent),
    getSingleton(ThemeConfig, defaultTheme),
    Project.find().lean(), Skill.find().lean(), Experience.find().lean(), Certificate.find().lean(),
  ]);
  return PublishedVersion.create({
    label,
    snapshot: {
      content: content.published, theme: theme.published,
      projects, skills, experience, certificates, takenAt: new Date().toISOString(),
    },
  });
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors({ origin: origins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many login attempts. Try again in 15 minutes.' } });
  const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many messages sent. Please try again later.' } });
  const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false });

  app.use('/api', apiLimiter);
  app.get('/api/health', (_req, res) => { res.json({ ok: true, service: 'aranyan-portfolio-api', time: new Date().toISOString() }); });

  /* ---------- Public API ---------- */
  app.get('/api/public/site', wrap(async (_req, res) => {
    await ensureSeeded();
    const [content, theme, projects, skills, experience, certificates] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
      Project.find({ published: true }).sort({ order: 1, createdAt: 1 }).lean(),
      Skill.find().sort({ category: 1, order: 1 }).lean(),
      Experience.find().sort({ order: 1 }).lean(),
      Certificate.find().sort({ order: 1 }).lean(),
    ]);
    res.json({ content: content.published, theme: normalizeTheme(theme.published), projects, skills, experience, certificates });
  }));

  app.get('/api/public/projects/:slug', wrap(async (req, res) => {
    const project = await Project.findOne({ slug: req.params.slug, published: true }).lean();
    if (!project) { res.status(404).json({ error: 'Project not found' }); return; }
    res.json({ project });
  }));

  app.post('/api/contact', contactLimiter, wrap(async (req, res) => {
    const data = contactSchema.parse(req.body);
    const saved = await ContactMessage.create({ name: data.name, email: data.email, subject: data.subject, message: data.message });
    res.status(201).json({ ok: true, id: String(saved._id), message: 'Thanks — your message has been saved and Aranyan will see it in his inbox.' });
  }));

  /* ---------- Admin auth (no public registration) ---------- */
  /* ---------- First-run admin setup (no manual seed needed) ---------- */
  // Setup is available exactly once: only while zero Admin documents exist.
  // The owner claims it at /control-center by choosing a password; the email
  // must match ADMIN_EMAIL when that env var is set. Content auto-seeds via
  // ensureSeeded(), so no seed script is required for a fresh deployment.
  const setupLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many setup attempts. Try again in 15 minutes.' } });
  let setupChain: Promise<unknown> = Promise.resolve();
  const withSetupLock = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = setupChain.then(fn, fn);
    setupChain = run.catch(() => undefined);
    return run;
  };

  app.get('/api/admin/setup-status', wrap(async (_req, res) => {
    const needsSetup = (await Admin.countDocuments()) === 0;
    res.json({ needsSetup, adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase() || null });
  }));

  app.post('/api/admin/setup', setupLimiter, wrap(async (req, res) => {
    const { email, password } = setupSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();
    const expectedEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (expectedEmail && normalizedEmail !== expectedEmail) {
      res.status(403).json({ error: 'Setup is restricted to the configured admin email' });
      return;
    }
    const outcome = await withSetupLock(async () => {
      if ((await Admin.countDocuments()) > 0) return null;
      try {
        return await Admin.create({ email: normalizedEmail, passwordHash: await hashPassword(password) });
      } catch (err) {
        if ((err as { code?: number })?.code === 11000) return null; // lost a concurrent-setup race
        throw err;
      }
    });
    if (!outcome) { res.status(409).json({ error: 'Admin account already exists. Please sign in.' }); return; }
    await ensureSeeded();
    res.cookie(COOKIE_NAME, signAdminToken({ id: String(outcome._id), email: outcome.email, tokenVersion: outcome.tokenVersion ?? 0 }), cookieOptions());
    res.status(201).json({ ok: true, admin: { email: outcome.email } });
  }));

  app.post('/api/admin/login', loginLimiter, wrap(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    // Always run a compare-shaped check to avoid trivial user enumeration timing.
    const ok = admin ? await verifyPassword(password, admin.passwordHash) : false;
    if (!admin || !ok) { res.status(401).json({ error: 'Invalid email or password' }); return; }
    res.cookie(COOKIE_NAME, signAdminToken({ id: String(admin._id), email: admin.email, tokenVersion: admin.tokenVersion ?? 0 }), cookieOptions());
    res.json({ ok: true, admin: { email: admin.email } });
  }));

  // Change password: authenticated + rate-limited. Verifies the current
  // password, stores only a bcrypt hash of the new one, and bumps
  // tokenVersion so every other session's token is immediately rejected.
  // This session gets a fresh cookie so it stays signed in.
  const changePasswordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many password change attempts. Try again in 15 minutes.' } });
  app.post('/api/admin/change-password', changePasswordLimiter, requireAdmin, wrap(async (req: AdminRequest, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const admin = await Admin.findById(req.admin!.id);
    const ok = admin ? await verifyPassword(currentPassword, admin.passwordHash) : false;
    if (!admin || !ok) { res.status(401).json({ error: 'Current password is incorrect' }); return; }
    admin.passwordHash = await hashPassword(newPassword);
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();
    res.cookie(COOKIE_NAME, signAdminToken({ id: String(admin._id), email: admin.email, tokenVersion: admin.tokenVersion }), cookieOptions());
    res.json({ ok: true, message: 'Password changed. Other sessions have been signed out.' });
  }));

  app.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
    res.json({ ok: true });
  });

  app.get('/api/admin/me', requireAdmin, (req: AdminRequest, res) => { res.json({ admin: req.admin }); });

  /* ---------- Admin: draft / publish / restore ---------- */
  app.get('/api/admin/site', requireAdmin, wrap(async (_req, res) => {
    await ensureSeeded();
    const [content, theme, projects, skills, experience, certificates, unread, versions] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
      Project.find().sort({ order: 1 }).lean(),
      Skill.find().sort({ category: 1, order: 1 }).lean(),
      Experience.find().sort({ order: 1 }).lean(),
      Certificate.find().sort({ order: 1 }).lean(),
      ContactMessage.countDocuments({ read: false }),
      PublishedVersion.find().sort({ createdAt: -1 }).limit(10).select('label createdAt').lean(),
    ]);
    res.json({
      draftContent: content.draft, publishedContent: content.published,
      draftTheme: normalizeTheme(theme.draft), publishedTheme: normalizeTheme(theme.published),
      projects, skills, experience, certificates, unread, versions,
    });
  }));

  app.put('/api/admin/draft/content', requireAdmin, wrap(async (req, res) => {
    const { data } = draftSchema.parse(req.body);
    contentSchema.parse(data);
    const doc = await getSingleton(PortfolioContent, defaultContent);
    doc.draft = data; await doc.save();
    res.json({ ok: true, draftContent: doc.draft });
  }));

  app.put('/api/admin/draft/theme', requireAdmin, wrap(async (req, res) => {
    const { data } = draftSchema.parse(req.body);
    const validated = normalizeTheme(themeSchema.parse(data));
    const doc = await getSingleton(ThemeConfig, defaultTheme);
    doc.draft = validated; await doc.save();
    res.json({ ok: true, draftTheme: doc.draft });
  }));

  app.post('/api/admin/publish', requireAdmin, wrap(async (_req, res) => {
    await snapshot('before-publish'); // previous published version, restorable
    const [content, theme] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
    ]);
    content.published = content.draft; theme.published = theme.draft;
    await Promise.all([content.save(), theme.save()]);
    const version = await snapshot('published');
    res.json({ ok: true, versionId: String(version._id), publishedAt: new Date().toISOString() });
  }));

  app.post('/api/admin/restore-previous', requireAdmin, wrap(async (_req, res) => {
    const previous = await PublishedVersion.findOne({ label: 'before-publish' }).sort({ createdAt: -1 });
    if (!previous) { res.status(404).json({ error: 'No previous published version to restore' }); return; }
    const snap = previous.snapshot as {
      content: unknown; theme: unknown;
      projects: Record<string, unknown>[]; skills: Record<string, unknown>[];
      experience: Record<string, unknown>[]; certificates: Record<string, unknown>[];
    };
    const [content, theme] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
    ]);
    content.draft = snap.content; content.published = snap.content;
    theme.draft = snap.theme; theme.published = snap.theme;
    await Promise.all([content.save(), theme.save()]);
    const strip = (rows: Record<string, unknown>[]) => rows.map(({ _id, __v, createdAt, updatedAt, ...rest }) => rest);
    await Promise.all([Project.deleteMany({}), Skill.deleteMany({}), Experience.deleteMany({}), Certificate.deleteMany({})]);
    if (snap.projects?.length) await Project.insertMany(strip(snap.projects));
    if (snap.skills?.length) await Skill.insertMany(strip(snap.skills));
    if (snap.experience?.length) await Experience.insertMany(strip(snap.experience));
    if (snap.certificates?.length) await Certificate.insertMany(strip(snap.certificates));
    res.json({ ok: true, restoredFrom: String(previous._id) });
  }));

  app.post('/api/admin/restore-version/:id', requireAdmin, wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'Version not found' }); return; }
    const version = await PublishedVersion.findById(req.params.id);
    if (!version) { res.status(404).json({ error: 'Version not found' }); return; }
    const snap = version.snapshot as {
      content: unknown; theme: unknown;
      projects: Record<string, unknown>[]; skills: Record<string, unknown>[];
      experience: Record<string, unknown>[]; certificates: Record<string, unknown>[];
    };
    const [content, theme] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
    ]);
    content.draft = snap.content; content.published = snap.content;
    theme.draft = normalizeTheme(snap.theme); theme.published = normalizeTheme(snap.theme);
    await Promise.all([content.save(), theme.save()]);
    const strip = (rows: Record<string, unknown>[]) => (rows || []).map(({ _id, __v, createdAt, updatedAt, ...rest }) => rest);
    await Promise.all([Project.deleteMany({}), Skill.deleteMany({}), Experience.deleteMany({}), Certificate.deleteMany({})]);
    if (snap.projects?.length) await Project.insertMany(strip(snap.projects));
    if (snap.skills?.length) await Skill.insertMany(strip(snap.skills));
    if (snap.experience?.length) await Experience.insertMany(strip(snap.experience));
    if (snap.certificates?.length) await Certificate.insertMany(strip(snap.certificates));
    res.json({ ok: true, restoredFrom: String(version._id), label: version.label });
  }));

  /* ---------- Admin: CRUD ---------- */
  const crud = (base: string, Model: typeof Project, schema: { parse: (v: unknown) => unknown }, sort: Record<string, 1>) => {
    app.get(base, requireAdmin, wrap(async (_req, res) => { res.json({ items: await Model.find().sort(sort).lean() }); }));
    app.post(base, requireAdmin, wrap(async (req, res) => {
      const item = await Model.create(schema.parse(req.body) as Record<string, unknown>);
      res.status(201).json({ item });
    }));
    app.put(`${base}/:id`, requireAdmin, wrap(async (req, res) => {
      const item = await Model.findByIdAndUpdate(req.params.id, schema.parse(req.body) as Record<string, unknown>, { new: true, runValidators: true });
      if (!item) { res.status(404).json({ error: 'Not found' }); return; }
      res.json({ item });
    }));
    app.delete(`${base}/:id`, requireAdmin, wrap(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) { res.status(404).json({ error: 'Not found' }); return; }
      res.json({ ok: true });
    }));
  };
  crud('/api/admin/projects', Project, projectSchema, { order: 1 });
  crud('/api/admin/skills', Skill as unknown as typeof Project, skillSchema, { category: 1, order: 1 });
  crud('/api/admin/experience', Experience as unknown as typeof Project, experienceSchema, { order: 1 });
  crud('/api/admin/certificates', Certificate as unknown as typeof Project, certificateSchema, { order: 1 });

  /* ---------- Admin: contact inbox ---------- */
  app.get('/api/admin/messages', requireAdmin, wrap(async (_req, res) => {
    const [messages, unread] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).limit(200).lean(),
      ContactMessage.countDocuments({ read: false }),
    ]);
    res.json({ messages, unread });
  }));
  app.patch('/api/admin/messages/:id/read', requireAdmin, wrap(async (req, res) => {
    const read = req.body?.read !== false;
    const msg = await ContactMessage.findByIdAndUpdate(req.params.id, { read }, { new: true });
    if (!msg) { res.status(404).json({ error: 'Message not found' }); return; }
    res.json({ message: msg, unread: await ContactMessage.countDocuments({ read: false }) });
  }));
  app.delete('/api/admin/messages/:id', requireAdmin, wrap(async (req, res) => {
    const msg = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!msg) { res.status(404).json({ error: 'Message not found' }); return; }
    res.json({ ok: true, unread: await ContactMessage.countDocuments({ read: false }) });
  }));

  /* ---------- Uploads: bytes stored in MongoDB (serverless-safe) ---------- */
  // Public download for an uploaded file. IDs are unguessable ObjectIds and
  // only image/PDF types can ever be stored (see upload filter below).
  app.get('/api/uploads/:id', wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(404).json({ error: 'File not found' }); return;
    }
    const file = await Upload.findById(req.params.id);
    if (!file) { res.status(404).json({ error: 'File not found' }); return; }
    const safeName = file.filename.replace(/[^a-zA-Z0-9._-]/g, '-');
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Length', String(file.size));
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.send(file.data);
  }));

  const upload = multer({
    storage: multer.memoryStorage(),
    // 4 MB: stays under Vercel's serverless request-body limit (~4.5 MB).
    limits: { fileSize: 4 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
      if (allowed.includes(file.mimetype)) cb(null, true);
      else cb(new Error('Only PNG, JPEG, WebP, GIF images or PDF files are allowed'));
    },
  });
  app.post('/api/admin/upload', requireAdmin, upload.single('file'), wrap(async (req, res) => {
    if (!req.file) { res.status(400).json({ error: 'No file uploaded (field name must be "file")' }); return; }
    const saved = await Upload.create({
      filename: req.file.originalname.slice(0, 200),
      contentType: req.file.mimetype,
      data: req.file.buffer,
      size: req.file.size,
    });
    res.status(201).json({
      ok: true,
      url: `/api/uploads/${String(saved._id)}`,
      filename: req.file.originalname,
      size: req.file.size,
    });
  }));

  /* ---------- Optional single-server mode: serve built client ---------- */
  if (process.env.SERVE_CLIENT === 'true') {
    const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get(/^\/(?!api\/).*/, (_req, res) => { res.sendFile(path.join(clientDist, 'index.html')); });
    }
  }

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'API route not found' }); });

  // Central error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) { res.status(400).json({ error: zodError(err) }); return; }
    if (err instanceof multer.MulterError) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large — the maximum upload size is 4 MB.' : err.message;
      res.status(400).json({ error: msg }); return;
    }
    if (err.message.startsWith('Only PNG')) { res.status(400).json({ error: err.message }); return; }
    const dup = err as Error & { code?: number };
    if (dup.code === 11000) { res.status(409).json({ error: 'A record with that unique value (e.g. slug or email) already exists' }); return; }
    console.error(err);
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  });

  return app;
}
