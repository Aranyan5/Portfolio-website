import { PortfolioContent, ThemeConfig, Project, Skill, Experience, Certificate } from './models.js';
import { defaultContent, defaultTheme, seedProjects, seedSkills, seedExperience, seedCertificates } from './seedData.js';

/**
 * First-run auto-seed: fills empty collections with Aranyan's real default
 * content so a fresh deployment works with no manual seed step. Idempotent
 * and non-destructive: singletons use $setOnInsert, entity collections are
 * only inserted when completely empty (bulk upserts by natural key make a
 * concurrent first request safe). Existing/admin-edited data is never
 * overwritten. The admin account is NOT created here — that happens through
 * the one-time /api/admin/setup flow so the owner chooses the password.
 */
async function seedCollection(
  Model: typeof Project,
  rows: Record<string, unknown>[],
  keyFields: string[],
) {
  if ((await Model.countDocuments()) > 0) return;
  await Model.bulkWrite(
    rows.map((row) => ({
      updateOne: {
        filter: Object.fromEntries(keyFields.map((k) => [k, row[k]])),
        update: { $setOnInsert: row },
        upsert: true,
      },
    })),
    { ordered: false },
  ).catch((err: { code?: number }) => {
    // A concurrent first request may win the unique-index race; that is fine.
    if (err?.code !== 11000) throw err;
  });
}

export async function ensureSeeded(): Promise<void> {
  await Promise.all([
    PortfolioContent.updateOne(
      { key: 'main' },
      { $setOnInsert: { key: 'main', draft: defaultContent, published: defaultContent } },
      { upsert: true },
    ),
    ThemeConfig.updateOne(
      { key: 'main' },
      { $setOnInsert: { key: 'main', draft: defaultTheme, published: defaultTheme } },
      { upsert: true },
    ),
  ]);
  await Promise.all([
    seedCollection(Project, seedProjects as Record<string, unknown>[], ['slug']),
    seedCollection(Skill as unknown as typeof Project, seedSkills as Record<string, unknown>[], ['name', 'category']),
    seedCollection(Experience as unknown as typeof Project, seedExperience as Record<string, unknown>[], ['role', 'organisation', 'period']),
    seedCollection(Certificate as unknown as typeof Project, seedCertificates as Record<string, unknown>[], ['title', 'issuer']),
  ]);
}
