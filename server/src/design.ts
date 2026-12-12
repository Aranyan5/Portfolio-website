/** V3 premium immersive design tokens — single source for server defaults. */
export const V3_THEME = {
  designVersion: 3,
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  baseFontSize: 16, headingSize: 52, fontWeight: 400, lineHeight: 1.65, letterSpacing: -0.2,
  bg: '#090B10', bgSecondary: '#111622', accent: '#8B5CF6', accent2: '#22D3EE',
  text: '#F1F5F9', muted: '#94A3B8', card: '#191F2D', border: 'rgba(139,92,246,0.2)',
  gradientFrom: '#8B5CF6', gradientTo: '#22D3EE', gradientAngle: 92,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 18, gridColumns: 2,
  glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.5, particleDensity: 1,
  transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out',
  scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
} as const;

const PALETTE_KEYS = [
  'fontFamily','headingFont','baseFontSize','headingSize','letterSpacing','bg','bgSecondary',
  'accent','accent2','text','muted','card','border','gradientFrom','gradientTo','cardRadius',
] as const;

/**
 * Backward-compatible upgrade: themes saved before V3 (no designVersion)
 * keep the owner's layout/animation choices but adopt the V3 palette,
 * typography and radius. V3 themes only gain any missing new fields.
 */
export function normalizeTheme(input: unknown): Record<string, unknown> {
  const theme = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  if (Number(theme.designVersion) >= 3) return { ...V3_THEME, ...theme };
  const upgraded: Record<string, unknown> = { ...V3_THEME, ...theme, designVersion: 3 };
  for (const key of PALETTE_KEYS) upgraded[key] = V3_THEME[key];
  return upgraded;
}
