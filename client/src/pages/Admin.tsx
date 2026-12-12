import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, CheckCircle2, Eye, EyeOff, Inbox, KeyRound, LayoutDashboard, LogOut, Mail, MailOpen,
  Monitor, Palette, Plus, Redo2, RotateCcw, Save, Send, Settings, Smartphone, Tablet, Trash2, Undo2, Upload, FileText, Layers, History,
} from 'lucide-react';
import type { Certificate, ContactMessage, Content, Experience, Project, Skill, Theme } from '../lib/types';
import { apiFetch, assetUrl, uploadFile } from '../lib/api';
import { themeVars } from '../components/ui';
import { SiteView } from './Home';
import { ANIMATION_PRESETS, DESIGN_PRESETS } from '../lib/presets';

interface AdminSite {
  draftContent: Content; publishedContent: Content; draftTheme: Theme; publishedTheme: Theme;
  projects: Project[]; skills: Skill[]; experience: Experience[]; certificates: Certificate[];
  unread: number; versions: { _id: string; label: string; createdAt: string }[];
}


type Tab = 'dashboard' | 'inbox' | 'content' | 'theme' | 'projects' | 'skills' | 'experience' | 'certificates' | 'preview' | 'settings';
const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
  { id: 'inbox', label: 'Inbox', icon: <Inbox size={16} /> },
  { id: 'content', label: 'Content', icon: <FileText size={16} /> },
  { id: 'theme', label: 'Visual Studio', icon: <Palette size={16} /> },
  { id: 'projects', label: 'Projects', icon: <Plus size={16} /> },
  { id: 'skills', label: 'Skills', icon: <Plus size={16} /> },
  { id: 'experience', label: 'Experience', icon: <Plus size={16} /> },
  { id: 'certificates', label: 'Certificates', icon: <Plus size={16} /> },
  { id: 'preview', label: 'Live preview', icon: <Eye size={16} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-[13px] font-medium" style={{ color: 'var(--muted)' }}>{label}<span className="mt-1.5 block">{children}</span></label>;
}
function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className="input" />; }
function Area(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className="input resize-y" />; }

function UploadButton({ label, accept, onDone, onError }: { label: string; accept: string; onDone: (url: string) => void; onError: (m: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept={accept} className="hidden" aria-label={label}
        onChange={async (e) => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          if (file.size > 4 * 1024 * 1024) { onError('File is too large — the maximum upload size is 4 MB.'); return; }
          setBusy(true);
          try { onDone(await uploadFile(file)); } catch (err) { onError(err instanceof Error ? err.message : 'Upload failed'); }
          setBusy(false);
        }} />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium disabled:opacity-60">
        <Upload size={14} /> {busy ? 'Uploading…' : `${label} (max 4 MB)`}
      </button>
    </>
  );
}

function PasswordField({ label, value, onChange, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label}>
      <span className="relative block">
        <TextInput type={show ? 'text' : 'password'} required autoComplete={autoComplete}
          value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••••••" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5" style={{ color: 'var(--muted)' }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </Field>
  );
}

function ChangePasswordPanel({ onSuccess, onError }: { onSuccess: (m: string) => void; onError: (m: string) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError('');
    if (next.length < 10) { setLocalError('New password must be at least 10 characters.'); return; }
    if (next !== confirm) { setLocalError('New password and confirmation do not match.'); return; }
    if (next === current) { setLocalError('New password must be different from the current password.'); return; }
    setBusy(true);
    try {
      const r = await apiFetch<{ message?: string }>('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next, confirmPassword: confirm }),
      });
      setCurrent(''); setNext(''); setConfirm('');
      onSuccess(r.message || 'Password changed. Other sessions have been signed out.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Password change failed');
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="card max-w-xl p-6" aria-label="Change admin password">
      <h2 className="font-heading flex items-center gap-2 font-semibold"><KeyRound size={17} style={{ color: 'var(--accent)' }} /> Change password</h2>
      <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
        At least 10 characters. Changing it signs out every other session; this one stays signed in.
        The password is stored only as a secure hash — never in the website code.
      </p>
      <div className="mt-5 space-y-4">
        <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" />
        <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </div>
      {localError && <p role="alert" className="mt-4 text-sm text-red-300">{localError}</p>}
      <button disabled={busy || !current || !next || !confirm} className="btn-primary mt-6 px-6 py-3 text-sm disabled:opacity-60">
        {busy ? 'Changing…' : 'Change password'}
      </button>
    </form>
  );
}


function SetupForm({ adminEmail, onDone, onAlreadyExists }: {
  adminEmail: string;
  onDone: (email: string) => void;
  onAlreadyExists: () => void;
}) {
  const [setupEmail, setSetupEmail] = useState(adminEmail);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const strength = password.length >= 16 ? 'Strong' : password.length >= 12 ? 'Good' : password.length >= 10 ? 'Minimum met — longer is better' : 'At least 10 characters';

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError('');
    if (password.length < 10) { setError('Password must be at least 10 characters.'); return; }
    if (password !== confirm) { setError('Password and confirmation do not match.'); return; }
    setBusy(true);
    try {
      const r = await apiFetch<{ admin: { email: string } }>('/api/admin/setup', {
        method: 'POST',
        body: JSON.stringify({ email: setupEmail, password, confirmPassword: confirm }),
      });
      setPassword(''); setConfirm('');
      onDone(r.admin.email);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Setup failed';
      if (message.includes('already exists')) onAlreadyExists();
      else setError(message);
    }
    setBusy(false);
  };

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-5">
      <form onSubmit={submit} className="relative w-full max-w-md border p-8 sm:p-10" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }} aria-label="Set up your admin portal">
        <p className="eyebrow">Private · /control-center</p>
        <h1 className="font-heading mt-3 text-3xl font-bold">Set up your admin portal</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          First run: create your admin password. This works only once — afterwards this page becomes the normal sign-in.
          Save the password in your password manager.
        </p>
        <div className="mt-7 space-y-4">
          <Field label="Admin ID (email)">
            <TextInput type="email" required autoComplete="username" value={setupEmail}
              onChange={(e) => setSetupEmail(e.target.value)} placeholder="aranyan098@gmail.com" />
          </Field>
          <PasswordField label="Create password" value={password} onChange={setPassword} autoComplete="new-password" />
          <p className="text-xs" style={{ color: 'var(--muted)' }} role="status">{strength}</p>
          <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        <button disabled={busy || !setupEmail || !password || !confirm} className="btn-primary mt-7 w-full px-6 py-3.5 text-sm disabled:opacity-60">
          {busy ? 'Creating…' : 'Create admin account'}
        </button>
        <Link to="/" className="mt-5 block text-center text-sm hover:underline" style={{ color: 'var(--muted)' }}>← Back to portfolio</Link>
      </form>
    </main>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupEmail, setSetupEmail] = useState('');
  const [email, setEmail] = useState('');
  const [data, setData] = useState<AdminSite | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [historyTick, setHistoryTick] = useState(0);
  const [confirm, setConfirm] = useState<null | 'publish' | 'restore'>(null);

  const notify = (text: string) => setNotice({ kind: 'ok', text });
  const fail = (err: unknown) => setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Something went wrong' });

  const loadAll = useCallback(async () => {
    const site = await apiFetch<AdminSite>('/api/admin/site');
    setData(site); setContent(structuredClone(site.draftContent)); setTheme(structuredClone(site.draftTheme));
    setSavedSnapshot(JSON.stringify({ c: site.draftContent, t: site.draftTheme }));
    setUnread(site.unread);
    const inbox = await apiFetch<{ messages: ContactMessage[]; unread: number }>('/api/admin/messages');
    setMessages(inbox.messages); setUnread(inbox.unread);
  }, []);

  useEffect(() => {
    apiFetch<{ admin: { email: string } }>('/api/admin/me')
      .then(async (r) => { setEmail(r.admin.email); setAuthed(true); await loadAll(); })
      .catch(async () => {
        try {
          const status = await apiFetch<{ needsSetup: boolean; adminEmail: string | null }>('/api/admin/setup-status');
          setNeedsSetup(status.needsSetup);
          if (status.adminEmail) setSetupEmail(status.adminEmail);
        } catch { setNeedsSetup(false); }
        setAuthed(false);
      });
  }, [loadAll]);

  // Live inbox: poll for new contact submissions.
  useEffect(() => {
    if (!authed) return;
    const id = setInterval(() => {
      apiFetch<{ messages: ContactMessage[]; unread: number }>('/api/admin/messages')
        .then((r) => { setMessages(r.messages); setUnread(r.unread); })
        .catch(() => undefined);
    }, 15000);
    return () => clearInterval(id);
  }, [authed]);

  const dirty = useMemo(
    () => Boolean(content && theme && JSON.stringify({ c: content, t: theme }) !== savedSnapshot),
    [content, theme, savedSnapshot],
  );

  /* Undo/redo over draft content+theme snapshots (debounced). */
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const lastSnapshot = useRef('');
  const applyingHistory = useRef(false);
  useEffect(() => {
    if (!content || !theme) return;
    const snap = JSON.stringify({ c: content, t: theme });
    if (!lastSnapshot.current) { lastSnapshot.current = snap; return; }
    if (applyingHistory.current) { applyingHistory.current = false; lastSnapshot.current = snap; return; }
    if (snap === lastSnapshot.current) return;
    const prev = lastSnapshot.current;
    const id = setTimeout(() => {
      undoStack.current = [...undoStack.current.slice(-49), prev];
      redoStack.current = [];
      lastSnapshot.current = snap;
      setHistoryTick((n) => n + 1);
    }, 700);
    return () => clearTimeout(id);
  }, [content, theme]);

  const applySnapshot = (snap: string) => {
    const parsed = JSON.parse(snap) as { c: Content; t: Theme };
    applyingHistory.current = true;
    setContent(structuredClone(parsed.c));
    setTheme(structuredClone(parsed.t));
  };
  const undo = useCallback(() => {
    const prev = undoStack.current.pop();
    if (!prev || !content || !theme) return;
    redoStack.current.push(JSON.stringify({ c: content, t: theme }));
    applySnapshot(prev);
    setHistoryTick((n) => n + 1);
  }, [content, theme]);
  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next || !content || !theme) return;
    undoStack.current.push(JSON.stringify({ c: content, t: theme }));
    applySnapshot(next);
    setHistoryTick((n) => n + 1);
  }, [content, theme]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);
  void historyTick;

  const restoreVersion = async (id: string, label: string) => {
    if (!window.confirm(`Restore version "${label}"? Content, theme and entities revert to that snapshot.`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/admin/restore-version/${id}`, { method: 'POST' });
      undoStack.current = []; redoStack.current = []; lastSnapshot.current = '';
      await loadAll();
      notify(`Version "${label}" restored and live.`);
    } catch (err) { fail(err); }
    setBusy(false);
  };

  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setNotice(null);
    const form = new FormData(e.currentTarget);
    try {
      const r = await apiFetch<{ admin: { email: string } }>('/api/admin/login', {
        method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      setEmail(r.admin.email); setAuthed(true); await loadAll(); notify('Welcome back, Aranyan.');
    } catch (err) { fail(err); }
    setBusy(false);
  };

  const logout = async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    setAuthed(false); setData(null);
  };

  const saveDraft = async () => {
    if (!content || !theme) return;
    setBusy(true);
    try {
      await apiFetch('/api/admin/draft/content', { method: 'PUT', body: JSON.stringify({ data: content }) });
      await apiFetch('/api/admin/draft/theme', { method: 'PUT', body: JSON.stringify({ data: theme }) });
      setSavedSnapshot(JSON.stringify({ c: content, t: theme }));
      notify('Draft saved. Publish to make it live on the public site.');
    } catch (err) { fail(err); }
    setBusy(false);
  };

  const publish = async () => {
    setConfirm(null); setBusy(true);
    try {
      if (dirty) await saveDraft();
      const r = await apiFetch<{ publishedAt: string }>('/api/admin/publish', { method: 'POST' });
      await loadAll();
      notify(`Published at ${new Date(r.publishedAt).toLocaleString()}. The public site now serves this version.`);
    } catch (err) { fail(err); }
    setBusy(false);
  };

  const restore = async () => {
    setConfirm(null); setBusy(true);
    try {
      await apiFetch('/api/admin/restore-previous', { method: 'POST' });
      await loadAll();
      notify('Previous published version restored.');
    } catch (err) { fail(err); }
    setBusy(false);
  };

  /* Generic entity CRUD helpers */
  const crudSave = async (path: string, item: { _id?: string }, payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      if (item._id) await apiFetch(`${path}/${item._id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await apiFetch(path, { method: 'POST', body: JSON.stringify(payload) });
      await loadAll(); notify('Saved. Note: entity changes go live immediately for published items; use Publish to snapshot a version.');
    } catch (err) { fail(err); }
    setBusy(false);
  };
  const crudDelete = async (path: string, id?: string) => {
    if (!id || !window.confirm('Delete this item permanently?')) return;
    setBusy(true);
    try { await apiFetch(`${path}/${id}`, { method: 'DELETE' }); await loadAll(); notify('Deleted.'); }
    catch (err) { fail(err); }
    setBusy(false);
  };

  if (authed === null) return <div className="grid min-h-screen place-items-center" role="status">Checking session…</div>;

  if (!authed && needsSetup) {
    return (
      <SetupForm
        adminEmail={setupEmail}
        onDone={async (adminEmail) => {
          setNeedsSetup(false); setEmail(adminEmail); setAuthed(true);
          await loadAll(); notify('Admin portal ready — welcome, Aranyan.');
        }}
        onAlreadyExists={() => {
          setNeedsSetup(false);
          setNotice({ kind: 'error', text: 'Admin account already exists. Please sign in.' });
        }}
      />
    );
  }

  if (!authed) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden px-5">
        <form onSubmit={login} className="relative w-full max-w-md border p-8 sm:p-10" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }} aria-label="Admin login">
          <p className="eyebrow">Private · /control-center</p>
          <h1 className="font-heading mt-3 text-3xl font-bold">Admin login</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>No public registration. Sign in with your Admin ID and password.</p>
          <div className="mt-7 space-y-4">
            <Field label="Email"><TextInput name="email" type="email" required autoComplete="username" placeholder="aranyan098@gmail.com" /></Field>
            <Field label="Password"><TextInput name="password" type="password" required autoComplete="current-password" placeholder="••••••••••••" /></Field>
          </div>
          {notice && <p role="alert" className="mt-4 text-sm text-red-300">{notice.text}</p>}
          <button disabled={busy} className="btn-primary mt-7 w-full px-6 py-3.5 text-sm disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
          <Link to="/" className="mt-5 block text-center text-sm hover:underline" style={{ color: 'var(--muted)' }}>← Back to portfolio</Link>
        </form>
      </main>
    );
  }

  if (!data || !content || !theme) return <div className="grid min-h-screen place-items-center" role="status">Loading CMS…</div>;

  const previewSite = {
    content, theme, projects: data.projects.filter((p) => p.published),
    skills: data.skills, experience: data.experience, certificates: data.certificates, fromApi: true,
  };

  const setHero = (patch: Partial<Content['hero']>) => setContent({ ...content, hero: { ...content.hero, ...patch } });
  const setAbout = (patch: Partial<Content['about']>) => setContent({ ...content, about: { ...content.about, ...patch } });
  const setThemeKey = (key: string, value: string | number | boolean) => setTheme({ ...theme, [key]: value });

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b p-5 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}>
        <p className="font-heading text-xl font-semibold">Aranyan <span className="italic" style={{ color: 'var(--sand)' }}>T.</span> <span className="ml-1 text-xs italic" style={{ color: 'var(--muted)' }}>control center</span></p>
        <p className="mt-1 truncate text-xs" style={{ color: 'var(--muted)' }}>{email}</p>
        <nav className="mt-6 flex gap-1.5 overflow-x-auto lg:flex-col" aria-label="Admin sections">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id}
              className="flex shrink-0 items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium transition"
              style={tab === t.id
                ? { background: 'var(--accent)', color: '#FFFFFF' }
                : { color: 'var(--muted)' }}>
              {t.icon} {t.label}
              {t.id === 'inbox' && unread > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">{unread}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="mt-6 space-y-2 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
          <p className="flex items-center gap-2 text-xs" role="status" style={{ color: dirty ? '#fbbf24' : 'var(--accent-2)' }}>
            <span className="h-2 w-2 rounded-full" style={{ background: dirty ? '#fbbf24' : 'var(--accent-2)' }} aria-hidden />
            {dirty ? 'Unsaved draft changes' : 'Draft saved'}
          </p>
          <div className="flex gap-2">
            <button onClick={undo} disabled={undoStack.current.length === 0} className="btn-ghost flex flex-1 items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium disabled:opacity-40" aria-label="Undo draft change (Ctrl+Z)"><Undo2 size={15} /> Undo</button>
            <button onClick={redo} disabled={redoStack.current.length === 0} className="btn-ghost flex flex-1 items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium disabled:opacity-40" aria-label="Redo draft change (Ctrl+Shift+Z)"><Redo2 size={15} /> Redo</button>
          </div>
          <button onClick={saveDraft} disabled={busy || !dirty} className="btn-ghost flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-50"><Save size={15} /> Save draft</button>
          <button onClick={() => setConfirm('publish')} disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm disabled:opacity-60"><Send size={15} /> Publish changes</button>
          <button onClick={() => setConfirm('restore')} disabled={busy} className="btn-ghost flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-60"><RotateCcw size={15} /> Restore previous</button>
          <Link to="/" className="btn-ghost flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium"><Eye size={15} /> View public site</Link>
          <button onClick={logout} className="flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm" style={{ color: 'var(--muted)' }}><LogOut size={15} /> Log out</button>
        </div>
      </aside>

      <main className="min-w-0 p-5 sm:p-8">
        {notice && (
          <p role="status" className="mb-6 flex items-start gap-2 rounded-2xl border px-5 py-4 text-sm"
            style={{ borderColor: notice.kind === 'ok' ? 'var(--accent-2)' : '#f87171', color: notice.kind === 'ok' ? 'var(--accent-2)' : '#fca5a5' }}>
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> {notice.text}
            <button className="ml-auto" aria-label="Dismiss" onClick={() => setNotice(null)}>✕</button>
          </p>
        )}

        {tab === 'dashboard' && (
          <section>
            <h1 className="font-heading text-3xl font-bold">Dashboard</h1>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Unread messages', unread, 'Live from the contact form'],
                ['Projects', data.projects.length, `${data.projects.filter((p) => p.published).length} published`],
                ['Skills', data.skills.length, `${new Set(data.skills.map((s) => s.category)).size} categories`],
                ['Certificates', data.certificates.length, 'In the public gallery'],
              ].map(([label, value, sub]) => (
                <button key={String(label)} onClick={() => setTab(label === 'Unread messages' ? 'inbox' : 'projects')} className="card hover-lift p-6 text-left">
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>{label}</p>
                  <p className="grad-text font-heading mt-2 text-4xl font-extrabold">{value}</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>{sub}</p>
                </button>
              ))}
            </div>
            <div className="card mt-6 p-6">
              <h2 className="font-heading font-semibold">Recent messages</h2>
              {messages.length === 0
                ? <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>No contact submissions yet. They will appear here live when someone uses the public contact form.</p>
                : <ul className="mt-4 divide-y" style={{ borderColor: 'var(--border)' }}>
                    {messages.slice(0, 5).map((m) => (
                      <li key={m._id} className="flex items-center gap-3 py-3 text-sm">
                        {m.read ? <MailOpen size={16} style={{ color: 'var(--muted)' }} /> : <Mail size={16} style={{ color: 'var(--accent-2)' }} />}
                        <span className="font-medium">{m.name}</span>
                        <span className="truncate" style={{ color: 'var(--muted)' }}>{m.subject || m.message}</span>
                        <span className="ml-auto shrink-0 text-xs" style={{ color: 'var(--muted)' }}>{new Date(m.createdAt).toLocaleDateString()}</span>
                      </li>
                    ))}
                  </ul>}
              <button onClick={() => setTab('inbox')} className="btn-ghost mt-5 px-4 py-2 text-sm font-medium">Open inbox</button>
            </div>
            <div className="card mt-6 p-6">
              <h2 className="font-heading font-semibold">Publish history</h2>
              {data.versions.length === 0
                ? <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>Nothing published from the CMS yet.</p>
                : <ul className="mt-3 space-y-2 text-sm" style={{ color: 'var(--muted)' }}>
                    {data.versions.map((v) => (
                      <li key={v._id} className="flex items-center gap-3">
                        <History size={14} aria-hidden /> {v.label} — {new Date(v.createdAt).toLocaleString()}
                        <button disabled={busy} onClick={() => restoreVersion(v._id, v.label)}
                          className="btn-ghost ml-auto px-3 py-1.5 text-[13px] font-medium disabled:opacity-50">Restore</button>
                      </li>
                    ))}
                  </ul>}
            </div>
          </section>
        )}

        {tab === 'inbox' && (
          <section>
            <h1 className="font-heading text-3xl font-bold">Contact inbox {unread > 0 && <span className="grad-text">({unread} unread)</span>}</h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Refreshes automatically every 15 seconds.</p>
            <div className="mt-7 space-y-4">
              {messages.length === 0 && <p className="card p-8 text-center" style={{ color: 'var(--muted)' }}>No messages yet.</p>}
              {messages.map((m) => (
                <article key={m._id} className="card p-6" style={m.read ? undefined : { borderColor: 'var(--accent)' }}>
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0">
                      <h2 className="font-heading font-semibold">{m.subject || '(no subject)'}</h2>
                      <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                        {m.name} · <a className="hover:underline" style={{ color: 'var(--accent-2)' }} href={`mailto:${m.email}`}>{m.email}</a> · {new Date(m.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="ml-auto flex gap-2">
                      <button className="btn-ghost px-3.5 py-2 text-[13px] font-medium" onClick={async () => {
                        try {
                          const r = await apiFetch<{ unread: number }>(`/api/admin/messages/${m._id}/read`, { method: 'PATCH', body: JSON.stringify({ read: !m.read }) });
                          setMessages(messages.map((x) => x._id === m._id ? { ...x, read: !m.read } : x)); setUnread(r.unread);
                        } catch (err) { fail(err); }
                      }}>{m.read ? 'Mark unread' : 'Mark read'}</button>
                      <a className="btn-primary px-3.5 py-2 text-[13px]" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message'}`)}`}>Reply</a>
                      <button aria-label="Delete message" className="btn-ghost px-3 py-2" onClick={async () => {
                        if (!window.confirm('Delete this message?')) return;
                        try {
                          const r = await apiFetch<{ unread: number }>(`/api/admin/messages/${m._id}`, { method: 'DELETE' });
                          setMessages(messages.filter((x) => x._id !== m._id)); setUnread(r.unread);
                        } catch (err) { fail(err); }
                      }}><Trash2 size={15} /></button>
                    </div>
                  </div>
                  <p className="mt-4 whitespace-pre-line text-sm" style={{ color: 'var(--muted)' }}>{m.message}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'content' && (
          <section className="space-y-6">
            <h1 className="font-heading text-3xl font-bold">Content editor</h1>
            <div className="card grid gap-5 p-6 sm:grid-cols-2">
              <h2 className="font-heading font-semibold sm:col-span-2">Hero</h2>
              <Field label="Eyebrow"><TextInput value={content.hero.eyebrow} onChange={(e) => setHero({ eyebrow: e.target.value })} /></Field>
              <Field label="Headline (your name)"><TextInput value={content.hero.headline} onChange={(e) => setHero({ headline: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="Sub-headline"><TextInput value={content.hero.subheadline} onChange={(e) => setHero({ subheadline: e.target.value })} /></Field></div>
              <div className="sm:col-span-2"><Field label="Introduction"><Area rows={4} value={content.hero.intro} onChange={(e) => setHero({ intro: e.target.value })} /></Field></div>
              <Field label="Location"><TextInput value={content.hero.location} onChange={(e) => setHero({ location: e.target.value })} /></Field>
              <Field label="Email"><TextInput value={content.hero.email} onChange={(e) => setHero({ email: e.target.value })} /></Field>
              <Field label="GitHub URL"><TextInput value={content.hero.github} onChange={(e) => setHero({ github: e.target.value })} /></Field>
              <Field label="LinkedIn URL"><TextInput value={content.hero.linkedin} onChange={(e) => setHero({ linkedin: e.target.value })} /></Field>
              <div className="sm:col-span-2">
                <Field label="Profile photo URL"><TextInput value={content.hero.photoUrl} onChange={(e) => setHero({ photoUrl: e.target.value })} /></Field>
                <div className="mt-3 flex items-center gap-4">
                  <img src={assetUrl(content.hero.photoUrl)} alt="Current profile" className="h-16 w-16 rounded-2xl object-cover object-top" />
                  <UploadButton label="Upload new photo" accept="image/png,image/jpeg,image/webp" onDone={(url) => { setHero({ photoUrl: url }); notify('Photo uploaded — save draft, then publish.'); }} onError={(m) => setNotice({ kind: 'error', text: m })} />
                </div>
              </div>
              <div className="sm:col-span-2">
                <h3 className="text-sm font-semibold">Résumé downloads</h3>
                <div className="mt-3 space-y-3">
                  {content.hero.resumes.map((r, i) => (
                    <div key={i} className="flex flex-wrap items-end gap-3">
                      <div className="min-w-44 flex-1"><Field label="Label"><TextInput value={r.label} onChange={(e) => {
                        const resumes = [...content.hero.resumes]; resumes[i] = { ...r, label: e.target.value }; setHero({ resumes });
                      }} /></Field></div>
                      <div className="min-w-56 flex-[2]"><Field label="URL"><TextInput value={r.url} onChange={(e) => {
                        const resumes = [...content.hero.resumes]; resumes[i] = { ...r, url: e.target.value }; setHero({ resumes });
                      }} /></Field></div>
                      <UploadButton label="Replace PDF" accept="application/pdf" onDone={(url) => {
                        const resumes = [...content.hero.resumes]; resumes[i] = { ...r, url }; setHero({ resumes }); notify('Résumé uploaded — save draft, then publish.');
                      }} onError={(m) => setNotice({ kind: 'error', text: m })} />
                      <button aria-label="Remove résumé" className="btn-ghost px-3 py-2.5" onClick={() => setHero({ resumes: content.hero.resumes.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
                    </div>
                  ))}
                </div>
                <button className="btn-ghost mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
                  onClick={() => setHero({ resumes: [...content.hero.resumes, { label: 'Résumé', url: '' }] })}><Plus size={15} /> Add résumé</button>
              </div>
            </div>

            <div className="card grid gap-5 p-6 sm:grid-cols-2">
              <h2 className="font-heading font-semibold sm:col-span-2">About & education</h2>
              <Field label="Heading"><TextInput value={content.about.heading} onChange={(e) => setAbout({ heading: e.target.value })} /></Field>
              <Field label="Degree"><TextInput value={content.about.education.degree} onChange={(e) => setAbout({ education: { ...content.about.education, degree: e.target.value } })} /></Field>
              <div className="sm:col-span-2"><Field label="About text"><Area rows={6} value={content.about.body} onChange={(e) => setAbout({ body: e.target.value })} /></Field></div>
              <Field label="Institution"><TextInput value={content.about.education.institution} onChange={(e) => setAbout({ education: { ...content.about.education, institution: e.target.value } })} /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Period"><TextInput value={content.about.education.period} onChange={(e) => setAbout({ education: { ...content.about.education, period: e.target.value } })} /></Field>
                <Field label="Detail (CGPA)"><TextInput value={content.about.education.detail} onChange={(e) => setAbout({ education: { ...content.about.education, detail: e.target.value } })} /></Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Career interests (one per line)">
                  <Area rows={5} value={content.about.interests.join('\n')} onChange={(e) => setAbout({ interests: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} />
                </Field>
              </div>
            </div>

            <div className="card grid gap-5 p-6 sm:grid-cols-2">
              <h2 className="font-heading font-semibold sm:col-span-2">Contact section</h2>
              <Field label="Heading"><TextInput value={content.contact.heading} onChange={(e) => setContent({ ...content, contact: { ...content.contact, heading: e.target.value } })} /></Field>
              <Field label="Text"><TextInput value={content.contact.body} onChange={(e) => setContent({ ...content, contact: { ...content.contact, body: e.target.value } })} /></Field>
            </div>

            <div className="card p-6">
              <h2 className="font-heading font-semibold">Sections — order & visibility</h2>
              <ul className="mt-4 space-y-2">
                {content.sectionsOrder.map((s, i) => {
                  const hidden = content.hiddenSections.includes(s);
                  const move = (dir: -1 | 1) => {
                    const order = [...content.sectionsOrder];
                    const j = i + dir; if (j < 0 || j >= order.length) return;
                    [order[i], order[j]] = [order[j], order[i]];
                    setContent({ ...content, sectionsOrder: order });
                  };
                  return (
                    <li key={s} className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                      <span className="font-medium capitalize">{s}</span>
                      {hidden && <span className="tag">hidden</span>}
                      <span className="ml-auto flex gap-2">
                        <button aria-label={`Move ${s} up`} className="btn-ghost p-2" onClick={() => move(-1)}><ArrowUp size={14} /></button>
                        <button aria-label={`Move ${s} down`} className="btn-ghost p-2" onClick={() => move(1)}><ArrowDown size={14} /></button>
                        <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => setContent({
                          ...content,
                          hiddenSections: hidden ? content.hiddenSections.filter((x) => x !== s) : [...content.hiddenSections, s],
                        })}>{hidden ? 'Show' : 'Hide'}</button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}

        {tab === 'theme' && (
          <section className="space-y-6">
            <h1 className="font-heading text-3xl font-bold">Visual Studio</h1>
            <p className="-mt-3 text-sm" style={{ color: 'var(--muted)' }}>Design the whole site here — presets, layers, appearance, typography and animation. Every control writes the validated design config stored in MongoDB; preview instantly, undo/redo freely, save draft, then publish. Nothing here is editable from the public site.</p>
            <div className="card p-6">
              <h2 className="font-heading font-semibold">Global design presets</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {DESIGN_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" className="project-card p-5 text-left"
                    onClick={() => { setTheme({ ...theme, ...preset.theme }); notify(`Preset "${preset.name}" applied to the draft — save draft, then publish.`); }}>
                    <span className="flex gap-1.5" aria-hidden>
                      {[preset.theme.bg, preset.theme.accent, preset.theme.accent2, preset.theme.accent3 || preset.theme.card].map((c, i) => (
                        <span key={i} className="h-6 w-6 rounded-full border" style={{ background: String(c), borderColor: 'var(--border)' }} />
                      ))}
                    </span>
                    <span className="font-heading mt-3 block font-semibold">{preset.name}</span>
                    <span className="mt-1 block text-[13px]" style={{ color: 'var(--muted)' }}>{preset.blurb}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="card p-6">
              <h2 className="font-heading flex items-center gap-2 font-semibold"><Layers size={17} style={{ color: 'var(--accent-2)' }} /> Layers — sections</h2>
              <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Reorder or hide sections; the published order is what visitors see.</p>
              <ul className="mt-4 space-y-2">
                {content.sectionsOrder.map((sec, i) => {
                  const hidden = content.hiddenSections.includes(sec);
                  const move = (dir: -1 | 1) => {
                    const order = [...content.sectionsOrder];
                    const j = i + dir; if (j < 0 || j >= order.length) return;
                    [order[i], order[j]] = [order[j], order[i]];
                    setContent({ ...content, sectionsOrder: order });
                  };
                  return (
                    <li key={sec} className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: 'var(--border)', opacity: hidden ? 0.55 : 1 }}>
                      <span className="font-heading font-semibold" style={{ color: 'var(--accent-2)' }}>{String(i + 1).padStart(2, '0')}</span>
                      <span className="font-medium capitalize">{sec}</span>
                      {hidden && <span className="tag">hidden</span>}
                      <span className="ml-auto flex gap-2">
                        <button aria-label={`Move ${sec} up`} className="btn-ghost p-2" onClick={() => move(-1)}><ArrowUp size={14} /></button>
                        <button aria-label={`Move ${sec} down`} className="btn-ghost p-2" onClick={() => move(1)}><ArrowDown size={14} /></button>
                        <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => setContent({
                          ...content,
                          hiddenSections: hidden ? content.hiddenSections.filter((x) => x !== sec) : [...content.hiddenSections, sec],
                        })}>{hidden ? 'Show' : 'Hide'}</button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="card grid gap-5 p-6 sm:grid-cols-2 xl:grid-cols-3">
              <h2 className="font-heading font-semibold sm:col-span-2 xl:col-span-3">Typography</h2>
              <Field label="Font family">
                <select className="input" value={theme.fontFamily} onChange={(e) => setThemeKey('fontFamily', e.target.value)}>
                  <option value="'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif">Inter (body, default)</option>
                  <option value="'Fraunces', Georgia, 'Times New Roman', serif">Fraunces (serif)</option>
                  <option value="Georgia, 'Times New Roman', serif">Georgia (serif)</option>
                  <option value="'Times New Roman', Times, serif">Times New Roman</option>
                  <option value="system-ui, sans-serif">System UI</option>
                </select>
              </Field>
              <Field label="Heading font">
                <select className="input" value={theme.headingFont} onChange={(e) => setThemeKey('headingFont', e.target.value)}>
                  <option value="'Fraunces', Georgia, 'Times New Roman', serif">Fraunces (serif display)</option>
                  <option value="'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif">Inter (default)</option>
                  <option value="Georgia, 'Times New Roman', serif">Georgia (serif)</option>
                  <option value="'Times New Roman', Times, serif">Times New Roman</option>
                </select>
              </Field>
              {([['baseFontSize', 'Body font size (px)', 14, 21, 1], ['headingSize', 'Heading size (px)', 32, 72, 2], ['fontWeight', 'Font weight', 300, 700, 100],
                 ['lineHeight', 'Line height', 1.2, 2, 0.05], ['letterSpacing', 'Letter spacing (px)', -1, 2, 0.1]] as const).map(([key, label, min, max, step]) => (
                <Field key={key} label={`${label}: ${theme[key]}`}>
                  <input type="range" min={min} max={max} step={step} value={Number(theme[key] ?? (key === 'headingSize' ? 48 : 0))} onChange={(e) => setThemeKey(key, Number(e.target.value))} />
                </Field>
              ))}
            </div>
            <div className="card grid gap-5 p-6 sm:grid-cols-2 xl:grid-cols-4">
              <h2 className="font-heading font-semibold sm:col-span-2 xl:col-span-4">Colours</h2>
              {([['bg', 'Background'], ['bgSecondary', 'Secondary background'], ['accent', 'Primary accent'], ['accent2', 'Secondary accent'], ['accent3', 'Sand accent'],
                 ['text', 'Text'], ['muted', 'Muted text'], ['card', 'Card background'], ['gradientFrom', 'Gradient from'], ['gradientTo', 'Gradient to']] as const).map(([key, label]) => (
                <Field key={key} label={`${label} (${theme[key]})`}>
                  <input type="color" className="input" value={String(theme[key]).startsWith('#') ? String(theme[key]) : '#1C262A'} onChange={(e) => setThemeKey(key, e.target.value)} />
                </Field>
              ))}
              <Field label="Border (CSS colour)"><TextInput value={theme.border} onChange={(e) => setThemeKey('border', e.target.value)} /></Field>
            </div>
            <div className="card grid gap-5 p-6 sm:grid-cols-2 xl:grid-cols-4">
              <h2 className="font-heading font-semibold sm:col-span-2 xl:col-span-4">Layout</h2>
              {([['sectionSpacing', 'Section spacing (px)', 40, 160, 4], ['containerWidth', 'Container width (px)', 860, 1440, 20],
                 ['cardRadius', 'Card radius (px)', 0, 36, 2], ['gridColumns', 'Project grid columns', 1, 4, 1]] as const).map(([key, label, min, max, step]) => (
                <Field key={key} label={`${label}: ${theme[key]}`}>
                  <input type="range" min={min} max={max} step={step} value={Number(theme[key])} onChange={(e) => setThemeKey(key, Number(e.target.value))} />
                </Field>
              ))}
              <h2 className="font-heading font-semibold sm:col-span-2 xl:col-span-4">Glass, glow & gradient</h2>
              {([['glassOpacity', 'Glass opacity', 0, 1, 0.05], ['blurIntensity', 'Backdrop blur (px)', 0, 32, 1],
                 ['glowIntensity', 'Glow intensity', 0, 1, 0.05], ['gradientAngle', 'Gradient angle (°)', 0, 360, 5],
                 ['transitionSpeed', 'Transition speed (ms)', 0, 900, 25], ['particleDensity', 'Particle density', 0, 2, 0.1]] as const).map(([key, label, min, max, step]) => (
                <Field key={key} label={`${label}: ${theme[key] ?? '—'}`}>
                  <input type="range" min={min} max={max} step={step} value={Number(theme[key] ?? min)} onChange={(e) => setThemeKey(key, Number(e.target.value))} />
                </Field>
              ))}
            </div>
            <div className="card grid gap-5 p-6 sm:grid-cols-2 xl:grid-cols-3">
              <h2 className="font-heading font-semibold sm:col-span-2 xl:col-span-3">Animation</h2>
              <label className="flex items-center gap-3 text-sm font-medium">
                <input type="checkbox" checked={theme.animationsEnabled} onChange={(e) => setThemeKey('animationsEnabled', e.target.checked)} className="h-5 w-5" style={{ accentColor: 'var(--accent)' }} />
                Enable animations
              </label>
              {([['animationSpeed', 'Animation speed', 0.4, 2.5, 0.1], ['animationDuration', 'Animation duration (s)', 0.15, 1.6, 0.05]] as const).map(([key, label, min, max, step]) => (
                <Field key={key} label={`${label}: ${theme[key]}`}>
                  <input type="range" min={min} max={max} step={step} value={Number(theme[key])} onChange={(e) => setThemeKey(key, Number(e.target.value))} />
                </Field>
              ))}
              <Field label="Scroll animation">
                <select className="input" value={theme.scrollAnimation} onChange={(e) => setThemeKey('scrollAnimation', e.target.value)}>
                  <option value="fade-up">Fade up</option><option value="fade">Fade</option>
                  <option value="slide-left">Slide from left</option><option value="zoom">Zoom</option>
                </select>
              </Field>
              <Field label="Transition style">
                <select className="input" value={theme.transitionStyle} onChange={(e) => setThemeKey('transitionStyle', e.target.value)}>
                  <option value="ease-out">Ease out</option><option value="ease-in-out">Ease in-out</option><option value="linear">Linear</option>
                </select>
              </Field>
              <Field label="Hover animation">
                <select className="input" value={theme.hoverAnimation} onChange={(e) => setThemeKey('hoverAnimation', e.target.value)}>
                  <option value="lift">Gentle lift</option><option value="none">None (subtle)</option>
                </select>
              </Field>
              <Field label="Animation preset">
                <select className="input" value={String(theme.animationPreset || 'cinematic')}
                  onChange={(e) => { setTheme({ ...theme, ...ANIMATION_PRESETS[e.target.value] }); notify(`Animation preset "${e.target.value}" applied to the draft.`); }}>
                  <option value="cinematic">Cinematic</option><option value="subtle">Subtle</option>
                  <option value="playful">Playful</option><option value="minimal">Minimal</option>
                </select>
              </Field>
              <div className="sm:col-span-2 xl:col-span-3">
                <p className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>Section effects</p>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-3">
                  {([['meshEnabled', 'Gradient mesh'], ['particlesEnabled', 'Particles'], ['shapesEnabled', 'Floating shapes'],
                     ['tiltEnabled', '3D card tilt'], ['glowEnabled', 'Contact glow']] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2.5 text-sm font-medium">
                      <input type="checkbox" checked={Boolean(theme[key] ?? true)} onChange={(e) => setThemeKey(key, e.target.checked)}
                        className="h-5 w-5" style={{ accentColor: 'var(--accent)' }} />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-[13px]" style={{ color: 'var(--muted)' }}>Visitors with prefers-reduced-motion always get a still site, whatever these say.</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'projects' && (
          <EntityEditor<Project>
            title="Projects" items={data.projects} busy={busy}
            empty={{ slug: 'new-project', title: 'New project', summary: '', description: '', tags: [], category: 'Software', githubUrl: 'https://github.com/Aranyan5', liveUrl: '', imageUrl: '', featured: false, order: data.projects.length + 1, published: true }}
            label={(p) => p.title}
            onSave={(p) => crudSave('/api/admin/projects', p, { ...p, _id: undefined })}
            onDelete={(p) => crudDelete('/api/admin/projects', p._id)}
            onError={(m) => setNotice({ kind: 'error', text: m })}
            render={(p, set) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title"><TextInput value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
                <Field label="Slug (URL)"><TextInput value={p.slug} onChange={(e) => set({ slug: e.target.value })} /></Field>
                <Field label="Category"><TextInput value={p.category} onChange={(e) => set({ category: e.target.value })} /></Field>
                <Field label="Order"><TextInput type="number" value={p.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
                <div className="sm:col-span-2"><Field label="Summary"><Area rows={2} value={p.summary} onChange={(e) => set({ summary: e.target.value })} /></Field></div>
                <div className="sm:col-span-2"><Field label="Full description"><Area rows={5} value={p.description} onChange={(e) => set({ description: e.target.value })} /></Field></div>
                <Field label="Tags (comma separated)"><TextInput value={p.tags.join(', ')} onChange={(e) => set({ tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
                <Field label="GitHub URL"><TextInput value={p.githubUrl} onChange={(e) => set({ githubUrl: e.target.value })} /></Field>
                <Field label="Live demo URL (leave empty if none)"><TextInput value={p.liveUrl} onChange={(e) => set({ liveUrl: e.target.value })} /></Field>
                <Field label="Image URL"><TextInput value={p.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} /></Field>
                <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
                  <UploadButton label="Upload project image" accept="image/png,image/jpeg,image/webp,image/gif" onDone={(url) => set({ imageUrl: url })} onError={(m) => setNotice({ kind: 'error', text: m })} />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.featured} onChange={(e) => set({ featured: e.target.checked })} /> Featured</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.published} onChange={(e) => set({ published: e.target.checked })} /> Published</label>
                </div>
              </div>
            )}
          />
        )}

        {tab === 'skills' && (
          <EntityEditor<Skill>
            title="Skills" items={data.skills} busy={busy}
            empty={{ name: 'New skill', category: 'Programming', level: 70, order: 99 }}
            label={(s) => `${s.name} (${s.category})`}
            onSave={(s) => crudSave('/api/admin/skills', s, { ...s, _id: undefined })}
            onDelete={(s) => crudDelete('/api/admin/skills', s._id)}
            onError={(m) => setNotice({ kind: 'error', text: m })}
            render={(s, set) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name"><TextInput value={s.name} onChange={(e) => set({ name: e.target.value })} /></Field>
                <Field label="Category"><TextInput value={s.category} onChange={(e) => set({ category: e.target.value })} /></Field>
                <Field label={`Proficiency: ${s.level}%`}><input type="range" min={0} max={100} value={s.level} onChange={(e) => set({ level: Number(e.target.value) })} /></Field>
                <Field label="Order"><TextInput type="number" value={s.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
              </div>
            )}
          />
        )}

        {tab === 'experience' && (
          <EntityEditor<Experience>
            title="Experience & leadership" items={data.experience} busy={busy}
            empty={{ role: 'New role', organisation: '', period: '', type: 'Internship', description: '', order: data.experience.length + 1 }}
            label={(e) => `${e.role} — ${e.organisation}`}
            onSave={(e) => crudSave('/api/admin/experience', e, { ...e, _id: undefined })}
            onDelete={(e) => crudDelete('/api/admin/experience', e._id)}
            onError={(m) => setNotice({ kind: 'error', text: m })}
            render={(e, set) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Role"><TextInput value={e.role} onChange={(ev) => set({ role: ev.target.value })} /></Field>
                <Field label="Organisation"><TextInput value={e.organisation} onChange={(ev) => set({ organisation: ev.target.value })} /></Field>
                <Field label="Period"><TextInput value={e.period} onChange={(ev) => set({ period: ev.target.value })} /></Field>
                <Field label="Type"><TextInput value={e.type} onChange={(ev) => set({ type: ev.target.value })} /></Field>
                <div className="sm:col-span-2"><Field label="Description"><Area rows={4} value={e.description} onChange={(ev) => set({ description: ev.target.value })} /></Field></div>
                <Field label="Order"><TextInput type="number" value={e.order} onChange={(ev) => set({ order: Number(ev.target.value) })} /></Field>
              </div>
            )}
          />
        )}

        {tab === 'certificates' && (
          <EntityEditor<Certificate>
            title="Certificates & achievements" items={data.certificates} busy={busy}
            empty={{ title: 'New certificate', issuer: '', year: '', imageUrl: '', credentialUrl: '', order: data.certificates.length + 1 }}
            label={(c) => `${c.title} — ${c.issuer}`}
            onSave={(c) => crudSave('/api/admin/certificates', c, { ...c, _id: undefined })}
            onDelete={(c) => crudDelete('/api/admin/certificates', c._id)}
            onError={(m) => setNotice({ kind: 'error', text: m })}
            render={(c, set) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title"><TextInput value={c.title} onChange={(e) => set({ title: e.target.value })} /></Field>
                <Field label="Issuer"><TextInput value={c.issuer} onChange={(e) => set({ issuer: e.target.value })} /></Field>
                <Field label="Year"><TextInput value={c.year} onChange={(e) => set({ year: e.target.value })} /></Field>
                <Field label="Order"><TextInput type="number" value={c.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
                <Field label="Credential URL (optional)"><TextInput value={c.credentialUrl} onChange={(e) => set({ credentialUrl: e.target.value })} /></Field>
                <Field label="Image URL"><TextInput value={c.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} /></Field>
                <div className="sm:col-span-2">
                  <UploadButton label="Upload certificate image/PDF" accept="image/png,image/jpeg,image/webp,application/pdf" onDone={(url) => set({ imageUrl: url })} onError={(m) => setNotice({ kind: 'error', text: m })} />
                </div>
              </div>
            )}
          />
        )}

        {tab === 'settings' && (
          <section>
            <h1 className="font-heading text-3xl font-bold">Settings</h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Signed in as {email}. Account security for the admin portal lives here — it is never editable from the public site.</p>
            <div className="mt-7">
              <ChangePasswordPanel onSuccess={notify} onError={(m) => setNotice({ kind: 'error', text: m })} />
            </div>
          </section>
        )}

        {tab === 'preview' && (
          <section>
            <div className="flex flex-wrap items-center gap-4">
              <h1 className="font-heading text-3xl font-bold">Live preview</h1>
              <span className="tag">{dirty ? 'Showing unsaved draft' : 'Showing saved draft'}</span>
              <div className="ml-auto flex gap-2" role="group" aria-label="Preview device">
                <button onClick={() => setPreviewMode('desktop')} aria-pressed={previewMode === 'desktop'}
                  className={previewMode === 'desktop' ? 'btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm' : 'btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm font-medium'}>
                  <Monitor size={15} /> Desktop
                </button>
                <button onClick={() => setPreviewMode('tablet')} aria-pressed={previewMode === 'tablet'}
                  className={previewMode === 'tablet' ? 'btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm' : 'btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm font-medium'}>
                  <Tablet size={15} /> Tablet
                </button>
                <button onClick={() => setPreviewMode('mobile')} aria-pressed={previewMode === 'mobile'}
                  className={previewMode === 'mobile' ? 'btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm' : 'btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm font-medium'}>
                  <Smartphone size={15} /> Mobile
                </button>
              </div>
            </div>
            <div className="mt-6 overflow-auto rounded-[var(--radius)] border" style={{ borderColor: 'var(--border)', maxHeight: '78vh' }}>
              <div className="mx-auto transition-all" style={{ width: previewMode === 'mobile' ? 390 : previewMode === 'tablet' ? 768 : '100%', ...themeVars(theme) }}>
                <SiteView site={previewSite} preview />
              </div>
            </div>
          </section>
        )}
      </main>

      {confirm && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 px-5" role="dialog" aria-modal="true" aria-label={confirm === 'publish' ? 'Confirm publish' : 'Confirm restore'}>
          <div className="card w-full max-w-md p-8" style={{ background: 'var(--bg-2)' }}>
            <h2 className="font-heading text-xl font-bold">{confirm === 'publish' ? 'Publish to the public site?' : 'Restore previous version?'}</h2>
            <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>
              {confirm === 'publish'
                ? 'Your draft content and theme will become live immediately, without redeploying. The current published version is snapshotted first so you can restore it.'
                : 'The site content, theme, projects, skills, experience and certificates will revert to the snapshot taken before your last publish.'}
            </p>
            <div className="mt-7 flex gap-3">
              <button onClick={confirm === 'publish' ? publish : restore} disabled={busy} className="btn-primary flex-1 px-5 py-3 text-sm disabled:opacity-60">
                {confirm === 'publish' ? 'Yes, publish' : 'Yes, restore'}
              </button>
              <button onClick={() => setConfirm(null)} className="btn-ghost flex-1 px-5 py-3 text-sm font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EntityEditor<T extends { _id?: string }>({
  title, items, empty, label, render, onSave, onDelete, busy,
}: {
  title: string; items: T[]; empty: T; label: (item: T) => string;
  render: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
  onSave: (item: T) => void; onDelete: (item: T) => void; busy: boolean;
  onError: (m: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, T>>({});
  const [adding, setAdding] = useState<T | null>(null);
  const get = (item: T) => drafts[item._id || ''] || item;
  const set = (item: T, patch: Partial<T>) =>
    setDrafts({ ...drafts, [item._id || '']: { ...get(item), ...patch } });

  return (
    <section>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-heading text-3xl font-bold">{title}</h1>
        <button onClick={() => setAdding(structuredClone(empty))} className="btn-primary ml-auto inline-flex items-center gap-2 px-4 py-2.5 text-sm"><Plus size={15} /> Add new</button>
      </div>
      <div className="mt-7 space-y-5">
        {adding && (
          <div className="card p-6" style={{ borderColor: 'var(--accent)' }}>
            <h2 className="font-heading mb-5 font-semibold">New item</h2>
            {render(adding, (patch) => setAdding({ ...adding, ...patch }))}
            <div className="mt-6 flex gap-3">
              <button disabled={busy} onClick={() => { onSave(adding); setAdding(null); }} className="btn-primary px-5 py-2.5 text-sm disabled:opacity-60">Create</button>
              <button onClick={() => setAdding(null)} className="btn-ghost px-5 py-2.5 text-sm font-medium">Cancel</button>
            </div>
          </div>
        )}
        {items.map((item) => {
          const current = get(item);
          const changed = JSON.stringify(current) !== JSON.stringify(item);
          return (
            <details key={item._id} className="card group">
              <summary className="cursor-pointer list-none px-6 py-5 font-medium marker:hidden">
                {label(item)} {changed && <span className="tag ml-2" style={{ color: '#fbbf24' }}>unsaved</span>}
              </summary>
              <div className="border-t px-6 pb-6 pt-5" style={{ borderColor: 'var(--border)' }}>
                {render(current, (patch) => set(item, patch))}
                <div className="mt-6 flex gap-3">
                  <button disabled={busy || !changed} onClick={() => onSave(current)} className="btn-primary px-5 py-2.5 text-sm disabled:opacity-50">Save changes</button>
                  <button disabled={busy} onClick={() => onDelete(item)} className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-red-300"><Trash2 size={15} /> Delete</button>
                </div>
              </div>
            </details>
          );
        })}
        {items.length === 0 && !adding && <p className="card p-8 text-center" style={{ color: 'var(--muted)' }}>Nothing here yet — add your first item.</p>}
      </div>
    </section>
  );
}
