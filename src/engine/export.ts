/* Export ZIP — cf. cahier des charges §7 (ZIP complet avec assets/).
   Utilise exactement la même fonction de rendu que l'aperçu et la publication. */

import JSZip from 'jszip';
import { SiteConfig } from '../types';
import { renderSite, RenderOptions, RenderResult } from './render';

export async function buildZip(config: SiteConfig, opts: RenderOptions = {}): Promise<Blob> {
  const result: RenderResult = await renderSite(config, opts);

  const zip = new JSZip();
  for (const [name, content] of Object.entries(result.pages)) {
    zip.file(name, content);
  }
  for (const [name, content] of Object.entries(result.assets)) {
    zip.file(name, content);
  }
  for (const [name, base64] of Object.entries(result.images)) {
    zip.file(name, base64, { base64: true });
  }
  zip.file(
    'LISEZMOI.txt',
    [
      `Site « ${config.title} » généré par Star Code Studio.`,
      '',
      'Pour le mettre en ligne : téléversez tout le contenu de ce dossier sur un',
      'hébergement statique (GitHub Pages, Netlify, Vercel...). La page d\'accueil',
      'est index.html.',
      '',
      'Les formulaires envoient les messages vers l\'API Star Code Studio :',
      `${(opts.apiBase ?? config.apiEndpoint ?? 'https://votre-studio.example.com').replace(/\/+$/, '')}/api/forms/${config.projectName.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
      'Assurez-vous que cette adresse correspond à votre instance du studio.',
    ].join('\n'),
  );
  return zip.generateAsync({ type: 'blob' });
}
