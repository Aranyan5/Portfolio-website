# Aranyan T. — Full-Stack Developer Portfolio

A production-oriented, full-stack portfolio for **Aranyan T.** (B.Tech CSE, Big Data Analytics,
SRM Institute of Science and Technology, Tiruchirappalli) with a **private admin CMS** at
`/control-center`, a **live contact inbox**, and a **visual editor with draft → publish** —
no source-code edits or redeploys needed to change content, colours, typography, layout or animation.

- **Design (vibrant coastal dusk):** deep ink-teal `#081114/#0C1A1E/#122227`,
  luminous teal `#2DD4BF` + periwinkle `#8B9DFF` + sand `#EFC27F`, glassmorphism
  cards (18px radius, 350ms transitions), Inter typography, ambient gradient
  mesh + particles. Untouched V3 defaults auto-upgrade; admin-chosen colours
  are preserved. Neon violet/cyan remains available as an admin preset.
  Every colour, font, size and text is editable only from the password-protected
  admin portal — there are no public edit controls.
- **Animations:** parallax layers, cursor glow, kinetic skill marquee, clip/blur
  section reveals, animated gradient headings/borders, character hero reveal,
  scroll-spy nav indicator, directional
  page transitions, 3D tilt project cards, animated skill charts, scroll-drawn
  experience timeline, magnetic + ripple buttons, glowing contact border,
  custom loading screen. All gated by admin animation settings and
  `prefers-reduced-motion`.
- **Visual Studio admin:** design presets, layers (section reorder/hide),
  appearance (glass/blur/glow/gradient), typography, animation presets and
  per-effect toggles, undo/redo, desktop/tablet/mobile live preview,
  draft/publish, per-version restore. Design config is validated server-side
  and stored in MongoDB; pre-V3 themes auto-upgrade to the V3 palette.
- **Public site:** hero with profile photo + 3 résumé downloads, about/education, skills
  (category tabs + Recharts radar & bar charts), filterable/sortable projects with
  `/projects/:slug` detail pages, experience timeline, certifications, contact form.
- **Contact form is real:** submissions are validated, rate-limited, saved to MongoDB and
  appear live in the admin inbox (unread badge, auto-refresh every 15 s, mark read/reply/delete).
- **Admin CMS (separate “Admin portal” page linked from the public footer, at `/control-center`):** dashboard, inbox, content editor (every heading/
  paragraph, section order & visibility, photo/résumé upload), visual theme editor
  (typography, colours, spacing, radius, container, grid, animation), CRUD for
  projects/skills/experience/certificates, image/PDF uploads, desktop/mobile live preview,
  unsaved-changes indicator, save draft, publish with confirmation, restore previous version.

## Stack

| Layer | Tech |
|---|---|
| Client | React 19, TypeScript (strict), Vite, Tailwind CSS v4, React Router, Framer Motion, Recharts, Lucide |
| Server | Node 20+, Express 4, TypeScript, Mongoose / MongoDB |
| Auth | JWT in a secure **HttpOnly** cookie, bcrypt password hashing (bcryptjs), login rate limiting, **no public registration** — first-run setup at `/control-center` creates the single admin (email must match `ADMIN_EMAIL` when set); content auto-seeds on first request, no manual seed needed |
| Safety | Helmet, CORS allow-list, Zod validation, rate limits, honeypot on the contact form, upload type/size limits |

## Project structure

```
portfolio-fullstack/
├── api/                     # Vercel serverless entry (Express app as a function)
│   ├── _handler.mjs         # shared handler: env check + cached Mongo connection
│   ├── _url.mjs             # rebuilds /api/* URL from the rewrite's __path
│   ├── [...path].mjs        # fallback entry (see routing note below)
│   └── index.mjs            # single API function (all /api/* rewrites here)
├── vercel.json              # all-in-one Vercel deploy (build, output, SPA rewrite)
├── client/                  # React + Vite app
│   ├── public/              # profile.png, resumes/*.pdf (3 variants)
│   └── src/
│       ├── pages/           # Home.tsx, ProjectDetail.tsx, Admin.tsx (/control-center)
│       ├── components/ui.tsx# theme vars, scroll reveals, magnetic buttons
│       └── lib/             # api.ts, types.ts, fallback.ts (bundled real data if API is down)
├── server/                  # Express + Mongoose API
│   ├── src/
│   │   ├── app.ts           # all routes (public, contact, admin CRUD, publish/restore, upload)
│   │   ├── db.ts            # cached Mongoose connection (serverless warm reuse)
│   │   ├── models.ts        # Admin, PortfolioContent, ThemeConfig, Project, Skill,
│   │   │                    # Experience, Certificate, ContactMessage, PublishedVersion, Upload
│   │   ├── auth.ts          # JWT cookie + bcrypt + requireAdmin middleware
│   │   ├── validation.ts    # Zod schemas
│   │   ├── seedData.ts      # Aranyan's real data
│   │   ├── seed.ts          # seed + admin creation (env-driven)
│   │   └── index.ts         # server entry
│   └── tests/api.test.ts    # Vitest + Supertest (runs without Mongo)
├── docker-compose.yml       # Mongo + server + client (nginx)
├── render.yaml              # Render blueprint (alternative deployment)
└── package.json             # npm workspaces + root scripts
```

## Quick start (local)

Prerequisites: Node ≥ 20 and MongoDB (local install, Docker, or a free MongoDB Atlas cluster).

```bash
npm install

# 1) Configure the server
cp server/.env.example server/.env
#    Edit server/.env: set a long JWT_SECRET and a strong ADMIN_PASSWORD
#    (openssl rand -hex 32  →  JWT_SECRET)

# 2) Start MongoDB (skip if using Atlas / an existing mongod)
docker compose up -d mongo

# 3) Run client + server together (content auto-seeds on first request;
#    optional manual seed/reset: npm run seed, or npm run seed -- --force)
npm run dev
#    Public site:  http://localhost:5173
#    Admin CMS:    http://localhost:5173/control-center
#    API health:   http://localhost:4000/api/health
```

Open `/control-center`: on first run it shows **Set up your admin portal** — create your password there (Admin ID prefilled from `ADMIN_EMAIL`). Afterwards it is the normal sign-in. No seed step is required; `npm run seed` remains available as an optional reset/recovery tool.

> If the API is unreachable, the public site still renders Aranyan's real bundled data
> (so a static preview never looks broken) — but the contact form and CMS require the API + MongoDB.

## Environment variables

### `server/.env` (see `server/.env.example`)

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | no (4000) | API port |
| `MONGODB_URI` | yes | `mongodb://127.0.0.1:27017/aranyan_portfolio` locally, or your Atlas `mongodb+srv://…` string |
| `JWT_SECRET` | yes | Long random secret for signing admin session tokens |
| `JWT_EXPIRES_IN` | no (`7d`) | Admin session lifetime |
| `CLIENT_ORIGIN` | yes in prod | Comma-separated allowed client origins. On Vercel set your Vercel domain, e.g. `https://aranyan-portfolio.vercel.app` |
| `ADMIN_EMAIL` | for seed | Admin ID / login email (`aranyan098@gmail.com`); used by the seed script |
| `ADMIN_PASSWORD` | for seed | Admin password, min 10 chars (seed script only; stored bcrypt-hashed) |
| `NODE_ENV` | prod | `production` enables Secure cookies |
| `COOKIE_SAME_SITE` | no | Leave unset on Vercel (same-origin → `Lax`). Set `none` only for split deployment (client/API on different domains) |
| `SERVE_CLIENT` | no | `true` = this server also serves the built client (Render/single-server; not used on Vercel) |

### `client/.env` (see `client/.env.example`)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Leave empty on Vercel (API is same-origin) / Vite proxy / nginx. For split deployment set the API origin |

## Scripts

```bash
npm run dev         # client (5173) + server (4000) with hot reload
npm run build       # typecheck + build server (tsc) and client (vite)
npm run start       # run the built server (node server/dist/index.js)
npm run typecheck   # strict TypeScript check, both workspaces
npm test            # Vitest API/unit tests (no Mongo needed)
npm run seed        # seed data + create/update admin from env
```

## API overview

```
GET  /api/health                     health check
GET  /api/public/site                published content + theme + projects/skills/experience/certificates
GET  /api/public/projects/:slug      one published project
POST /api/contact                    save a contact message (validated, rate-limited)

POST /api/admin/login                { email, password } → HttpOnly JWT cookie (rate-limited)
POST /api/admin/logout
GET  /api/admin/me                   current admin (auth required)
GET  /api/admin/site                 draft + published + entities + unread + versions
PUT  /api/admin/draft/content        save content draft        { data: {...} }
PUT  /api/admin/draft/theme          save theme draft          { data: {...} }
POST /api/admin/publish              snapshot previous, promote draft → published
POST /api/admin/restore-previous     restore the pre-publish snapshot
GET|POST|PUT|DELETE /api/admin/projects|skills|experience|certificates[/:id]
GET  /api/admin/messages             inbox (newest first) + unread count
PATCH /api/admin/messages/:id/read   { read: true|false }
DELETE /api/admin/messages/:id
POST /api/admin/upload               multipart field "file" (image/PDF, ≤ 4 MB) → { url: /api/uploads/:id }
GET  /api/uploads/:id                public download of an uploaded file (stored in MongoDB)
```

**Publish semantics:** content + theme edits are drafts until you publish. Publishing first
snapshots the current published state into `PublishedVersion`, then promotes the draft — the
public site reflects it immediately, no redeploy. “Restore previous” rolls back content, theme
and all entities to that snapshot. Project/skill/experience/certificate edits apply to the
database immediately (unpublish a project to hide it); publishing snapshots them for restore.

## Testing

```bash
npm test          # 13 tests: contact/login/project validation, honeypot, bcrypt hashing,
                  # requireAdmin middleware (missing/tampered/valid token),
                  # /api/health, unauthenticated admin rejection, invalid-contact 400, JSON 404
npm run typecheck
npm run build
npm run test:integration   # full flow vs in-memory MongoDB (downloads a mongod binary on first run):
                           # seed → public site → contact → login → inbox → draft/publish/restore → upload
```

These tests run **without MongoDB** by design. For a full integration check, run the quick
start above, submit the contact form on the public site, then confirm the message appears in
`/control-center` → Inbox; edit a heading in Content, Save draft, Publish, and reload the
public site.

## Deployment

### Option A — Vercel all-in-one (recommended): GitHub → Vercel + MongoDB Atlas

Everything — React site, Express API (as a serverless function in `api/`), the
separate `/control-center` admin portal, contact inbox and CMS — deploys on **one
Vercel domain**. No separate API host is needed. Uploaded files are stored in
MongoDB (max 4 MB each), so they survive serverless deploys.

1. **Database — MongoDB Atlas:** create a free **M0** cluster, a database user, and
   under **Network Access** allow `0.0.0.0/0` (Vercel functions have no fixed IPs).
   Copy the `mongodb+srv://…` connection string.
2. **Push this repo to GitHub** with `vercel.json`, `api/`, `client/` and `server/`
   at the repository root.
3. **Import into Vercel:** *Add New → Project*, pick the repo, and use:
   - **Root Directory:** `./` (repo root — do **not** set it to `client`)
   - **Framework Preset:** Other (the root `vercel.json` already sets
     install `npm ci --include=dev`, build `npm run build`, output `client/dist`,
     the `/api/(.*)` → `/api/index?__path=$1` rewrite (nested API routes;
     the `[...path]` catch-all alone only matched single-segment paths),
     and the SPA fallback rewrite for `/control-center`,
     `/projects/:slug`, etc. — leave Build/Output overrides empty)
4. **Environment variables** (Vercel → Settings → Environment Variables, Production):

   | Variable | Value |
   |---|---|
   | `MONGODB_URI` | Your Atlas `mongodb+srv://…` string |
   | `JWT_SECRET` | Long random value (`openssl rand -hex 32`) |
   | `ADMIN_EMAIL` | `aranyan098@gmail.com` (your Admin ID) |
   | `ADMIN_PASSWORD` | Optional — only used by the manual seed script; first-run setup lets you choose the password in the portal |
   | `CLIENT_ORIGIN` | `https://<your-project>.vercel.app` |
   | `NODE_ENV` | `production` |

   Do **not** set `VITE_API_URL` (the API is same-origin) or `SERVE_CLIENT`.
5. **Deploy**, then open `/control-center` and complete the one-time
   **Set up your admin portal** form to create your admin password. Portfolio
   content auto-seeds into Atlas on first request — no manual seed is needed.
   (Optional recovery: `npm run seed` with `MONGODB_URI`/`ADMIN_EMAIL`/
   `ADMIN_PASSWORD` env vars creates/updates the admin from your machine;
   `npm run seed -- --force` also replaces content.)
6. **Verify:** open `https://<your-project>.vercel.app`, send a contact-form message,
   then open `/control-center`, log in with your Admin ID + password, and check the
   message is in the inbox. Edit something in the CMS, Save draft → Publish, and
   reload the public site to see it live.

**Vercel free-tier caveats (honest):** the first API request after idle time has a
cold start (a few seconds); uploads are capped at 4 MB (Vercel request-body limit)
and stored in Atlas, so they count against the free M0 512 MB storage; rate limits
are per function instance. Atlas M0 + Vercel Hobby are free with no card required
for typical portfolio traffic.

### Option B — Split: Atlas + Render/Railway API + Vercel/Netlify client

1. **Database — MongoDB Atlas:** create a free cluster, a database user, and allow network
   access (`0.0.0.0/0` for Render free tier, or Render's IPs). Copy the `mongodb+srv://…` URI.
2. **API — Render:** *New → Blueprint* and pick this repo (`render.yaml` is included), or create
   a Web Service manually:
   - Build: `npm ci --include=dev && npm run build` (devDependencies are needed for the TypeScript build)
   - Start: `npm run start -w server`
   - Env: `NODE_ENV=production`, `MONGODB_URI=<Atlas URI>`, `JWT_SECRET=<long random>`,
     `CLIENT_ORIGIN=https://<your-client-domain>`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
   - Railway works the same way (root directory = repo root, same build/start commands + env).
3. **Seed production once** (from your machine, pointing at Atlas):
   ```bash
   MONGODB_URI="<Atlas URI>" ADMIN_EMAIL="aranyan098@gmail.com" ADMIN_PASSWORD="<strong>" npm run seed
   ```
4. **Client — Vercel:** import the repo, set **Root Directory = `client`**,
   framework preset *Vite*, env `VITE_API_URL=https://<your-api>.onrender.com`.
   (`client/vercel.json` handles SPA routing.) **Netlify:** base directory `client`,
   build `npm run build`, publish `dist`, same `VITE_API_URL` env
   (`client/public/_redirects` handles SPA routing).
5. Visit `https://<your-client-domain>/control-center`, complete first-run setup, and you are signed in.

> **Uploads note:** uploaded images/PDFs (≤ 4 MB) are stored in MongoDB and served
> from `/api/uploads/:id`, so they are durable on Vercel, Render and Docker alike.
> The bundled profile photo and résumés ship with the client and are unaffected.
> For split deployment also set `COOKIE_SAME_SITE=none` on the API.

### Option C — Single server (API serves the built client)

```bash
npm ci
npm run build                      # builds server + client
# server/.env: SERVE_CLIENT=true, NODE_ENV=production, CLIENT_ORIGIN=https://your-domain
npm run seed
npm start                          # everything on PORT (default 4000)
```

Deploy that one service anywhere Node runs (Render/Railway/VPS) with the Atlas URI.

### Option D — Docker Compose (local or a VPS)

```bash
# root .env with JWT_SECRET and ADMIN_PASSWORD
docker compose up --build
# client → http://localhost:5173   api → http://localhost:4000
docker compose exec server node server/dist/seed.js   # seed data + create the admin
```

## Security notes

- No public admin registration; the single admin is created by the one-time first-run setup at `/control-center` (email must match `ADMIN_EMAIL` when set), or optionally by `npm run seed`.
- Passwords are bcrypt-hashed; sessions are JWTs in HttpOnly cookies with expiry + logout.
- Login is rate-limited (10 / 15 min), contact submissions are rate-limited (10 / hour / IP)
  and honeypot-protected. All payloads are Zod-validated; uploads are type- and size-limited
  (≤ 4 MB) and stored in MongoDB, never on the server filesystem.
- Phone number is intentionally **not** displayed publicly.
- Never commit `server/.env`. Rotate `JWT_SECRET` to invalidate all admin sessions.

## Accessibility & performance

Semantic landmarks, skip link, labelled forms, keyboard focus rings, `prefers-reduced-motion`
support (plus an admin animation toggle), lazy-loaded images, responsive layouts, SEO/Open
Graph meta. The client bundle includes Recharts + Framer Motion; Vite warns it exceeds
500 kB minified (≈255 kB gzip) — acceptable for this feature set, and easy to code-split
later if desired.
