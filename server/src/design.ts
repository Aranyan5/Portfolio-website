/**
 * Vibrant coastal-dusk design tokens — single source for server defaults.
 * Deep ink-teal base with luminous teal, periwinkle and sand accents
 * (vibrant-ized from the earlier muted coastal palette). Text/muted/accent
 * colours meet WCAG AA on the background and card surfaces.
 */
export const V3_THEME = {
  designVersion: 4,
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  baseFontSize: 16, headingSize: 52, fontWeight: 400, lineHeight: 1.65, letterSpacing: -0.2,
  bg: '#081114', bgSecondary: '#0C1A1E', accent: '#2DD4BF', accent2: '#8B9DFF', accent3: '#EFC27F',
  text: '#F2F0E9', muted: '#B7C4C0', card: '#122227', border: 'rgba(45,212,191,0.32)',
  gradientFrom: '#2DD4BF', gradientTo: '#8B9DFF', gradientAngle: 92,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 18, gridColumns: 2,
  glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.75, particleDensity: 1.2,
  transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out',
  scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
} as const;

/** Untouched V3 (electric violet/cyan) defaults, for upgrade detection. */
const V3_DEFAULTS: Record<string, unknown> = {
  bg: '#090B10', bgSecondary: '#111622', accent: '#8B5CF6', accent2: '#22D3EE',
  text: '#F1F5F9', muted: '#94A3B8', card: '#191F2D', border: 'rgba(139,92,246,0.2)',
  gradientFrom: '#8B5CF6', gradientTo: '#22D3EE', glowIntensity: 0.5, particleDensity: 1,
};

const PALETTE_KEYS = [
  'fontFamily','headingFont','baseFontSize','headingSize','letterSpacing','bg','bgSecondary',
  'accent','accent2','accent3','text','muted','card','border','gradientFrom','gradientTo','cardRadius',
] as const;

/**
 * Backward-compatible upgrade:
 * - Pre-V3 themes adopt the vibrant coastal palette/typography/radius,
 *   keeping the owner's layout/animation choices.
 * - V3 themes: fields still at untouched V3 defaults move to the vibrant
 *   coastal values; any colour the admin actually chose is preserved.
 * - Current themes only gain missing fields.
 */
export function normalizeTheme(input: unknown): Record<string, unknown> {
  const theme = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const version = Number(theme.designVersion) || 0;
  if (version >= 4) return { ...V3_THEME, ...theme };
  if (version === 3) {
    const upgraded: Record<string, unknown> = { ...V3_THEME, ...theme, designVersion: 4 };
    for (const [key, oldDefault] of Object.entries(V3_DEFAULTS)) {
      if (theme[key] === oldDefault) upgraded[key] = V3_THEME[key as keyof typeof V3_THEME];
    }
    if (theme.accent3 === undefined) upgraded.accent3 = V3_THEME.accent3;
    return upgraded;
  }
  const upgraded: Record<string, unknown> = { ...V3_THEME, ...theme, designVersion: 4 };
  for (const key of PALETTE_KEYS) upgraded[key] = V3_THEME[key];
  return upgraded;
}
