import type { Theme } from './types';

/** Global design presets for the Visual Studio. Applying one writes the
 *  whole token set into the draft theme (undoable, publish to go live). */
export interface DesignPreset { id: string; name: string; blurb: string; theme: Partial<Theme> }

const inter = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'vibrant-coastal', name: 'Vibrant Coastal Dusk', blurb: 'Luminous teal + periwinkle + sand on deep ink-teal',
    theme: {
      designVersion: 4, fontFamily: inter, headingFont: inter, baseFontSize: 16, headingSize: 52, letterSpacing: -0.2,
      bg: '#081114', bgSecondary: '#0C1A1E', accent: '#2DD4BF', accent2: '#8B9DFF', accent3: '#EFC27F', text: '#F2F0E9', muted: '#B7C4C0',
      card: '#122227', border: 'rgba(45,212,191,0.32)', gradientFrom: '#2DD4BF', gradientTo: '#8B9DFF', gradientAngle: 92,
      cardRadius: 18, glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.75, particleDensity: 1.2, transitionSpeed: 350,
      animationPreset: 'cinematic', scrollAnimation: 'fade-up', animationsEnabled: true,
      particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
    },
  },
  {
    id: 'cyan-abyss', name: 'Cyan Abyss', blurb: 'Deep blue-black, cyan-led, calmer motion',
    theme: {
      designVersion: 4, fontFamily: inter, headingFont: inter, baseFontSize: 16, headingSize: 50, letterSpacing: -0.2,
      bg: '#050A12', bgSecondary: '#0A1420', accent: '#22D3EE', accent2: '#38BDF8', accent3: '#EFC27F', text: '#EAF6FF', muted: '#8FB3C7',
      card: '#0D1B2A', border: 'rgba(34,211,238,0.22)', gradientFrom: '#22D3EE', gradientTo: '#818CF8', gradientAngle: 100,
      cardRadius: 18, glassOpacity: 0.5, blurIntensity: 16, glowIntensity: 0.45, particleDensity: 0.7, transitionSpeed: 400,
      animationPreset: 'subtle', scrollAnimation: 'fade', animationsEnabled: true,
      particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: false,
    },
  },
  {
    id: 'violet-mono', name: 'Violet Mono', blurb: 'Single-hue violet, minimal effects',
    theme: {
      designVersion: 4, fontFamily: inter, headingFont: inter, baseFontSize: 16, headingSize: 52, letterSpacing: -0.3,
      bg: '#0B0714', bgSecondary: '#140D24', accent: '#A78BFA', accent2: '#7C3AED', accent3: '#EFC27F', text: '#F3EFFF', muted: '#A79BC4',
      card: '#1B1230', border: 'rgba(167,139,250,0.25)', gradientFrom: '#7C3AED', gradientTo: '#C4B5FD', gradientAngle: 80,
      cardRadius: 14, glassOpacity: 0.45, blurIntensity: 10, glowIntensity: 0.35, particleDensity: 0.4, transitionSpeed: 300,
      animationPreset: 'minimal', scrollAnimation: 'fade-up', animationsEnabled: true,
      particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
    },
  },
  {
    id: 'midnight-neon', name: 'Midnight Neon (alt)', blurb: 'Electric violet + cyan on midnight',
    theme: {
      designVersion: 4, fontFamily: inter, headingFont: inter, baseFontSize: 16, headingSize: 52, letterSpacing: -0.2,
      bg: '#090B10', bgSecondary: '#111622', accent: '#8B5CF6', accent2: '#22D3EE', accent3: '#E879F9', text: '#F1F5F9', muted: '#94A3B8',
      card: '#191F2D', border: 'rgba(139,92,246,0.2)', gradientFrom: '#8B5CF6', gradientTo: '#22D3EE', gradientAngle: 92,
      cardRadius: 18, glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.6, particleDensity: 1, transitionSpeed: 350,
      animationPreset: 'cinematic', scrollAnimation: 'fade-up', animationsEnabled: true,
      particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
    },
  },
  {
    id: 'coastal-dusk', name: 'Coastal Dusk (legacy)', blurb: 'Muted teal editorial, Fraunces serif',
    theme: {
      designVersion: 4, fontFamily: inter, headingFont: "'Fraunces', Georgia, 'Times New Roman', serif",
      baseFontSize: 17, headingSize: 48, letterSpacing: 0,
      bg: '#0F1416', bgSecondary: '#171F22', accent: '#6FA8A0', accent2: '#8A9BC8', accent3: '#CBB59A', text: '#E8E6DF', muted: '#A8B0AC',
      card: '#1C262A', border: 'rgba(232,230,223,0.15)', gradientFrom: '#8A9BC8', gradientTo: '#6FA8A0', gradientAngle: 92,
      cardRadius: 4, glassOpacity: 0.85, blurIntensity: 0, glowIntensity: 0.1, particleDensity: 0.3, transitionSpeed: 350,
      animationPreset: 'subtle', scrollAnimation: 'fade-up', animationsEnabled: true,
      particlesEnabled: false, meshEnabled: false, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
    },
  },
];

/** Animation presets: one click sets the motion character. */
export const ANIMATION_PRESETS: Record<string, Partial<Theme>> = {
  cinematic: { animationPreset: 'cinematic', animationSpeed: 1, animationDuration: 0.7, scrollAnimation: 'fade-up', transitionSpeed: 350 },
  subtle: { animationPreset: 'subtle', animationSpeed: 1.2, animationDuration: 0.45, scrollAnimation: 'fade', transitionSpeed: 300 },
  playful: { animationPreset: 'playful', animationSpeed: 1.4, animationDuration: 0.55, scrollAnimation: 'zoom', transitionSpeed: 280 },
  minimal: { animationPreset: 'minimal', animationSpeed: 1.6, animationDuration: 0.3, scrollAnimation: 'fade', transitionSpeed: 200 },
};
