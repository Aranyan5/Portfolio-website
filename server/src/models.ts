import mongoose, { Schema, type Model } from 'mongoose';

const timestamps = { timestamps: true };

export interface AdminDoc { email: string; passwordHash: string; tokenVersion: number; createdAt: Date; updatedAt: Date }
const AdminSchema = new Schema<AdminDoc>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // Bumped on every password change/reset; JWTs carry the version they were
    // issued with, so older tokens are rejected (other sessions signed out).
    // Existing documents without the field are treated as version 0.
    tokenVersion: { type: Number, default: 0 },
  },
  timestamps,
);

export interface SingletonDoc { key: string; draft: unknown; published: unknown }
const singleton = () =>
  new Schema<SingletonDoc>(
    { key: { type: String, required: true, unique: true, default: 'main' }, draft: { type: Schema.Types.Mixed, required: true }, published: { type: Schema.Types.Mixed, required: true } },
    timestamps,
  );

const ProjectSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    description: { type: String, default: '' },
    tags: { type: [String], default: [] },
    category: { type: String, default: 'Software' },
    githubUrl: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  timestamps,
);

const SkillSchema = new Schema(
  { name: { type: String, required: true, trim: true }, category: { type: String, required: true }, level: { type: Number, min: 0, max: 100, default: 70 }, order: { type: Number, default: 0 } },
  timestamps,
);

const ExperienceSchema = new Schema(
  { role: { type: String, required: true }, organisation: { type: String, required: true }, period: { type: String, default: '' }, type: { type: String, default: 'Experience' }, description: { type: String, default: '' }, order: { type: Number, default: 0 } },
  timestamps,
);

const CertificateSchema = new Schema(
  { title: { type: String, required: true }, issuer: { type: String, default: '' }, year: { type: String, default: '' }, imageUrl: { type: String, default: '' }, credentialUrl: { type: String, default: '' }, order: { type: Number, default: 0 } },
  timestamps,
);

const ContactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    subject: { type: String, default: '', trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    read: { type: Boolean, default: false },
  },
  timestamps,
);

export interface UploadDoc {
  filename: string;
  contentType: string;
  data: Buffer;
  size: number;
  createdAt: Date;
  updatedAt: Date;
}
const UploadSchema = new Schema<UploadDoc>(
  {
    filename: { type: String, required: true, trim: true, maxlength: 200 },
    contentType: { type: String, required: true, trim: true, maxlength: 100 },
    // File bytes live in MongoDB so uploads survive serverless (read-only,
    // ephemeral filesystem) deployments such as Vercel. Limit: 4 MB.
    data: { type: Buffer, required: true },
    size: { type: Number, required: true, min: 0 },
  },
  timestamps,
);

const PublishedVersionSchema = new Schema(
  { label: { type: String, default: 'publish' }, snapshot: { type: Schema.Types.Mixed, required: true } },
  timestamps,
);

function model<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const Admin = model<AdminDoc>('Admin', AdminSchema);
export const PortfolioContent = model<SingletonDoc>('PortfolioContent', singleton());
export const ThemeConfig = model<SingletonDoc>('ThemeConfig', singleton());
export const Project = model('Project', ProjectSchema);
export const Skill = model('Skill', SkillSchema);
export const Experience = model('Experience', ExperienceSchema);
export const Certificate = model('Certificate', CertificateSchema);
export const ContactMessage = model('ContactMessage', ContactMessageSchema);
export const PublishedVersion = model('PublishedVersion', PublishedVersionSchema);
export const Upload = model<UploadDoc>('Upload', UploadSchema);
