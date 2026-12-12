import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(120),
  email: z.string().trim().email('Enter a valid email address').max(200),
  subject: z.string().trim().max(200).optional().default(''),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().default(''),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export const setupSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(200),
  password: z.string().min(10, 'Password must be at least 10 characters').max(200),
  confirmPassword: z.string().max(200),
}).refine((d) => d.confirmPassword === d.password, {
  message: 'Password and confirmation do not match',
  path: ['confirmPassword'],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(200),
  newPassword: z.string().min(10, 'New password must be at least 10 characters').max(200),
  confirmPassword: z.string().max(200).optional(),
}).refine((d) => d.confirmPassword === undefined || d.confirmPassword === d.newPassword, {
  message: 'New password and confirmation do not match',
  path: ['confirmPassword'],
}).refine((d) => d.newPassword !== d.currentPassword, {
  message: 'New password must be different from the current password',
  path: ['newPassword'],
});

export const projectSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
  title: z.string().trim().min(2).max(200),
  summary: z.string().max(600).optional().default(''),
  description: z.string().max(8000).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  category: z.string().trim().min(1).max(80).optional().default('Software'),
  githubUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  liveUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  imageUrl: z.string().max(1000).optional().default(''),
  featured: z.boolean().optional().default(false),
  order: z.number().int().min(-999).max(999).optional().default(0),
  published: z.boolean().optional().default(true),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(120),
  level: z.number().min(0).max(100),
  order: z.number().int().optional().default(0),
});

export const experienceSchema = z.object({
  role: z.string().trim().min(1).max(200),
  organisation: z.string().trim().min(1).max(300),
  period: z.string().max(120).optional().default(''),
  type: z.string().max(80).optional().default('Experience'),
  description: z.string().max(4000).optional().default(''),
  order: z.number().int().optional().default(0),
});

export const certificateSchema = z.object({
  title: z.string().trim().min(1).max(300),
  issuer: z.string().max(200).optional().default(''),
  year: z.string().max(40).optional().default(''),
  imageUrl: z.string().max(1000).optional().default(''),
  credentialUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  order: z.number().int().optional().default(0),
});

/** Draft content/theme are free-form JSON edited in the CMS; require an object of sane size. */
const color = z.string().trim().max(60).regex(/^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%]+\)|transparent)$/, 'Invalid colour');
const font = z.string().trim().min(1).max(200).regex(/^[\w\s,'"\-]+$/, 'Invalid font family');

/** Validated Visual Studio design config. Unknown keys pass through for
 *  forward compatibility; every known control is range/enum checked. */
export const themeSchema = z.object({
  designVersion: z.number().int().min(1).max(99).optional(),
  fontFamily: font.optional(), headingFont: font.optional(),
  baseFontSize: z.number().min(12).max(24).optional(),
  headingSize: z.number().min(24).max(96).optional(),
  fontWeight: z.number().min(100).max(900).optional(),
  lineHeight: z.number().min(1).max(2.4).optional(),
  letterSpacing: z.number().min(-3).max(6).optional(),
  bg: color.optional(), bgSecondary: color.optional(), accent: color.optional(), accent2: color.optional(), accent3: color.optional(),
  text: color.optional(), muted: color.optional(), card: color.optional(), border: color.optional(),
  gradientFrom: color.optional(), gradientTo: color.optional(),
  gradientAngle: z.number().min(0).max(360).optional(),
  sectionSpacing: z.number().min(24).max(220).optional(),
  containerWidth: z.number().min(720).max(1600).optional(),
  cardRadius: z.number().min(0).max(48).optional(),
  gridColumns: z.number().int().min(1).max(4).optional(),
  glassOpacity: z.number().min(0).max(1).optional(),
  blurIntensity: z.number().min(0).max(40).optional(),
  glowIntensity: z.number().min(0).max(1).optional(),
  particleDensity: z.number().min(0).max(2).optional(),
  transitionSpeed: z.number().int().min(0).max(1500).optional(),
  animationsEnabled: z.boolean().optional(),
  animationSpeed: z.number().min(0.1).max(4).optional(),
  animationDuration: z.number().min(0.05).max(3).optional(),
  animationPreset: z.enum(['cinematic', 'subtle', 'playful', 'minimal']).optional(),
  transitionStyle: z.enum(['ease-out', 'ease-in-out', 'linear']).optional(),
  scrollAnimation: z.enum(['fade-up', 'fade', 'slide-left', 'zoom']).optional(),
  hoverAnimation: z.enum(['lift', 'none']).optional(),
  particlesEnabled: z.boolean().optional(), meshEnabled: z.boolean().optional(),
  tiltEnabled: z.boolean().optional(), glowEnabled: z.boolean().optional(), shapesEnabled: z.boolean().optional(),
}).passthrough().refine((d) => JSON.stringify(d).length < 200_000, 'Theme payload too large');

export const SECTION_IDS = ['hero', 'about', 'skills', 'projects', 'experience', 'certifications', 'contact'] as const;
export const contentSchema = z.object({
  sectionsOrder: z.array(z.enum(SECTION_IDS)).max(7)
    .refine((a) => new Set(a).size === a.length, 'Duplicate section in order').optional(),
  hiddenSections: z.array(z.enum(SECTION_IDS)).max(7).optional(),
}).passthrough().refine((d) => JSON.stringify(d).length < 200_000, 'Content payload too large');

export const draftSchema = z.object({
  data: z.record(z.string(), z.unknown()).refine((d) => JSON.stringify(d).length < 200_000, 'Draft payload too large'),
});

export function zodError(err: z.ZodError): string {
  return err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
}
