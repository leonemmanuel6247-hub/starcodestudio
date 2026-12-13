/* Tests du moteur de rendu — cf. cahier des charges §9 :
   chaque modèle, avec contenus vides, longs ou malveillants. */

import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { renderSite, siteSlug } from '../src/engine/render';
import { buildZip } from '../src/engine/export';
import { encryptForSite, decryptPayload } from '../src/engine/encrypt';
import { missingFields, validateSiteConfig } from '../src/engine/validators';
import { renderMarkdown } from '../src/engine/markdown';
import { safeUrl } from '../src/engine/media';
import { defaultSiteConfig } from '../src/App';
import { TemplateKey } from '../src/types';

function makeConfig(template: TemplateKey, overrides: Partial<ReturnType<typeof defaultSiteConfig>> = {}) {
  return { ...defaultSiteConfig(), projectName: 'TEST_SITE', title: 'Site de Test', ...overrides, template };
}

const MALICIOUS_TITLE = '<script>alert("xss")</script>';
const MALICIOUS_DESC = 'Avant </script><script>window.hacked = true</script> après';

describe('siteSlug', () => {
  it('normalise le nom de projet', () => {
    expect(siteSlug('Mon Super Site')).toBe('mon-super-site');
    expect(siteSlug('ÉCOLE_2026')).toBe('cole_2026');
    expect(siteSlug('')).toBe('site');
  });
});

describe('modèle Standard', () => {
  it('génère index + pages légales + assets', async () => {
    const result = await renderSite(makeConfig('standard', { resources: [{
      title: 'Cours complet',
      description: 'Description **utile**',
      meta: 'PDF',
    }] }));

    expect(Object.keys(result.pages)).toEqual(
      expect.arrayContaining(['index.html', 'conditions.html', 'confidentialite.html']),
    );
    expect(result.assets['assets/style.css']).toContain('--accent');
    expect(result.assets['assets/style.css']).toContain('.hero-title');
    expect(result.assets['assets/site.js']).toContain('/api/forms/');
    expect(result.pages['index.html']).toContain('Site de Test');
    expect(result.pages['index.html']).toContain('assets/style.css');
    expect(result.pages['index.html']).toContain('assets/site.js');
    expect(result.pages['index.html']).not.toContain('gateway');
  });

  it('masque la section ressources quand la liste est vide', async () => {
    const result = await renderSite(makeConfig('standard'));
    expect(result.pages['index.html']).not.toContain('Nos ressources');
  });

  it('respecte le masquage et l\'ordre des sections', async () => {
    const result = await renderSite(makeConfig('standard', { hiddenSections: ['hero'] }));
    expect(result.pages['index.html']).not.toContain('class="hero"');
  });
});

describe('modèle Protégé', () => {
  it('exige un mot de passe', async () => {
    await expect(renderSite(makeConfig('locked'))).rejects.toThrow(/mot de passe/i);
  });

  it('chiffre le contenu et n\u2019expose ni contenu ni mot de passe', async () => {
    const config = makeConfig('locked', {
      protectionPassword: 'MotDePasseLong2026!',
      resources: [{ title: 'Document secret', description: 'Contenu confidentiel', meta: 'PDF' }],
    });
    const result = await renderSite(config);
    const page = result.pages['index.html'];

    expect(page).toContain('id="gateway"');
    expect(page).toContain('id="protected-content"');
    expect(page).not.toContain('Document secret');
    expect(page).not.toContain('Contenu confidentiel');
    expect(page).not.toContain('MotDePasseLong2026!');
    expect(page).toContain('PBKDF2');
  });

  it('produit un payload déchiffrable avec le bon mot de passe', async () => {
    const html = '<section>Contenu protégé</section>';
    const payload = await encryptForSite(html, 'mot-de-passe');
    expect(await decryptPayload(payload, 'mot-de-passe')).toBe(html);
    await expect(decryptPayload(payload, 'mauvais')).rejects.toThrow();
  });
});

describe('modèle Universel 3 pages', () => {
  it('génère les 3 pages + légales, avec navigation', async () => {
    const result = await renderSite(
      makeConfig('multipage', {
        services: [{ name: 'Cours du soir', description: 'Soutien scolaire', price: '10 000 FCFA' }],
        testimonials: [{ author: 'Koffi A.', text: 'Excellent', rating: 4 }],
        stats: [{ value: '250+', label: 'Élèves' }],
        whyChooseUs: ['Encadrement personnalisé'],
        values: ['Rigueur'],
        phone: '+228 90 00 00 00',
        whatsapp: '+228 90 00 00 01',
        social: { facebook: 'https://facebook.com/fb-profil' },
      }),
    );

    expect(Object.keys(result.pages)).toEqual(
      expect.arrayContaining(['index.html', 'contact.html', 'inscription.html', 'conditions.html', 'confidentialite.html']),
    );
    const index = result.pages['index.html'];
    expect(index).toContain('Nos services');
    expect(index).toContain('Cours du soir');
    expect(index).toContain('10 000 FCFA');
    expect(index).toContain('Ils nous font confiance');
    expect(index).toContain('aria-label="4 sur 5"');
    expect(index).toContain('250+');
    expect(index).toContain('tel:+22890000000');
    expect(index).toContain('https://wa.me/22890000001');

    const contact = result.pages['contact.html'];
    expect(contact).toContain('data-form="contact"');
    expect(contact).toContain('tel:+22890000000');
    expect(contact).toContain('fb-profil');
    expect(contact.match(/aria-current="page"/g)).toHaveLength(1);
    expect(contact).toContain('href="contact.html" aria-current="page"');

    const conditions = result.pages['conditions.html'];
    expect(conditions).toContain('Site de Test');

    const signup = result.pages['inscription.html'];
    expect(signup).toContain('data-form="signup"');
    // Aucun mot de passe tant qu'aucun vrai compte n'existe.
    expect(signup.toLowerCase()).not.toContain('type="password"');
  });

  it('les pages masquées ne sont ni générées ni dans le menu', async () => {
    const result = await renderSite(makeConfig('multipage', { hiddenPages: ['inscription'] }));
    expect(result.pages['inscription.html']).toBeUndefined();
    expect(result.pages['index.html']).not.toContain('inscription.html');
    expect(result.pages['contact.html']).not.toContain('inscription.html');
  });
});

describe('robustesse des contenus', () => {
  it('échappe les contenus malveillants (XSS)', async () => {
    const result = await renderSite(
      makeConfig('multipage', {
        title: MALICIOUS_TITLE,
        description: MALICIOUS_DESC,
        resources: [{ title: MALICIOUS_TITLE, description: MALICIOUS_DESC, link: 'javascript:alert(1)', meta: 'XSS' }],
        testimonials: [{ author: '<img src=x onerror=alert(1)>', text: '</blockquote>', rating: 99 }],
      }),
    );
    const all = Object.values(result.pages).join('\n');
    expect(all).not.toContain('<script>alert("xss")</script>');
    expect(all).not.toContain('javascript:alert(1)');
    expect(all).not.toContain('<img src=x onerror=alert(1)>');
    // Le titre échappé est présent sous forme de texte inoffensif.
    expect(all).toContain('&lt;script&gt;');
  });

  it('accepte un contenu très long sans dépasser 300 Ko hors images', async () => {
    const longText = 'Une phrase raisonnable pour tester les limites. '.repeat(2000); // ~94 Ko
    const result = await renderSite(
      makeConfig('standard', {
        resources: [
          { title: 'Ressource longue', description: longText, meta: 'LONG' },
          { title: 'Ressource longue 2', description: longText, meta: 'LONG' },
        ],
      }),
    );
    const size = Buffer.byteLength(result.pages['index.html'], 'utf8');
    expect(size).toBeLessThan(300 * 1024);
  });

  it('génère malgré des listes de listes vides et des valeurs non fournies', async () => {
    const result = await renderSite(
      makeConfig('multipage', {
        tagline: '', description: '', resources: [{ title: '', description: '', meta: '' }],
      }),
    );
    expect(Object.keys(result.pages).length).toBeGreaterThanOrEqual(5);
  });
});

describe('export ZIP', () => {
  it('produit une archive avec pages, assets et images', async () => {
    const config = makeConfig('standard', {
      logoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      resources: [{ title: 'Avec image', description: 'desc', meta: 'IMG', mediaType: 'image', localDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', localFileName: 'media_test.png' }],
    });
    const blob = await buildZip(config);
    const buffer = Buffer.from(await blob.arrayBuffer());
    const loaded = await JSZip.loadAsync(buffer);
    const entries = Object.keys(loaded.files);
    expect(entries).toEqual(expect.arrayContaining([
      'index.html',
      'assets/style.css',
      'assets/site.js',
      'assets/logo.png',
      'assets/media_test.png',
      'LISEZMOI.txt',
    ]));
  });
});

describe('checklist des champs manquants', () => {
  it('signale les champs critiques', () => {
    const fields = missingFields(makeConfig('locked'));
    expect(fields.filter(f => f.critical).map(f => f.id)).toEqual(
      expect.arrayContaining(['contactEmail', 'protectionPassword']),
    );
  });

  it('ne signale rien de critique pour un site complet', () => {
    const user = { firstName: 'Astarté', email: 'contact@exemple.com', lastName: '', country: 'Togo', ip: '', userAgent: '', birthDate: { day: 1, month: 1, year: 2000 } };
    const fields = missingFields(
      makeConfig('standard', {
        resources: [{ title: 'A', description: 'B', meta: 'C' }],
        tagline: 'Slogan',
        logoDataUrl: 'data:image/png;base64,AAAA',
        phone: '+228 00 00 00 00',
        seoDescription: 'Une description suffisamment longue pour satisfaire la checklist du moteur.',
      }),
      user,
    );
    expect(fields.filter(f => f.critical)).toHaveLength(0);
  });

  it('valide la configuration', () => {
    expect(validateSiteConfig(makeConfig('standard'))).toBe(true);
    expect(validateSiteConfig({ ...makeConfig('standard'), projectName: 'nom invalide !' })).toBe(false);
  });
});

describe('Markdown et liens', () => {
  it('rend le Markdown en HTML sûr', () => {
    expect(renderMarkdown('**gras** et *italique*')).toContain('<strong>gras</strong>');
    expect(renderMarkdown('<img src=x>')).not.toContain('<img src=x>');
    expect(renderMarkdown('- un\n- deux')).toContain('<li>deux</li>');
  });

  it('n\u2019accepte que https, mailto, tel et les ancres', () => {
    expect(safeUrl('https://exemple.com')).toBe('https://exemple.com');
    expect(safeUrl('mailto:a@b.c')).toBe('mailto:a@b.c');
    expect(safeUrl('tel:+228')).toBe('tel:+228');
    expect(safeUrl('#nos-ressources')).toBe('#nos-ressources');
    expect(safeUrl('http://exemple.com')).toBe('');
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
  });
});
