/* Catalogue des modèles — cf. cahier des charges §3 et §4.1.
   Chaque modèle déclare ses pages, leurs sections (dans l'ordre) et sa configuration par défaut. */

import { SectionType, SiteConfig, TemplateKey } from '../types';

export interface TemplatePage {
  slug: string;
  label: string;
  sections: SectionType[];
}

export interface TemplateDefinition {
  id: string;
  /** Clé stockée dans SiteConfig.template. */
  key: TemplateKey;
  name: string;
  description: string;
  category: 'education' | 'business' | 'portfolio' | 'universal';
  pages: TemplatePage[];
  defaultConfig: Partial<SiteConfig>;
}

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'ressources',
    key: 'standard',
    name: 'Standard',
    description:
      'Portail de ressources sur une page : titre, accroche et liste de documents, images ou vidéos.',
    category: 'education',
    pages: [{ slug: 'index', label: 'Accueil', sections: ['hero', 'resources'] }],
    defaultConfig: {
      theme: 'neon',
      primaryColor: '#06b6d4',
      fontFamily: 'Outfit',
      bgColor: '#020617',
      textColor: '#ffffff',
    },
  },
  {
    id: 'ressources-protege',
    key: 'locked',
    name: 'Protégé',
    description:
      'Portail à accès réservé : écran de mot de passe et contenu chiffré (AES-GCM + PBKDF2) à la génération.',
    category: 'education',
    pages: [{ slug: 'index', label: 'Accueil', sections: ['hero', 'protected-slot'] }],
    defaultConfig: {
      theme: 'neon',
      primaryColor: '#06b6d4',
      fontFamily: 'Outfit',
      bgColor: '#020617',
      textColor: '#ffffff',
    },
  },
  {
    id: 'universal-three',
    key: 'multipage',
    name: 'Universel 3 pages',
    description:
      'Site complet : accueil (services, ressources, témoignages, chiffres), contact et inscription.',
    category: 'universal',
    pages: [
      {
        slug: 'index',
        label: 'Accueil',
        sections: ['hero', 'about', 'services', 'resources', 'why', 'testimonials', 'stats', 'cta'],
      },
      { slug: 'contact', label: 'Contact', sections: ['contact-info'] },
      { slug: 'inscription', label: 'Inscription', sections: ['signup-form'] },
    ],
    defaultConfig: {
      theme: 'cosmic',
      primaryColor: '#a855f7',
      fontFamily: 'Outfit',
      bgColor: '#020617',
      textColor: '#ffffff',
    },
  },
];

export function getTemplate(key: TemplateKey | string | undefined): TemplateDefinition {
  return TEMPLATES.find(t => t.key === key) ?? TEMPLATES[0];
}
