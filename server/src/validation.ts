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
export const draftSchema = z.object({
  data: z.record(z.string(), z.unknown()).refine((d) => JSON.stringify(d).length < 200_000, 'Draft payload too large'),
});

export function zodError(err: z.ZodError): string {
  return err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
}
