import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { Theme } from '../lib/types';

export function themeVars(theme: Theme): CSSProperties {
  return {
    '--bg': theme.bg, '--bg-2': theme.bgSecondary, '--accent': theme.accent, '--accent-2': theme.accent2,
    '--accent-3': theme.accent3 || '#EFC27F', '--text': theme.text, '--muted': theme.muted, '--card': theme.card, '--border': theme.border,
    '--gradient-from': theme.gradientFrom, '--gradient-to': theme.gradientTo,
    '--radius': `${theme.cardRadius}px`, '--section-spacing': `${theme.sectionSpacing}px`,
    '--container': `${theme.containerWidth}px`, '--heading-font': theme.headingFont,
    '--glass-opacity': String(theme.glassOpacity ?? 0.55), '--blur': `${theme.blurIntensity ?? 14}px`,
    '--glow': String(theme.glowIntensity ?? 0.5), '--transition-speed': `${theme.transitionSpeed ?? 350}ms`,
    '--gradient-angle': `${theme.gradientAngle ?? 92}deg`,
    '--heading-size': `${theme.headingSize ?? 48}px`,
    fontFamily: theme.fontFamily, fontSize: `${theme.baseFontSize}px`, fontWeight: theme.fontWeight,
    lineHeight: theme.lineHeight, letterSpacing: `${theme.letterSpacing}px`,
    background: theme.bg, color: theme.text,
  } as CSSProperties;
}

/** Single gate for every decorative effect: admin toggle + OS reduced-motion. */
export function useMotionEnabled(theme: Theme): boolean {
  const reduce = useReducedMotion();
  return theme.animationsEnabled && !reduce;
}

/** Duration scaled by the admin speed setting (higher speed = shorter). */
export function scaledDuration(theme: Theme, base: number): number {
  return base / Math.max(theme.animationSpeed || 1, 0.1);
}

function pointerFine(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function Reveal({ children, theme, delay = 0, className, variant }: {
  children: ReactNode; theme: Theme; delay?: number; className?: string; variant?: 'card';
}) {
  const enabled = useMotionEnabled(theme);
  const variants: Record<string, { y?: number; x?: number; scale?: number }> = {
    'fade-up': { y: 26 }, 'fade': {}, 'slide-left': { x: -28 }, 'zoom': { scale: 0.96 },
  };
  const from = variant === 'card'
    ? { y: 44, rotateX: 7, scale: 0.975 }
    : (variants[theme.scrollAnimation] || variants['fade-up']);
  return (
    <motion.div
      className={className}
      style={variant === 'card' ? { transformPerspective: 1100 } : undefined}
      initial={enabled ? { opacity: 0, filter: 'blur(6px)', clipPath: 'inset(6% 0% 6% 0% round 18px)', ...from } : false}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotateX: 0, filter: 'blur(0px)', clipPath: 'inset(0% 0% 0% 0% round 18px)' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: scaledDuration(theme, theme.animationDuration * 1.25), delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Cursor-following luminous glow; fine pointers + motion-enabled only. */
export function CursorGlow({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme) && (theme.glowEnabled ?? true);
  const x = useMotionValue(-600); const y = useMotionValue(-600);
  const sx = useSpring(x, { stiffness: 55, damping: 18, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 55, damping: 18, mass: 0.6 });
  useEffect(() => {
    if (!enabled || !pointerFine()) return;
    const onMove = (e: globalThis.MouseEvent) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [enabled, x, y]);
  if (!enabled) return null;
  return <motion.div aria-hidden className="cursor-glow" style={{ x: sx, y: sy }} />;
}

/** Kinetic marquee of real skill names; static wrap when motion is off. */
export function Marquee({ items, theme }: { items: string[]; theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  if (!items.length) return null;
  if (!enabled) {
    return (
      <div className="flex flex-wrap gap-x-8 gap-y-2 py-4" aria-hidden>
        {items.map((t) => <span key={t} className="marquee-item">{t}</span>)}
      </div>
    );
  }
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee-track">
        {row.map((t, i) => <span key={`${t}-${i}`} className="marquee-item">{t} ✦</span>)}
      </div>
    </div>
  );
}

/** Subtle magnetic pull toward the cursor; fine pointers only. */
export function Magnetic({ children, theme }: { children: ReactNode; theme?: Theme }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const enabled = !reduce && (theme ? theme.animationsEnabled : true);
  const onMove = (e: MouseEvent) => {
    if (!enabled || !ref.current || !pointerFine()) return;
    const r = ref.current.getBoundingClientRect();
    const x = Math.max(-6, Math.min(6, (e.clientX - r.left - r.width / 2) * 0.16));
    const y = Math.max(-5, Math.min(5, (e.clientY - r.top - r.height / 2) * 0.24));
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ''; };
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={reset}
      style={{ transition: 'transform .3s cubic-bezier(.22,1,.36,1)', display: 'inline-block', willChange: 'transform' }}>
      {children}
    </div>
  );
}

/**
 * Ripple on .btn-primary/.btn-ghost clicks, delegated so every public button
 * gets it without markup changes. Call only on public pages (not admin).
 */
export function useButtonRipple(theme: Theme) {
  const enabled = useMotionEnabled(theme);
  useEffect(() => {
    if (!enabled) return;
    const onClick = (e: globalThis.MouseEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('.btn-primary, .btn-ghost');
      if (!target || target.hasAttribute('disabled')) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const span = document.createElement('span');
      span.className = 'btn-ripple';
      span.setAttribute('aria-hidden', 'true');
      const cx = e.detail === 0 ? rect.width / 2 : e.clientX - rect.left;
      const cy = e.detail === 0 ? rect.height / 2 : e.clientY - rect.top;
      span.style.width = span.style.height = `${size}px`;
      span.style.left = `${cx - size / 2}px`;
      span.style.top = `${cy - size / 2}px`;
      target.appendChild(span);
      window.setTimeout(() => span.remove(), 650);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [enabled]);
}

/** Character-by-character hero reveal. Screen readers get the plain text once. */
export function CharReveal({ text, theme, animate }: { text: string; theme: Theme; animate: boolean }) {
  if (!animate) return <>{text}</>;
  let charIndex = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, wi, words) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {[...word].map((ch, ci) => {
              const i = charIndex++;
              return (
                <motion.span key={ci} className="inline-block"
                  initial={{ opacity: 0, y: '0.35em', rotate: 2 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ duration: scaledDuration(theme, 0.55), delay: 0.08 + i * scaledDuration(theme, 0.028), ease: [0.22, 1, 0.36, 1] }}>
                  {ch}
                </motion.span>
              );
            })}
            {wi < words.length - 1 ? '\u00A0' : ''}
          </span>
        ))}
      </span>
    </>
  );
}

/** Subtle 3D tilt + soft sheen for project rows; fine pointers only. */
export function Tilt({ children, theme, className }: { children: ReactNode; theme: Theme; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const enabled = useMotionEnabled(theme) && (theme.tiltEnabled ?? true) && theme.hoverAnimation !== 'none';
  const onMove = (e: MouseEvent) => {
    const el = ref.current;
    if (!enabled || !el || !pointerFine()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(1100px) rotateX(${((0.5 - py) * 3.2).toFixed(2)}deg) rotateY(${((px - 0.5) * 4).toFixed(2)}deg)`;
    el.style.setProperty('--tilt-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--tilt-y', `${(py * 100).toFixed(1)}%`);
    el.classList.add('tilt-active');
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = '';
    el.classList.remove('tilt-active');
  };
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={reset} className={`tilt ${className || ''}`}>
      {children}
    </div>
  );
}

const PARTICLE_COLORS = ['45,212,191', '139,157,255', '239,194,127'];

/**
 * Fixed ambient backdrop for the public homepage: slowly drifting gradient
 * mesh, a few floating geometric outlines, and a capped canvas particle
 * field. Pauses when the tab is hidden; static (gradient only) when motion
 * is disabled in admin or by prefers-reduced-motion.
 */
export function AmbientBackground({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { scrollY } = useScroll();
  const meshY = useTransform(scrollY, [0, 2400], [0, enabled ? 130 : 0]);
  const shapeY = useTransform(scrollY, [0, 2400], [0, enabled ? -90 : 0]);

  useEffect(() => {
    if (!enabled || !(theme.particlesEnabled ?? true)) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    type P = { x: number; y: number; r: number; vx: number; vy: number; c: string; a: number };
    let particles: P[] = [];
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      const density = Math.max(0, Math.min(2, theme.particleDensity ?? 1));
      const cap = Math.round((window.innerWidth < 640 ? 26 : 52) * density);
      const count = Math.min(cap, Math.floor((window.innerWidth * window.innerHeight) / 26000));
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: (0.8 + Math.random() * 1.6) * dpr,
        vx: (Math.random() - 0.5) * 0.14 * dpr,
        vy: (-0.05 - Math.random() * 0.16) * dpr,
        c: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        a: 0.22 + Math.random() * 0.42,
      }));
    };
    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -4) { p.y = canvas.height + 4; p.x = Math.random() * canvas.width; }
        if (p.x < -4) p.x = canvas.width + 4;
        if (p.x > canvas.width + 4) p.x = -4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.c},${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      running = !document.hidden;
      cancelAnimationFrame(raf);
      if (running) raf = requestAnimationFrame(tick);
    };
    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, theme.particleDensity, theme.particlesEnabled]);

  return (
    <div aria-hidden className="ambient-bg">
      {(theme.meshEnabled ?? true) && <motion.div style={{ y: meshY }} className={`ambient-mesh ${enabled ? 'ambient-mesh-animated' : ''}`} />}
      {enabled && (theme.shapesEnabled ?? true) && (
        <motion.div style={{ y: shapeY }} className="absolute inset-0">
          <span className="ambient-shape ambient-shape-ring" />
          <span className="ambient-shape ambient-shape-square" />
          <span className="ambient-shape ambient-shape-diamond" />
          <span className="ambient-shape ambient-shape-plus" />
        </motion.div>
      )}
      {enabled && (theme.particlesEnabled ?? true) && <canvas ref={canvasRef} className="ambient-particles" />}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, theme }: { eyebrow: string; title: string; theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const [number, ...rest] = eyebrow.split('·').map((x) => x.trim());
  return (
    <Reveal theme={theme}>
      <motion.div className="section-rule mb-6" aria-hidden
        initial={enabled ? { scaleX: 0 } : false}
        whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: scaledDuration(theme, 0.9), ease: [0.22, 1, 0.36, 1] }} />
      <div className="flex items-baseline gap-5 pt-1">
        <span className="case-numeral font-heading text-5xl sm:text-6xl" aria-hidden>{number}</span>
        <div>
          <p className="eyebrow">{rest.join(' · ') || eyebrow}</p>
          <h2 className="font-heading mt-1 font-semibold leading-[1.08]" style={{ fontSize: 'clamp(2rem, 5vw, var(--heading-size, 48px))' }}>{title}</h2>
        </div>
      </div>
    </Reveal>
  );
}

/** Thin reading-progress rule at the very top; honours admin + OS motion settings. */
export function ScrollProgress({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  if (!enabled) return null;
  return (
    <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[70] h-[4px] origin-left"
      style={{ scaleX, background: 'linear-gradient(90deg,var(--gradient-from),var(--accent-3),var(--gradient-to))', boxShadow: '0 0 18px color-mix(in srgb, var(--accent) 70%, transparent)' }} />
  );
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full px-5 sm:px-8 ${className}`} style={{ maxWidth: 'var(--container)' }}>{children}</div>;
}
