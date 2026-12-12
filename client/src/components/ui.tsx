import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { Theme } from '../lib/types';

export function themeVars(theme: Theme): CSSProperties {
  return {
    '--bg': theme.bg, '--bg-2': theme.bgSecondary, '--accent': theme.accent, '--accent-2': theme.accent2,
    '--text': theme.text, '--muted': theme.muted, '--card': theme.card, '--border': theme.border,
    '--gradient-from': theme.gradientFrom, '--gradient-to': theme.gradientTo,
    '--radius': `${theme.cardRadius}px`, '--section-spacing': `${theme.sectionSpacing}px`,
    '--container': `${theme.containerWidth}px`, '--heading-font': theme.headingFont,
    '--heading-size': `${theme.headingSize ?? 48}px`,
    fontFamily: theme.fontFamily, fontSize: `${theme.baseFontSize}px`, fontWeight: theme.fontWeight,
    lineHeight: theme.lineHeight, letterSpacing: `${theme.letterSpacing}px`,
    background: theme.bg, color: theme.text,
  } as CSSProperties;
}

export function Reveal({ children, theme, delay = 0, className }: { children: ReactNode; theme: Theme; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const enabled = theme.animationsEnabled && !reduce;
  const variants: Record<string, { y?: number; x?: number; scale?: number }> = {
    'fade-up': { y: 18 }, 'fade': {}, 'slide-left': { x: -20 }, 'zoom': { scale: 0.98 },
  };
  const from = variants[theme.scrollAnimation] || variants['fade-up'];
  return (
    <motion.div
      className={className}
      initial={enabled ? { opacity: 0, ...from } : false}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: theme.animationDuration / Math.max(theme.animationSpeed, 0.1), delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const onMove = (e: MouseEvent) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ''; };
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={reset} style={{ transition: 'transform .25s ease', display: 'inline-block' }}>
      {children}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, theme }: { eyebrow: string; title: string; theme: Theme }) {
  const [number, ...rest] = eyebrow.split('·').map((x) => x.trim());
  return (
    <Reveal theme={theme}>
      <div className="flex items-baseline gap-5 border-t pt-6" style={{ borderColor: 'var(--border)' }}>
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
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  if (!theme.animationsEnabled || reduce) return null;
  return (
    <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left"
      style={{ scaleX, background: 'linear-gradient(90deg,var(--gradient-from),var(--gradient-to))' }} />
  );
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full px-5 sm:px-8 ${className}`} style={{ maxWidth: 'var(--container)' }}>{children}</div>;
}
