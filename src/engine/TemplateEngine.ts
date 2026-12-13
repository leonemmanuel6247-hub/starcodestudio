/* Façade du moteur de templates — point d'entrée historique conservé.
   Le rendu réel est dans render.ts ; generatePages et generateZIP délèguent. */

import JSZip from 'jszip';
import { SiteConfig, UserData } from '../types';
import { validateSiteConfig, validateUserData } from './validators';
import { renderSite } from './render';
import { buildZip } from './export';

export interface TemplateEngineOptions {
  apiBase?: string;
  inlineLocalMedia?: boolean;
}

export class TemplateEngine {
  private siteConfig: SiteConfig;
  private user?: UserData;
  private options: TemplateEngineOptions;

  constructor(siteConfig: SiteConfig, user?: UserData, options: TemplateEngineOptions = {}) {
    if (!validateSiteConfig(siteConfig)) {
      throw new Error('Configuration du site invalide');
    }
    if (user && !validateUserData(user)) {
      throw new Error('Données utilisateur invalides');
    }
    this.siteConfig = siteConfig;
    this.user = user;
    this.options = options;
  }

  /** Pages HTML générées, indexées par nom de fichier (index.html, contact.html...). */
  public async generatePages(): Promise<Record<string, string>> {
    const result = await renderSite(this.siteConfig, {
      apiBase: this.options.apiBase,
      inlineLocalMedia: this.options.inlineLocalMedia,
      developer: this.user?.firstName,
      email: this.user?.email,
    });
    return result.pages;
  }

  /** Archive ZIP complète (pages + assets + images). */
  public async generateZIP(): Promise<Blob> {
    return buildZip(this.siteConfig, {
      apiBase: this.options.apiBase,
      inlineLocalMedia: this.options.inlineLocalMedia,
      developer: this.user?.firstName,
      email: this.user?.email,
    });
  }
}

export { renderSite } from './render';
export type { RenderOptions, RenderResult } from './render';
export { buildZip } from './export';
