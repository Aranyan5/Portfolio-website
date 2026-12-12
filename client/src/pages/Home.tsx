import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  ArrowRight, Award, Briefcase, ChevronDown, Download, ExternalLink, Github, GraduationCap,
  Linkedin, Mail, MapPin, Send, CheckCircle2, AlertCircle,
} from 'lucide-react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from 'recharts';
import type { SiteData, Project } from '../lib/types';
import { apiFetch, assetUrl } from '../lib/api';
import { AmbientBackground, CharReveal, Container, CursorGlow, Magnetic, Marquee, Reveal, ScrollProgress, SectionHeading, Tilt, scaledDuration, useButtonRipple, useMotionEnabled } from '../components/ui';

const NAV = [
  ['About', '#about'], ['Skills', '#skills'], ['Projects', '#projects'],
  ['Experience', '#experience'], ['Certificates', '#certifications'], ['Contact', '#contact'],
] as const;

export function ProjectCard({ project, theme, index }: { project: Project; theme: SiteData['theme']; index: number }) {
  return (
    <Reveal theme={theme} variant="card" delay={Math.min(index * 0.09, 0.36)} className="h-full">
      <Tilt theme={theme} className="h-full">
        <article className="project-card flex flex-col p-7">
          <div className="flex items-start justify-between gap-4">
            <p className="eyebrow">{project.category}{project.featured ? ' · featured' : ''}</p>
            <span className="case-numeral font-heading text-4xl" aria-hidden>{String(index + 1).padStart(2, '0')}</span>
          </div>
          {project.imageUrl && (
            <img src={assetUrl(project.imageUrl)} alt={`${project.title} preview`} loading="lazy"
              className="mt-5 h-44 w-full border object-cover" style={{ borderColor: 'var(--border)', borderRadius: 'calc(var(--radius) * 0.7)' }} />
          )}
          <h3 className="font-heading mt-4 text-2xl font-semibold leading-tight">
            <Link to={`/projects/${project.slug}`} className="hover:underline" style={{ textUnderlineOffset: 5 }}>{project.title}</Link>
          </h3>
          <p className="mt-3 flex-1" style={{ color: 'var(--muted)' }}>{project.summary}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies">
            {project.tags.map((t) => <li key={t} className="chip">{t}</li>)}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-[15px] font-medium">
            <Link to={`/projects/${project.slug}`} className="text-link inline-flex items-center gap-1.5" style={{ color: 'var(--accent-2)' }}>
              Read the case study <ArrowRight size={15} />
            </Link>
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-1.5" aria-label={`${project.title} on GitHub`}>
                <Github size={16} /> GitHub
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-1.5">
                <ExternalLink size={15} /> Live demo
              </a>
            )}
          </div>
        </article>
      </Tilt>
    </Reveal>
  );
}

function Hero({ site, preview }: { site: SiteData; preview?: boolean }) {
  const { content, theme } = site;
  const reduce = useReducedMotion();
  const animate = theme.animationsEnabled && !reduce && !preview;
  const { scrollY } = useScroll();
  const portraitY = useTransform(scrollY, [0, 700], [0, animate ? 56 : 0]);
  const headlineY = useTransform(scrollY, [0, 700], [0, animate ? -34 : 0]);
  const contents: [string, string][] = [
    ['About', '#about'], ['Skills', '#skills'], ['Projects', '#projects'],
    ['Experience', '#experience'], ['Certificates', '#certifications'], ['Contact', '#contact'],
  ];
  return (
    <section id="hero" className="relative">
      <Container className="pb-20 pt-36 lg:pt-44">
        <motion.div initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.7 }}
          className="double-rule flex flex-wrap items-baseline justify-between gap-3 pt-5">
          <p className="eyebrow">{content.hero.eyebrow}</p>
          <p className="flex items-center gap-2 text-[15px] italic" style={{ color: 'var(--muted)' }}>
            <MapPin size={14} aria-hidden /> {content.hero.location}
          </p>
        </motion.div>
        <div className="mt-12 grid gap-14 lg:grid-cols-[1.25fr_0.75fr]">
          <div>
            <motion.h1 className="font-heading font-bold leading-[0.98] tracking-tight"
              style={{ y: headlineY, fontSize: 'clamp(3.4rem, 9vw, calc(var(--heading-size, 52px) * 2))' }}>
              <CharReveal text={content.hero.headline} theme={theme} animate={animate} />
            </motion.h1>
            <motion.p initial={animate ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.2 }}
              className="grad-text font-heading mt-7 max-w-xl text-2xl font-semibold leading-snug sm:text-[1.7rem]">
              {content.hero.subheadline}
            </motion.p>
            <motion.p initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.35 }}
              className="mt-6 max-w-xl text-[1.05rem]" style={{ color: 'var(--muted)' }}>
              {content.hero.intro}
            </motion.p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Magnetic theme={theme}>
                <a href="#projects" className="btn-primary inline-flex items-center gap-2 px-6 py-3 text-[15px]">See the projects <ArrowRight size={16} /></a>
              </Magnetic>
              <Magnetic theme={theme}>
                <a href="#contact" className="btn-ghost inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium"><Mail size={16} /> Write to me</a>
              </Magnetic>
              <a href={content.hero.github} target="_blank" rel="noreferrer" aria-label="Aranyan on GitHub" className="btn-ghost inline-flex p-3"><Github size={18} /></a>
              <a href={content.hero.linkedin} target="_blank" rel="noreferrer" aria-label="Aranyan on LinkedIn" className="btn-ghost inline-flex p-3"><Linkedin size={18} /></a>
            </div>
            <div className="mt-10 max-w-xl">
              <p className="eyebrow">Résumés, three ways</p>
              <ul className="mt-2">
                {content.hero.resumes.map((r) => (
                  <li key={r.url}>
                    <a href={assetUrl(r.url)} download className="contents-link">
                      <Download size={14} aria-hidden /> {r.label}
                      <span className="ml-auto text-sm italic" style={{ color: 'var(--muted)' }}>PDF</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <motion.figure initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.25 }}
            style={{ y: portraitY }}
            className="portrait-frame mx-auto w-full max-w-sm self-start lg:mt-4">
            <img src={assetUrl(content.hero.photoUrl)} alt="Portrait of Aranyan T."
              className="aspect-[4/5] w-full object-cover object-top" />
            <figcaption>
              Aranyan T. — B.Tech CSE (Big Data Analytics), SRM Institute of Science
              and Technology, Tiruchirappalli, 2023–2027. CGPA 8.16/10.
            </figcaption>
          </motion.figure>
        </div>
        <div className="mt-14 border-y" style={{ borderColor: 'var(--border)' }}>
          <Marquee theme={theme} items={[...new Set(site.skills.map((sk) => sk.name))].slice(0, 14)} />
        </div>
        <nav aria-label="Contents" className="mt-10 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {contents.map(([label, href], i) => (
            <a key={href} href={href} className="contents-link">
              <span className="font-heading italic" style={{ color: 'var(--accent-2)' }}>{String(i + 1).padStart(2, '0')}</span>
              {label}
              <span className="ml-auto" aria-hidden>→</span>
            </a>
          ))}
        </nav>
      </Container>
    </section>
  );
}

function About({ site }: { site: SiteData }) {
  const { content, theme } = site;
  return (
    <section id="about" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <SectionHeading eyebrow="01 · About" title={content.about.heading} theme={theme} />
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.3fr_0.7fr]">
          <Reveal theme={theme}>
            <p className="max-w-2xl text-[1.08rem] leading-[1.8]" style={{ color: 'var(--muted)' }}>{content.about.body}</p>
            <blockquote className="font-heading mt-10 max-w-xl border-l-2 pl-6 text-2xl italic leading-snug"
              style={{ borderColor: 'var(--accent)', color: 'var(--text)' }}>
              “Clean the data first. The model is the easy part.”
            </blockquote>
            <h3 className="eyebrow mt-12">What I keep coming back to</h3>
            <ol className="mt-3 max-w-xl">
              {content.about.interests.map((item, i) => (
                <li key={item} className="contents-link">
                  <span className="font-heading italic" style={{ color: 'var(--accent-2)' }}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={{ color: 'var(--muted)' }}>{item}</span>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal theme={theme} delay={0.1}>
            <aside className="card p-7 lg:mt-2">
              <GraduationCap size={26} style={{ color: 'var(--accent)' }} aria-hidden />
              <p className="eyebrow mt-4">Education</p>
              <h3 className="font-heading mt-2 text-2xl font-semibold leading-snug">{content.about.education.degree}</h3>
              <p className="mt-3" style={{ color: 'var(--muted)' }}>{content.about.education.institution}</p>
              <p className="margin-note mt-6">
                {content.about.education.period} · {content.about.education.detail}.
                Based in {content.hero.location}; studying in Tiruchirappalli.
              </p>
            </aside>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function Skills({ site }: { site: SiteData }) {
  const { skills, theme } = site;
  const chartMotion = useMotionEnabled(theme);
  const chartsRef = useRef<HTMLDivElement>(null);
  const chartsInView = useInView(chartsRef, { once: true, margin: '-80px' });
  const chartAnimate = chartMotion && chartsInView;
  const categories = useMemo(() => [...new Set(skills.map((s) => s.category))], [skills]);
  const [active, setActive] = useState<string>('All');
  const visible = active === 'All' ? skills : skills.filter((s) => s.category === active);
  const radar = categories.map((c) => {
    const rows = skills.filter((s) => s.category === c);
    return { category: c.replace(' & ', ' & '), level: Math.round(rows.reduce((a, s) => a + s.level, 0) / Math.max(rows.length, 1)) };
  });
  const bars = [...visible].sort((a, b) => b.level - a.level).slice(0, 8).map((s) => ({ name: s.name, level: s.level }));
  const tooltipStyle = { background: theme.bgSecondary, border: `1px solid ${theme.border}`, borderRadius: 2, color: theme.text, fontSize: 13 };
  return (
    <section id="skills" style={{ paddingBlock: 'var(--section-spacing)', background: 'color-mix(in srgb,var(--bg-2) 38%,transparent)' }}>
      <Container>
        <SectionHeading eyebrow="02 · Skills" title="What I work with" theme={theme} />
        <div className="mt-10 flex flex-wrap gap-2" role="tablist" aria-label="Skill categories">
          {['All', ...categories].map((c) => (
            <button key={c} role="tab" aria-selected={active === c} onClick={() => setActive(c)}
              className={active === c ? 'btn-primary px-4 py-2 text-[13px]' : 'btn-ghost px-4 py-2 text-[13px] font-medium'}>
              {c}
            </button>
          ))}
        </div>
        <div ref={chartsRef} className="mt-8 grid gap-6 lg:grid-cols-2">
          <Reveal theme={theme}>
            <div className="card h-full p-6 sm:p-8">
              <h3 className="font-heading text-2xl font-semibold">By category</h3>
              <p className="mt-1 text-sm italic" style={{ color: 'var(--muted)' }}>Average self-rating across each group</p>
              <div className="mt-4 h-72" role="img" aria-label={`Radar chart: ${radar.map((r) => `${r.category} ${r.level}%`).join(', ')}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radar} outerRadius="72%">
                    <PolarGrid stroke={theme.border} />
                    <PolarAngleAxis dataKey="category" tick={{ fill: theme.muted, fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar dataKey="level" stroke={theme.accent} fill={theme.accent2} fillOpacity={0.28} isAnimationActive={chartAnimate} animationDuration={scaledDuration(theme, 1100)} animationEasing="ease-out" />
                    <Tooltip contentStyle={tooltipStyle} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Reveal>
          <Reveal theme={theme} delay={0.08}>
            <div className="card h-full p-6 sm:p-8">
              <h3 className="font-heading text-2xl font-semibold">{active === 'All' ? 'Strongest first' : active}</h3>
              <p className="mt-1 text-sm italic" style={{ color: 'var(--muted)' }}>Self-rated, honestly</p>
              <div className="mt-4 h-72" role="img" aria-label={`Bar chart: ${bars.map((b) => `${b.name} ${b.level}%`).join(', ')}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bars} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: theme.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={150} tick={{ fill: theme.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                    <Bar key={active} dataKey="level" radius={[0, 6, 6, 0]} barSize={14} isAnimationActive={chartAnimate} animationDuration={scaledDuration(theme, 1000)} animationEasing="ease-out">
                      {bars.map((_, i) => <Cell key={i} fill={i % 2 ? theme.accent2 : theme.accent} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Reveal>
        </div>
        <ul className="mt-10 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((s, i) => (
            <li key={s._id || s.name} className="border-b py-3" style={{ borderColor: 'color-mix(in srgb, var(--text) 10%, transparent)' }}>
              <div className="flex items-baseline gap-3">
                <span>{s.name}</span>
                <span className="ml-auto font-heading italic" style={{ color: 'var(--accent-2)' }}>{s.level}%</span>
              </div>
              <span className="skill-bar" aria-hidden>
                <motion.span initial={chartMotion ? { width: 0 } : false}
                  whileInView={{ width: `${s.level}%` }} viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: scaledDuration(theme, 0.9), delay: Math.min(i * 0.03, 0.3), ease: [0.22, 1, 0.36, 1] }}
                  style={chartMotion ? undefined : { width: `${s.level}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Projects({ site }: { site: SiteData }) {
  const { projects, theme } = site;
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category))], [projects]);
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState<'featured' | 'az' | 'za'>('featured');
  const visible = projects
    .filter((p) => filter === 'All' || p.category === filter)
    .sort((a, b) => sort === 'az' ? a.title.localeCompare(b.title) : sort === 'za' ? b.title.localeCompare(a.title) : Number(b.featured) - Number(a.featured) || a.order - b.order);
  return (
    <section id="projects" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="03 · Projects" title="Projects, in brief" theme={theme} />
          <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
            Sort
            <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort projects">
              <option value="featured">Featured first</option>
              <option value="az">Title A–Z</option>
              <option value="za">Title Z–A</option>
            </select>
          </label>
        </div>
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
          {['All', ...categories].map((c) => (
            <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c}
              className={filter === c ? 'btn-primary px-4 py-2 text-[13px]' : 'btn-ghost px-4 py-2 text-[13px] font-medium'}>{c}</button>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className="mt-8 border p-8 text-center italic" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Nothing in this category yet.</p>
        ) : (
          <div className="projects-grid mt-8" style={{ '--cols': theme.gridColumns || 2 } as CSSProperties}>
            {visible.map((p, i) => <ProjectCard key={p.slug} project={p} theme={theme} index={i} />)}
          </div>
        )}
      </Container>
    </section>
  );
}

function Experience({ site }: { site: SiteData }) {
  const { experience, theme } = site;
  const animate = useMotionEnabled(theme);
  const lineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: lineRef, offset: ['start 75%', 'end 45%'] });
  const lineScale = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  return (
    <section id="experience" style={{ paddingBlock: 'var(--section-spacing)', background: 'color-mix(in srgb,var(--bg-2) 38%,transparent)' }}>
      <Container>
        <SectionHeading eyebrow="04 · Experience" title="Where I have worked & led" theme={theme} />
        <div ref={lineRef} className="relative mt-14 max-w-3xl">
          <div aria-hidden className="absolute bottom-2 left-[5px] top-2 w-px" style={{ background: 'color-mix(in srgb, var(--text) 12%, transparent)' }} />
          <motion.div aria-hidden className="absolute bottom-2 left-[5px] top-2 w-[2px] origin-top"
            style={{ background: 'linear-gradient(var(--accent),var(--accent-2))', scaleY: animate ? lineScale : 1,
              boxShadow: '0 0 14px color-mix(in srgb, var(--accent) 55%, transparent)' }} />
          <div className="space-y-12">
            {experience.map((e, i) => (
              <Reveal key={e._id || e.role} theme={theme} delay={i * 0.05}>
                <article className="relative pl-10 sm:pl-14">
                  <motion.span className="timeline-node absolute left-0 top-[9px] h-[11px] w-[11px] rounded-full border-2"
                    style={{ background: 'var(--bg)', borderColor: 'var(--accent-2)', boxShadow: '0 0 12px color-mix(in srgb, var(--accent-2) 60%, transparent)' }} aria-hidden
                    initial={animate ? { scale: 0 } : false} whileInView={{ scale: 1 }} viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: scaledDuration(theme, 0.45), delay: 0.1, ease: 'backOut' }} />
                  <p className="eyebrow flex flex-wrap items-center gap-2">
                    <Briefcase size={14} aria-hidden /> {e.type} · {e.period}
                  </p>
                  <h3 className="font-heading mt-2 text-[1.65rem] font-semibold leading-tight">{e.role}</h3>
                  <p className="mt-1 italic" style={{ color: 'var(--muted)' }}>{e.organisation}</p>
                  <p className="mt-3 max-w-2xl" style={{ color: 'var(--muted)' }}>{e.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

function Certifications({ site }: { site: SiteData }) {
  const { certificates, theme } = site;
  return (
    <section id="certifications" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <SectionHeading eyebrow="05 · Certifications" title="Certificates on file" theme={theme} />
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {certificates.map((c, i) => (
            <Reveal key={c._id || c.title} theme={theme} delay={Math.min(i * 0.04, 0.24)}>
              <article className="project-card grid items-baseline gap-2 p-6 sm:grid-cols-[48px_1fr_auto] sm:gap-5">
                <span className="font-heading text-xl italic" style={{ color: 'var(--accent-2)' }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-heading text-[1.45rem] font-semibold leading-snug">{c.title}</h3>
                  <p className="mt-1 italic" style={{ color: 'var(--muted)' }}>{c.issuer}{c.year ? ` · ${c.year}` : ''}</p>
                  {c.imageUrl && <img src={assetUrl(c.imageUrl)} alt={`${c.title} certificate`} className="mt-4 max-h-52 border object-cover" style={{ borderColor: 'var(--border)' }} loading="lazy" />}
                </div>
                {c.credentialUrl ? (
                  <a href={c.credentialUrl} target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-1.5 text-[15px] font-medium" style={{ color: 'var(--accent)' }}>
                    <Award size={15} aria-hidden /> Credential <ExternalLink size={14} />
                  </a>
                ) : <span aria-hidden />}
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Contact({ site, preview }: { site: SiteData; preview?: boolean }) {
  const { content, theme } = site;
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'ok' | 'error'; text?: string }>({ kind: 'idle' });
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview) { setState({ kind: 'error', text: 'Preview mode — publish and use the live site to send messages.' }); return; }
    const form = new FormData(e.currentTarget);
    setState({ kind: 'sending' });
    try {
      const r = await apiFetch<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: form.get('name'), email: form.get('email'),
          subject: form.get('subject') || '', message: form.get('message'), website: form.get('website') || '',
        }),
      });
      setState({ kind: 'ok', text: r.message });
      e.currentTarget.reset();
    } catch (err) {
      setState({ kind: 'error', text: err instanceof Error ? err.message : 'Could not send. Please email me directly.' });
    }
  };
  return (
    <section id="contact" style={{ paddingBlock: 'var(--section-spacing)', background: 'color-mix(in srgb,var(--bg-2) 38%,transparent)' }}>
      <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading eyebrow="06 · Contact" title={content.contact.heading} theme={theme} />
          <Reveal theme={theme} delay={0.08}>
            <p className="mt-6 max-w-md" style={{ color: 'var(--muted)' }}>{content.contact.body}</p>
            <div className="mt-8 space-y-3 text-sm">
              <a href={`mailto:${content.hero.email}`} className="flex items-center gap-3 hover:underline"><Mail size={16} style={{ color: 'var(--accent-2)' }} /> {content.hero.email}</a>
              <a href={content.hero.github} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><Github size={16} style={{ color: 'var(--accent-2)' }} /> github.com/Aranyan5</a>
              <a href={content.hero.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><Linkedin size={16} style={{ color: 'var(--accent-2)' }} /> linkedin.com/in/aranyan-t</a>
              <p className="flex items-center gap-3" style={{ color: 'var(--muted)' }}><MapPin size={16} style={{ color: 'var(--accent-2)' }} /> {content.hero.location}</p>
            </div>
          </Reveal>
        </div>
        <Reveal theme={theme} delay={0.12}>
          <div className={`contact-glow ${theme.animationsEnabled && (theme.glowEnabled ?? true) ? 'contact-glow-animated' : ''}`}>
          <form onSubmit={submit} className="card relative p-7 sm:p-9" aria-label="Contact form">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">Your name
                <input name="name" required minLength={2} maxLength={120} className="input mt-2" placeholder="Jane Recruiter" autoComplete="name" />
              </label>
              <label className="block text-sm font-medium">Email
                <input name="email" type="email" required maxLength={200} className="input mt-2" placeholder="you@company.com" autoComplete="email" />
              </label>
            </div>
            <label className="mt-5 block text-sm font-medium">Subject
              <input name="subject" maxLength={200} className="input mt-2" placeholder="Internship opportunity" />
            </label>
            <label className="mt-5 block text-sm font-medium">Message
              <textarea name="message" required minLength={10} maxLength={5000} rows={5} className="input mt-2 resize-y" placeholder="Tell me about the role or project…" />
            </label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <div className="mt-6">
              <Magnetic theme={theme}>
                <button type="submit" disabled={state.kind === 'sending'} className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm disabled:opacity-60">
                  <Send size={16} /> {state.kind === 'sending' ? 'Sending…' : 'Send message'}
                </button>
              </Magnetic>
            </div>
            {state.kind === 'ok' && (
              <p role="status" className="mt-4 flex items-start gap-2 text-sm" style={{ color: 'var(--accent)' }}><CheckCircle2 size={17} className="mt-0.5 shrink-0" /> {state.text}</p>
            )}
            {state.kind === 'error' && (
              <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-red-300"><AlertCircle size={17} className="mt-0.5 shrink-0" /> {state.text}</p>
            )}
          </form>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

const SECTION_RENDERERS: Record<string, (site: SiteData, preview?: boolean) => ReactElement> = {
  hero: (site, preview) => <Hero site={site} preview={preview} />,
  about: (site) => <About site={site} />,
  skills: (site) => <Skills site={site} />,
  projects: (site) => <Projects site={site} />,
  experience: (site) => <Experience site={site} />,
  certifications: (site) => <Certifications site={site} />,
  contact: (site, preview) => <Contact site={site} preview={preview} />,
};

export function SiteView({ site, preview }: { site: SiteData; preview?: boolean }) {
  const order = site.content.sectionsOrder?.length ? site.content.sectionsOrder : Object.keys(SECTION_RENDERERS);
  const hidden = new Set(site.content.hiddenSections || []);
  return (
    <>
      {order.filter((s) => SECTION_RENDERERS[s] && !hidden.has(s)).map((s) => (
        <div key={s}>{SECTION_RENDERERS[s](site, preview)}</div>
      ))}
    </>
  );
}

export default function Home({ site }: { site: SiteData }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('');
  const motionOn = useMotionEnabled(site.theme);
  useButtonRipple(site.theme);

  // Scroll-spy for the animated nav indicator.
  useEffect(() => {
    const sections = NAV.map(([, href]) => document.querySelector(href)).filter(Boolean) as Element[];
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(`#${e.target.id}`);
      },
      { rootMargin: '-38% 0px -55% 0px' },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [site.content.sectionsOrder, site.content.hiddenSections]);

  return (
    <div className="relative min-h-screen">
      <AmbientBackground theme={site.theme} />
      <CursorGlow theme={site.theme} />
      <ScrollProgress theme={site.theme} />
      <a href="#about" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <header className="fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg) 72%, transparent)' }}>
        <Container>
          <nav className="flex items-center justify-between py-3.5" aria-label="Primary">
            <a href="#hero" className="font-heading text-xl font-bold">Aranyan <span className="grad-text">T.</span></a>
            <div className="hidden items-center gap-7 text-sm md:flex">
              {NAV.map(([label, href]) => (
                <a key={href} href={href} aria-current={active === href ? 'true' : undefined}
                  className="nav-link transition hover:text-[var(--accent-2)]"
                  style={{ color: active === href ? 'var(--text)' : 'var(--muted)' }}>
                  {label}
                  {active === href && (
                    motionOn
                      ? <motion.span layoutId="nav-indicator" className="nav-indicator" aria-hidden
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                      : <span className="nav-indicator" aria-hidden />
                  )}
                </a>
              ))}
              <Magnetic theme={site.theme}>
                <a href="#contact" className="btn-primary px-4 py-2 text-[14px]">Write to me</a>
              </Magnetic>
            </div>
            <button className="btn-ghost px-3 py-2 text-sm md:hidden" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
              Menu <ChevronDown size={15} className="inline" />
            </button>
          </nav>
          {menuOpen && (
            <div className="flex flex-col gap-1 border-t py-3 md:hidden" style={{ borderColor: 'var(--border)' }}>
              {NAV.map(([label, href]) => (
                <a key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={active === href ? 'true' : undefined}
                  className="px-2 py-2.5 text-[15px] hover:underline"
                  style={{ color: active === href ? 'var(--accent-2)' : undefined }}>{label}</a>
              ))}
            </div>
          )}
        </Container>
      </header>
      <main className="relative z-10">
        <SiteView site={site} />
      </main>
      <footer className="relative z-10 border-t" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg) 80%, transparent)' }}>
        <Container className="flex flex-col items-center justify-between gap-4 py-10 text-sm sm:flex-row">
          <p style={{ color: 'var(--muted)' }}>
            © {new Date().getFullYear()} Aranyan T. · Thanjavur, Tamil Nadu ·{' '}
            <Link to="/control-center" className="text-link">Admin portal</Link>
          </p>
          <div className="flex gap-3">
            <a href={site.content.hero.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="btn-ghost p-2.5"><Github size={16} /></a>
            <a href={site.content.hero.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="btn-ghost p-2.5"><Linkedin size={16} /></a>
            <a href={`mailto:${site.content.hero.email}`} aria-label="Email" className="btn-ghost p-2.5"><Mail size={16} /></a>
          </div>
        </Container>
      </footer>
    </div>
  );
}
