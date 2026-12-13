/* Thèmes, polices et vérification du contraste — cf. cahier des charges §5. */

import { FontId, SiteConfig, ThemeId } from '../types';

export const THEMES: Record<ThemeId, { label: string; color: string }> = {
  neon: { label: 'Néon', color: '#06b6d4' },
  white: { label: 'Blanche', color: '#ffffff' },
  cendre: { label: 'Cendre', color: '#b2beb5' },
  grey: { label: 'Gris', color: '#6b7280' },
  indigo: { label: 'Indigo', color: '#6366f1' },
  menthe: { label: 'Menthe', color: '#10b981' },
  golden: { label: 'Or', color: '#fbbf24' },
  cosmic: { label: 'Cosmos', color: '#a855f7' },
  red: { label: 'Rouge', color: '#ef4444' },
};

export const FONTS: Record<FontId, { label: string; googleQuery: string; stack: string }> = {
  Outfit: { label: 'Outfit', googleQuery: 'Outfit:wght@300;400;600;800;900', stack: "'Outfit', sans-serif" },
  'Space Grotesk': { label: 'Space Grotesk', googleQuery: 'Space+Grotesk:wght@400;700', stack: "'Space Grotesk', sans-serif" },
  Inter: { label: 'Inter', googleQuery: 'Inter:wght@400;600;800', stack: "'Inter', sans-serif" },
  'Fira Code': { label: 'Fira Code', googleQuery: 'Fira+Code:wght@400;700', stack: "'Fira Code', monospace" },
  'Playfair Display': { label: 'Playfair Display', googleQuery: 'Playfair+Display:wght@400;700;900', stack: "'Playfair Display', serif" },
};

export function themeAccent(theme: ThemeId, primaryColor?: string): string {
  if (primaryColor && isValidColor(primaryColor)) return primaryColor;
  return THEMES[theme]?.color ?? THEMES.neon.color;
}

export function fontsLink(font: FontId): string {
  const def = FONTS[font] ?? FONTS.Outfit;
  return `<link href="https://fonts.googleapis.com/css2?family=${def.googleQuery}&display=swap" rel="stylesheet">`;
}

/** Bloc de variables CSS injecté en tête de assets/style.css. */
export function generateThemeCSS(config: SiteConfig): string {
  const accent = themeAccent(config.theme, config.primaryColor);
  const bg = config.bgColor || '#020617';
  const text = config.textColor || '#ffffff';
  const font = FONTS[config.fontFamily]?.stack ?? FONTS.Outfit.stack;
  return `/* Variables générées par Star Code Studio (${config.theme}) */\n:root { --accent: ${accent}; --bg: ${bg}; --text: ${text}; --font: ${font}; }\nbody { font-family: var(--font); }\n`;
}

/* ---------- Contraste (WCAG) ---------- */

export function isValidColor(color: string | undefined): boolean {
  if (!color) return false;
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function channelLuminance(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Texte lisible sur le fond choisi : sinon, retient blanc ou noir selon la luminance. */
export function readableTextColor(bg: string): string {
  return relativeLuminance(bg) > 0.35 ? '#111111' : '#ffffff';
}
