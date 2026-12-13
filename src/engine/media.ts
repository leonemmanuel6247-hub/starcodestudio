/* Résolution et sécurisation des médias et des liens — cf. cahier des charges §4.5.
   Seuls https:, mailto:, tel: et les ancres internes sont autorisés pour les liens ;
   les images locales (data:) et https: sont autorisées comme sources de médias. */

import { ResourceItem } from '../types';

export function escapeHtml(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

type MediaResolution =
  | { type: 'image'; url: string; isDirect: boolean }
  | { type: 'video'; url: string; isDirect: boolean }
  | { type: 'youtube'; url: string; videoId: string; isDirect: false }
  | { type: 'unsupported'; url: string; isDirect: false };

function isDirectImageUrl(url: string): boolean {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  return /\.(jpe?g|png|gif|webp|bmp|svg|avif|ico)(\/.*)?$/i.test(clean);
}

function isDirectVideoUrl(url: string): boolean {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  return /\.(mp4|webm|ogv|ogg|mov)(\/.*)?$/i.test(clean);
}

function isYoutubeUrl(url: string): boolean {
  return /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url);
}

function getYoutubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1).split('/')[0] || null;
    }
    if (u.pathname === '/watch') {
      return u.searchParams.get('v');
    }
    const m = u.pathname.match(/\/(embed|shorts)\/([\w-]{6,})/);
    return m ? m[2] : null;
  } catch {
    return null;
  }
}

export function resolveMediaUrl(raw: string | undefined): MediaResolution {
  const empty: MediaResolution = { type: 'unsupported', url: '', isDirect: false };
  if (!raw || typeof raw !== 'string') return empty;

  const trimmed = raw.trim();
  if (!trimmed || !/^https:\/\//i.test(trimmed)) return { type: 'unsupported', url: trimmed, isDirect: false };

  try {
    const url = new URL(trimmed);
    const search = url.searchParams;

    // 1) Liens YouTube -> intégration par iframe.
    if (isYoutubeUrl(trimmed)) {
      const videoId = getYoutubeId(trimmed);
      if (videoId) {
        return { type: 'youtube', url: `https://www.youtube.com/embed/${videoId}`, videoId, isDirect: false };
      }
    }

    // 2) Redirections de moteurs de recherche (Google Images : imgurl= / iu=, ou /url?url=).
    let target = search.get('imgurl') || search.get('iu');
    if (target) {
      target = target.startsWith('//') ? 'https:' + target : target;
      const t = decodeURIComponent(target);
      return { type: isDirectVideoUrl(t) ? 'video' : 'image', url: t, isDirect: isDirectImageUrl(t) || isDirectVideoUrl(t) };
    }
    const urlParam = search.get('url');
    if (urlParam && url.hostname.includes('google')) {
      const t = decodeURIComponent(urlParam);
      return { type: isDirectVideoUrl(t) ? 'video' : 'image', url: t, isDirect: isDirectImageUrl(t) || isDirectVideoUrl(t) };
    }
  } catch {
    // URL malformée : on tentera un rendu direct.
  }

  if (isDirectImageUrl(trimmed)) return { type: 'image', url: trimmed, isDirect: true };
  if (isDirectVideoUrl(trimmed)) return { type: 'video', url: trimmed, isDirect: true };
  return { type: 'image', url: trimmed, isDirect: false };
}

/** Lien sûr : https:, mailto:, tel: ou ancre interne. Renvoie '' si refusé. */
export function safeUrl(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#')) return trimmed; // ancre interne
  if (/^(https:|mailto:|tel:)/i.test(trimmed)) return escapeHtml(trimmed);
  return '';
}

/** data: URL d'image -> extension de fichier (pour l'export ZIP). */
export function dataUrlExtension(dataUrl: string): string {
  const m = dataUrl.match(/^data:image\/([a-z0-9+.-]+);/i);
  const type = (m?.[1] || 'png').toLowerCase();
  if (type === 'jpeg') return 'jpg';
  if (type === 'svg+xml') return 'svg';
  return type;
}

export function dataUrlToBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

/** Chemin du fichier image d'une ressource dans le ZIP (assets/…). */
export function resourceAssetPath(item: ResourceItem): string {
  const ext = item.localDataUrl ? dataUrlExtension(item.localDataUrl) : 'png';
  return `assets/${item.localFileName || `media.${ext}`}`;
}

/** HTML du média d'une ressource (image, vidéo, YouTube ou lien de repli). */
export function buildResourceMedia(item: ResourceItem, opts: { inlineLocalMedia?: boolean } = {}): string {
  if (!item.mediaType || item.mediaType === 'none') return '';
  if (!item.mediaUrl?.trim() && !item.localDataUrl) return '';

  const position = item.mediaPosition || 'top';
  const isFloating = position === 'left' || position === 'right';
  const floatClass = isFloating ? `media-float-${position}` : 'media-full';

  // Image locale uploadée : embarquée (aperçu/publish) ou fichier du ZIP.
  if (item.localDataUrl) {
    const src = opts.inlineLocalMedia ? item.localDataUrl : resourceAssetPath(item);
    return `<img src="${src}" alt="${escapeHtml(item.title)}" class="${floatClass}" ${src.startsWith('data:') ? '' : 'loading="lazy"'} />`;
  }

  const media = resolveMediaUrl(item.mediaUrl);

  if (media.type === 'youtube') {
    return `<div class="media-frame ${floatClass}"><iframe src="${media.url}" title="${escapeHtml(item.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>`;
  }
  if (item.mediaType === 'image' && media.isDirect) {
    return `<img src="${escapeHtml(media.url)}" alt="${escapeHtml(item.title)}" class="${floatClass}" loading="lazy" />`;
  }
  if (item.mediaType === 'video' && media.type === 'video' && media.isDirect) {
    return `<video src="${escapeHtml(media.url)}" class="${floatClass}" controls preload="metadata"></video>`;
  }

  // Repli : lien cliquable (seulement si l'URL est sûre).
  const link = safeUrl(item.mediaUrl);
  if (link) {
    return `<a href="${link}" target="_blank" rel="noopener" class="resource-link ${floatClass === 'media-full' ? '' : 'clear'}">Voir le média &rarr;</a>`;
  }
  return '';
}

export { getYoutubeId };
