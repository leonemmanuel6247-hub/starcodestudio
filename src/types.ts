/* Modèle de données central de Star Code Studio. */

/** Thèmes visuels (couleur d'accent) — cf. cahier des charges §5. */
export type ThemeId =
  | 'neon' | 'white' | 'cendre' | 'grey' | 'indigo'
  | 'menthe' | 'golden' | 'cosmic' | 'red';

/** Polices proposées dans l'éditeur (chargées via Google Fonts). */
export type FontId = 'Outfit' | 'Space Grotesk' | 'Inter' | 'Fira Code' | 'Playfair Display';

/** Clé de modèle stockée dans la configuration du site. */
export type TemplateKey = 'standard' | 'locked' | 'multipage';

/** Types de sections connus du moteur de rendu. */
export type SectionType =
  | 'hero'
  | 'about'
  | 'services'
  | 'resources'
  | 'why'
  | 'testimonials'
  | 'stats'
  | 'cta'
  | 'contact-info'
  | 'contact-form'
  | 'signup-form'
  | 'protected-slot'
  | 'legal-conditions'
  | 'legal-privacy';

/** Une ressource affichée dans la section « ressources ». */
export interface ResourceItem {
  title: string;
  description: string;
  link?: string;
  meta: string;
  mediaType?: 'image' | 'video' | 'none';
  mediaUrl?: string;
  mediaPosition?: 'top' | 'bottom' | 'left' | 'right';
  fontSize?: string;
  localFileName?: string;
  localDataUrl?: string;
}

export interface ServiceItem {
  name: string;
  description: string;
  price?: string;
}

export interface TestimonialItem {
  author: string;
  text: string;
  rating?: number;
}

export interface StatItem {
  value: string;
  label: string;
}

export interface SiteConfig {
  // Identité
  projectName: string;
  title: string;
  tagline: string;
  description: string;
  mission?: string;
  vision?: string;

  // Référencement
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  faviconDataUrl?: string;

  // Apparence
  theme: ThemeId;
  primaryColor: string;
  fontFamily: FontId;
  textColor: string;
  bgColor: string;
  backgroundStyle: 'constellation' | 'stars_only' | 'static';
  animationSpeed: number;
  particleDensity: number;
  logoDataUrl?: string;
  watermark?: string;

  // Modèle et structure (pages/sections)
  template: TemplateKey;
  hiddenPages?: string[];
  hiddenSections?: string[];
  sectionOrder?: Record<string, string[]>;

  // Contenus
  resources: ResourceItem[];
  services: ServiceItem[];
  testimonials: TestimonialItem[];
  stats: StatItem[];
  values: string[];
  whyChooseUs: string[];

  // Contact
  phone?: string;
  whatsapp?: string;
  address?: string;
  schedule?: string;
  social?: { facebook?: string; instagram?: string; tiktok?: string; linkedin?: string };
  /** URL du serveur Star Code qui reçoit les formulaires (défaut : même origine). */
  apiEndpoint?: string;

  // Protection (modèle « Protégé »)
  protectionPassword?: string;

  // Publication
  deploymentType: 'free' | 'premium';
  registrationUrl: string;
  resourcesUrl: string;
  premiumSheetId?: string;
  projectToken?: string;
  status?: 'draft' | 'published';
  publishedUrl?: string;
}

/** Utilisateur connecté localement (formulaire d'inscription du studio). */
export interface UserData {
  lastName: string;
  firstName: string;
  grade?: string;
  email: string;
  country: string;
  ip: string;
  userAgent: string;
  birthDate: {
    day: number;
    month: number;
    year: number;
  };
}

export type Page = 'landing' | 'signup' | 'customization';

/** Métadonnées d'un projet enregistré localement (écran « Mes projets »). */
export interface ProjectMeta {
  id: string;
  title: string;
  template: TemplateKey;
  updatedAt: string;
}
