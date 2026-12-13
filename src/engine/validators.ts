/* Validation de la configuration et checklist des champs manquants — cf. cahier des charges §2 et §9. */

import { SiteConfig, UserData } from '../types';

export function validateSiteConfig(config: SiteConfig): boolean {
  if (!config.projectName || !config.title || !config.description) return false;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(config.projectName)) return false;
  return true;
}

export function validateUserData(user: UserData): boolean {
  if (!user.firstName || !user.email || !user.country) return false;
  return isValidEmail(user.email);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
}

export function isValidColor(color: string | undefined): boolean {
  if (!color) return false;
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

export interface MissingField {
  id: string;
  label: string;
  /** Bloque la publication quand true. */
  critical: boolean;
}

/** Liste des champs manquants avant publication — cf. « liste des champs manquants ». */
export function missingFields(config: SiteConfig, user?: UserData | null): MissingField[] {
  const fields: MissingField[] = [];

  if (!config.projectName) {
    fields.push({ id: 'projectName', label: "Nom d'identifiant du projet", critical: true });
  }
  if (!config.title.trim()) {
    fields.push({ id: 'title', label: 'Nom du site', critical: true });
  }
  if (!config.description.trim()) {
    fields.push({ id: 'description', label: 'Description du site', critical: true });
  }
  if (!user?.email) {
    fields.push({ id: 'contactEmail', label: 'E-mail de contact (compte du créateur)', critical: true });
  }
  if (config.template === 'locked' && (!config.protectionPassword || config.protectionPassword.length < 4)) {
    fields.push({
      id: 'protectionPassword',
      label: 'Mot de passe de protection (4 caractères minimum)',
      critical: true,
    });
  }
  if (!config.resources.some(r => r.title.trim() && r.description.trim())) {
    fields.push({ id: 'resources', label: 'Au moins une ressource (titre + description)', critical: false });
  }
  if (!config.tagline.trim()) {
    fields.push({ id: 'tagline', label: 'Slogan / accroche', critical: false });
  }
  if (!config.logoDataUrl) {
    fields.push({ id: 'logo', label: 'Logo', critical: false });
  }
  if (!config.phone && !config.whatsapp && !config.address) {
    fields.push({ id: 'contactInfo', label: 'Au moins un moyen de contact (téléphone, WhatsApp ou adresse)', critical: false });
  }
  if (!config.seoDescription || config.seoDescription.length < 50) {
    fields.push({ id: 'seoDescription', label: 'Description de référencement (50 caractères minimum)', critical: false });
  }

  return fields;
}
