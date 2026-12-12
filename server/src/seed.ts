import 'dotenv/config';
import mongoose from 'mongoose';
import { Admin, PortfolioContent, ThemeConfig, Project, Skill, Experience, Certificate } from './models.js';
import { defaultContent, defaultTheme, seedProjects, seedSkills, seedExperience, seedCertificates } from './seedData.js';
import { hashPassword } from './auth.js';

/**
 * Seeds Aranyan's real portfolio data and creates/updates the single admin
 * account from ADMIN_EMAIL / ADMIN_PASSWORD env vars.
 * There is intentionally NO public registration endpoint.
 *
 * Usage:  npm run seed            (only fills empty collections)
 *         npm run seed -- --force (replaces projects/skills/experience/certificates + content/theme)
 */
async function main() {
  const force = process.argv.includes('--force');
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/aranyan_portfolio';
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 10) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 chars) in server/.env before seeding.');
  }
  await mongoose.connect(uri);

  const passwordHash = await hashPassword(password);
  // $inc tokenVersion so re-seeding (password reset) signs out old sessions.
  await Admin.findOneAndUpdate({ email }, { $set: { email, passwordHash }, $inc: { tokenVersion: 1 } }, { upsert: true, new: true });
  console.log(`Admin ready: ${email}`);

  const upsertSingleton = async (Model: typeof PortfolioContent, data: unknown, name: string) => {
    const existing = await Model.findOne({ key: 'main' });
    if (!existing || force) {
      await Model.findOneAndUpdate({ key: 'main' }, { key: 'main', draft: data, published: data }, { upsert: true });
      console.log(`${name}: seeded`);
    } else console.log(`${name}: kept existing (use --force to replace)`);
  };
  await upsertSingleton(PortfolioContent, defaultContent, 'PortfolioContent');
  await upsertSingleton(ThemeConfig, defaultTheme, 'ThemeConfig');

  const seedCollection = async (Model: typeof Project, rows: unknown[], name: string) => {
    const count = await Model.countDocuments();
    if (count === 0 || force) {
      if (force) await Model.deleteMany({});
      await Model.insertMany(rows as Record<string, unknown>[]);
      console.log(`${name}: seeded ${rows.length} records`);
    } else console.log(`${name}: kept ${count} existing records (use --force to replace)`);
  };
  await seedCollection(Project, seedProjects, 'Projects');
  await seedCollection(Skill as unknown as typeof Project, seedSkills, 'Skills');
  await seedCollection(Experience as unknown as typeof Project, seedExperience, 'Experience');
  await seedCollection(Certificate as unknown as typeof Project, seedCertificates, 'Certificates');

  await mongoose.disconnect();
  console.log('Seed complete. Log in at /control-center with ADMIN_EMAIL / ADMIN_PASSWORD.');
}

main().catch(async (err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
