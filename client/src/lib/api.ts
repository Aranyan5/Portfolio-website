import type { SiteData } from './types';
import { fallbackContent, fallbackTheme, fallbackProjects, fallbackSkills, fallbackExperience, fallbackCertificates } from './fallback';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

/** Resolve an uploaded-file URL returned by the API for display. */
export function assetUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('/api/uploads/') || url.startsWith('/uploads/')) return apiUrl(url);
  return url;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
    ...init,
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

export async function loadSite(): Promise<SiteData> {
  try {
    const data = await apiFetch<Omit<SiteData, 'fromApi'>>('/api/public/site');
    return { ...data, fromApi: true };
  } catch {
    return {
      content: fallbackContent as SiteData['content'],
      theme: fallbackTheme as SiteData['theme'],
      projects: fallbackProjects, skills: fallbackSkills,
      experience: fallbackExperience, certificates: fallbackCertificates,
      fromApi: false,
    };
  }
}

export async function uploadFile(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(apiUrl('/api/admin/upload'), { method: 'POST', credentials: 'include', body: form });
  const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !body.url) throw new Error(body.error || 'Upload failed');
  return body.url;
}
