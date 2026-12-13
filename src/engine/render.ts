/* Moteur de rendu — cf. cahier des charges §4.
   UNE seule fonction (renderSite) produit l'aperçu, le ZIP et la publication.
   Les gabarits Handlebars échappent le texte automatiquement ({{ }}) ;
   {{{ }}} n'est utilisé que pour le HTML produit par notre Markdown nettoyé,
   le HTML de média construit par le moteur, et le script de portail protégé. */

import Handlebars from 'handlebars';
import { SiteConfig, SectionType } from '../types';
import { getTemplate, TemplateDefinition, TemplatePage } from '../templates/manifest';
import {
  layoutSource,
  partialSources,
  sectionSources,
  siteScriptSource,
  siteStyleSource,
} from '../templates';
import { fontsLink, generateThemeCSS, themeAccent } from './theme';
import { renderMarkdown } from './markdown';
import {
  buildResourceMedia,
  dataUrlExtension,
  dataUrlToBase64,
  resourceAssetPath,
  safeUrl,
} from './media';
import { encryptForSite, gatewayScript } from './encrypt';

export interface RenderOptions {
  /** Base de l'API pour les formulaires (ex. https://studio.exemple.com). Défaut : même origine. */
  apiBase?: string;
  /** Embarque les images locales en data: (aperçu et publication). Défaut : fichiers dans assets/. */
  inlineLocalMedia?: boolean;
  /** Prénom du créateur affiché dans l'en-tête. */
  developer?: string;
  /** E-mail de contact du propriétaire. */
  email?: string;
}

export interface RenderResult {
  pages: Record<string, string>;
  assets: Record<string, string>;
  /** Images du site (clé = chemin dans le ZIP, valeur = base64 sans préfixe data:). */
  images: Record<string, string>;
}

/* ---------- Compilation (mise en cache) ---------- */

type Delegate = HandlebarsTemplateDelegate;

const templateCache = new Map<string, Delegate>();

function compiled(name: string, source: string): Delegate {
  let delegate = templateCache.get(name);
  if (!delegate) {
    delegate = Handlebars.compile(source);
    templateCache.set(name, delegate);
  }
  return delegate;
}

Handlebars.registerHelper('stars', (rating: unknown) => {
  const n = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  return new Handlebars.SafeString('★'.repeat(n));
});

for (const [name, source] of Object.entries(partialSources)) {
  Handlebars.registerPartial(name, source);
}
for (const [name, source] of Object.entries(sectionSources)) {
  Handlebars.registerPartial(name, source);
}

/* ---------- Utilitaires ---------- */

/** Identifiant de site et nom de dépôt GitHub. */
export function siteSlug(projectName: string): string {
  return (projectName || 'site').toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/^-+|-+$/g, '') || 'site';
}

function jsString(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

const SIZE_CLASS: Record<string, string> = {
  '1.2rem': 'small',
  '1.7rem': 'normal',
  '2.2rem': 'large',
  '2.8rem': 'xlarge',
};

/** Écran de mot de passe du modèle Protégé (texte fixe, aucune donnée utilisateur). */
const GATEWAY_HTML = `
<div id="gateway" class="gateway-overlay" role="dialog" aria-modal="true" aria-label="Accès protégé">
  <div class="gate-box">
    <h2>Accès protégé</h2>
    <p>Ce contenu est réservé. Entrez le mot de passe qui vous a été communiqué.</p>
    <form id="gate-form">
      <input type="password" id="gate-password" placeholder="Mot de passe…" autocomplete="off" required>
      <button class="cta cta-primary" type="submit">Vérifier l'accès</button>
      <p class="gate-error" id="gate-error" role="alert"></p>
    </form>
  </div>
</div>`.trim();

function orderedSections(page: TemplatePage, config: SiteConfig): SectionType[] {
  const order = config.sectionOrder?.[page.slug] as SectionType[] | undefined;
  const base = order?.length
    ? [...order.filter(s => page.sections.includes(s)), ...page.sections.filter(s => !order.includes(s))]
    : page.sections;
  const hidden = config.hiddenSections ?? [];
  return base.filter(s => !hidden.includes(s));
}

function resourceItems(config: SiteConfig, opts: RenderOptions) {
  return (config.resources || [])
    .filter(r => r.title.trim() || r.description.trim())
    .map(r => ({
      title: r.title,
      size: SIZE_CLASS[r.fontSize || '1.7rem'] || 'normal',
      mediaPosition: r.mediaPosition || 'top',
      mediaHtml: buildResourceMedia(r, opts),
      descriptionHtml: renderMarkdown(r.description),
      link: safeUrl(r.link),
    }));
}

function heroButtons(config: SiteConfig, tpl: TemplateDefinition, visiblePages: string[]) {
  if (tpl.key === 'multipage') {
    const buttons: { label: string; url: string; style: string }[] = [];
    if (visiblePages.includes('inscription')) {
      buttons.push({ label: 'Rejoindre', url: 'inscription.html', style: 'cta-primary' });
    }
    if (visiblePages.includes('contact')) {
      buttons.push({ label: 'Nous contacter', url: 'contact.html', style: 'cta-ghost' });
    }
    return buttons;
  }
  const hidden = config.hiddenSections ?? [];
  if (!hidden.includes('resources')) {
    return [{ label: 'Voir les ressources', url: '#nos-ressources', style: 'cta-primary' }];
  }
  return [];
}

function sectionData(type: SectionType, config: SiteConfig, opts: RenderOptions, tpl: TemplateDefinition, visiblePages: string[]): Record<string, unknown> {
  switch (type) {
    case 'hero':
      return {
        title: config.title,
        tagline: config.tagline,
        description: config.description,
        buttons: heroButtons(config, tpl, visiblePages),
      };
    case 'about':
      return {
        mission: config.mission ?? '',
        vision: config.vision ?? '',
        values: (config.values || []).filter(v => v.trim()),
        hasContent: Boolean((config.mission ?? '').trim() || (config.vision ?? '').trim() || (config.values || []).some(v => v.trim())),
      };
    case 'services':
      return { items: (config.services || []).filter(s => s.name.trim()) };
    case 'resources':
      return { items: resourceItems(config, opts) };
    case 'why':
      return { items: (config.whyChooseUs || []).filter(w => w.trim()) };
    case 'testimonials':
      return {
        items: (config.testimonials || [])
          .filter(t => t.author.trim() || t.text.trim())
          .map(t => ({ author: t.author, text: t.text, rating: Math.min(5, Math.max(1, Math.round(Number(t.rating) || 5))) })),
      };
    case 'stats':
      return { items: (config.stats || []).filter(s => s.value.trim() || s.label.trim()) };
    case 'cta':
      return {
        heading: 'Vous avez un projet ? Parlons-en !',
        text: 'Une question, une demande ou un projet ? Écrivez-nous, nous répondons rapidement.',
        button: { label: 'Nous contacter', url: visiblePages.includes('contact') ? 'contact.html' : `mailto:${opts.email || ''}` },
      };
    default:
      return {};
  }
}

/* ---------- Rendu ---------- */

function buildBaseContext(
  config: SiteConfig,
  tpl: TemplateDefinition,
  opts: RenderOptions,
  visiblePages: TemplatePage[],
) {
  const siteId = siteSlug(config.projectName);
  const phone = (config.phone || '').trim();
  const whatsapp = (config.whatsapp || '').trim();
  const social = config.social || {};
  const backgroundStyle = config.backgroundStyle || 'constellation';

  let logoSrc = '';
  let faviconSrc = '';
  const images: Record<string, string> = {};

  if (config.logoDataUrl) {
    if (opts.inlineLocalMedia) {
      logoSrc = config.logoDataUrl;
    } else {
      const name = `assets/logo.${dataUrlExtension(config.logoDataUrl)}`;
      images[name] = dataUrlToBase64(config.logoDataUrl);
      logoSrc = name;
    }
  }
  if (config.faviconDataUrl) {
    if (opts.inlineLocalMedia) {
      faviconSrc = config.faviconDataUrl;
    } else {
      const name = `assets/favicon.${dataUrlExtension(config.faviconDataUrl)}`;
      images[name] = dataUrlToBase64(config.faviconDataUrl);
      faviconSrc = name;
    }
  }

  // Images locales des ressources : fichiers séparés dans le ZIP / la publication.
  if (!opts.inlineLocalMedia) {
    for (const item of config.resources || []) {
      if (item.mediaType === 'image' && item.localDataUrl) {
        images[resourceAssetPath(item)] = dataUrlToBase64(item.localDataUrl);
      }
    }
  }

  const site = {
    title: config.title,
    projectName: config.projectName,
    tagline: config.tagline,
    description: config.description,
    logo: logoSrc,
    favicon: faviconSrc,
    ogImage: safeUrl(config.ogImage),
    email: (opts.email || '').trim(),
    phone,
    phoneHref: phone.replace(/[^+\d]/g, ''),
    whatsapp,
    whatsappHref: whatsapp.replace(/\D/g, ''),
    address: config.address || '',
    schedule: config.schedule || '',
    social,
    hasSocials: Boolean(social.facebook || social.instagram || social.tiktok || social.linkedin || whatsapp),
    developer: opts.developer || '',
    year: new Date().getFullYear(),
    backgroundStyle,
    backgroundHtml:
      `<div class="galaxy"><div class="stars"></div></div>` +
      (config.watermark ? `<div class="watermark">${config.watermark.replace(/</g, '&lt;')}</div>` : ''),
    fontsLink: fontsLink(config.fontFamily),
    apiBaseJson: jsString((opts.apiBase ?? config.apiEndpoint ?? '').trim()),
    siteIdJson: jsString(siteId),
    nav: visiblePages.map(p => ({ slug: p.slug, label: p.label, active: false })),
  };

  const theme = {
    id: config.theme,
    accent: themeAccent(config.theme, config.primaryColor),
    bg: config.bgColor,
    text: config.textColor,
    font: config.fontFamily,
  };

  return { site, theme, images, siteId };
}

function renderPage(page: { slug: string; label: string }, sections: { type: SectionType }[], base: ReturnType<typeof buildBaseContext>, config: SiteConfig, embeddedScript: string, gatewayHtml = ''): string {
  const documentTitle = page.slug === 'index'
    ? (config.seoTitle || config.title)
    : (config.seoTitle || `${page.label} | ${config.title}`);
  const metaDescription = config.seoDescription || config.description;

  return compiled('layout', layoutSource)({
    site: base.site,
    theme: base.theme,
    page: {
      slug: page.slug,
      label: page.label,
      documentTitle,
      metaDescription,
      sections,
      embeddedScript,
      gatewayHtml,
    },
  });
}

function renderSection(type: SectionType, data: Record<string, unknown>, base: ReturnType<typeof buildBaseContext>): string {
  return compiled(`section:${type}`, sectionSources[type])(
    { ...data, site: base.site, theme: base.theme },
  );
}

/**
 * Génère toutes les pages du site. L'aperçu, le ZIP et la publication utilisent
 * exactement cette fonction — cf. cahier des charges §4.5.
 */
export async function renderSite(config: SiteConfig, opts: RenderOptions = {}): Promise<RenderResult> {
  const tpl = getTemplate(config.template);

  if (tpl.key === 'locked' && (!config.protectionPassword || config.protectionPassword.length < 4)) {
    throw new Error('Le modèle Protégé exige un mot de passe (4 caractères minimum) pour chiffrer le contenu.');
  }

  const hiddenPages = (config.hiddenPages ?? []).filter(slug => slug !== 'index');
  const visiblePages = tpl.pages.filter(p => !hiddenPages.includes(p.slug));
  const base = buildBaseContext(config, tpl, opts, visiblePages);

  const assets: Record<string, string> = {
    'assets/style.css': generateThemeCSS(config) + siteStyleSource,
    'assets/site.js': siteScriptSource,
  };
  const pages: Record<string, string> = {};

  const setNav = (currentSlug: string) => {
    base.site.nav = visiblePages.map(p => ({ slug: p.slug, label: p.label, active: p.slug === currentSlug }));
  };

  for (const page of visiblePages) {
    setNav(page.slug);
    const types = orderedSections(page, config).filter(t => sectionSources[t]);
    // Chaque section reçoit ses données + le contexte du site (coordonnées, navigation…).
    const sections = types.map(type => ({
      type,
      site: base.site,
      theme: base.theme,
      ...sectionData(type, config, opts, tpl, visiblePages.map(p => p.slug)),
    }));

    let embeddedScript = '';
    let gatewayHtml = '';
    if (tpl.key === 'locked' && page.slug === 'index') {
      const protectedHtml = renderSection('resources', { items: resourceItems(config, opts) }, base);
      const payload = await encryptForSite(protectedHtml, config.protectionPassword!);
      embeddedScript = gatewayScript(payload, base.siteId);
      gatewayHtml = GATEWAY_HTML;
    }

    pages[`${page.slug}.html`] = renderPage(page, sections, base, config, embeddedScript, gatewayHtml);
  }

  // Pages légales (toujours générées, référencées dans le pied de page).
  const legalPages: TemplatePage[] = [
    { slug: 'conditions', label: 'Conditions générales', sections: ['legal-conditions'] },
    { slug: 'confidentialite', label: 'Confidentialité', sections: ['legal-privacy'] },
  ];
  for (const page of legalPages) {
    setNav('');
    const sections = page.sections.map(type => ({
      type,
      site: base.site,
      theme: base.theme,
      ...sectionData(type, config, opts, tpl, []),
    }));
    pages[`${page.slug}.html`] = renderPage(page, sections, base, config, '');
  }

  return { pages, assets, images: base.images };
}
