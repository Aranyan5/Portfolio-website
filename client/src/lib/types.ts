export interface Theme {
  fontFamily: string; headingFont: string; baseFontSize: number; headingSize: number; fontWeight: number;
  lineHeight: number; letterSpacing: number; bg: string; bgSecondary: string;
  accent: string; accent2: string; accent3?: string; text: string; muted: string; card: string; border: string;
  gradientFrom: string; gradientTo: string; sectionSpacing: number; containerWidth: number;
  cardRadius: number; gridColumns: number; animationsEnabled: boolean; animationSpeed: number;
  animationDuration: number; transitionStyle: string; scrollAnimation: string; hoverAnimation: string;
  designVersion?: number; gradientAngle?: number; glassOpacity?: number; blurIntensity?: number;
  glowIntensity?: number; particleDensity?: number; transitionSpeed?: number; animationPreset?: string;
  particlesEnabled?: boolean; meshEnabled?: boolean; tiltEnabled?: boolean; glowEnabled?: boolean; shapesEnabled?: boolean;
  [key: string]: string | number | boolean | undefined;
}

export interface ResumeLink { label: string; url: string }
export interface Content {
  hero: {
    eyebrow: string; headline: string; subheadline: string; intro: string; location: string;
    email: string; github: string; linkedin: string; photoUrl: string; resumes: ResumeLink[];
  };
  about: {
    heading: string; body: string;
    education: { degree: string; institution: string; period: string; detail: string };
    interests: string[];
  };
  contact: { heading: string; body: string };
  sectionsOrder: string[];
  hiddenSections: string[];
  [key: string]: unknown;
}

export interface Project {
  _id?: string; slug: string; title: string; summary: string; description: string;
  tags: string[]; category: string; githubUrl: string; liveUrl: string; imageUrl: string;
  featured: boolean; order: number; published: boolean;
}
export interface Skill { _id?: string; name: string; category: string; level: number; order: number }
export interface Experience { _id?: string; role: string; organisation: string; period: string; type: string; description: string; order: number }
export interface Certificate { _id?: string; title: string; issuer: string; year: string; imageUrl: string; credentialUrl: string; order: number }
export interface SiteData {
  content: Content; theme: Theme; projects: Project[]; skills: Skill[];
  experience: Experience[]; certificates: Certificate[]; fromApi: boolean;
}
export interface ContactMessage {
  _id: string; name: string; email: string; subject: string; message: string;
  read: boolean; createdAt: string;
}
