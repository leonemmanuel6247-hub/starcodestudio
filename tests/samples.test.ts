/* Générateur d'exemples : produit trois sites de démonstration (Standard, Protégé,
   Universel 3 pages) dans download/exemples-sites-generes/.
   Sert de test de génération de bout en bout et de livrable de démonstration. */

import { describe, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { renderSite } from '../src/engine/render';
import { defaultSiteConfig } from '../src/App';

const OUT_DIR = '/home/z/my-project/download/exemples-sites-generes';

async function writeSite(name: string, config: Parameters<typeof renderSite>[0]) {
  const result = await renderSite(config, {
    developer: 'Astarté',
    email: 'contact@starcodestudio.example',
    apiBase: '',
  });
  const dir = path.join(OUT_DIR, name);
  fs.mkdirSync(dir, { recursive: true });
  const writeFile = (file: string, content: string) => {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  };
  for (const [file, content] of Object.entries(result.pages)) {
    writeFile(file, content);
  }
  for (const [file, content] of Object.entries(result.assets)) {
    writeFile(file, content);
  }
  console.log(`Site « ${name} » écrit dans ${dir} : ${Object.keys(result.pages).join(', ')}`);
}

describe('génération des sites de démonstration', () => {
  it('génère les 3 modèles dans download/', async () => {
    fs.mkdirSync(OUT_DIR, { recursive: true });

    await writeSite('standard', {
      ...defaultSiteConfig(),
      projectName: 'PORTAIL_MATHS',
      title: 'Portail de Mathématiques',
      tagline: 'Toutes les ressources de la classe',
      description:
        'Cours, exercices et annales pour préparer sereinement le baccalauréat. Les documents sont mis à jour chaque semaine.',
      template: 'standard',
      watermark: 'MATHS',
      resources: [
        {
          title: 'Cours complet — Chapitre 1',
          description:
            'Les **nombres complexes** : définitions, formes algébrique et exponentielle, exercices corrigés.\n\n- Formules essentielles\n- Méthodes types\n- 12 exercices progressifs',
          link: 'https://exemple.com/cours-ch1',
          meta: 'COURS PDF',
          mediaType: 'none',
          fontSize: '1.7rem',
          mediaPosition: 'top',
        },
        {
          title: 'Vidéo de révision',
          description: 'Une session de révision complète sur les suites numériques.',
          link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          meta: 'VIDÉO',
          mediaType: 'video',
          mediaUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          mediaPosition: 'top',
          fontSize: '1.2rem',
        },
        {
          title: 'Annales 2025',
          description: 'Les sujets des trois dernières sessions avec le corrigé détaillé.',
          link: 'https://exemple.com/annales',
          meta: 'ANNALES',
          mediaType: 'none',
          fontSize: '1.2rem',
        },
      ],
    });

    await writeSite('protege', {
      ...defaultSiteConfig(),
      projectName: 'CLUB_PRIVE',
      title: 'Club Privilège',
      tagline: 'Espace réservé aux membres',
      description: 'Accès réservé : entrez le mot de passe communiqué par le club.',
      template: 'locked',
      protectionPassword: 'demo1234',
      watermark: 'CLUB',
      resources: [
        {
          title: 'Document confidentiel',
          description: 'Ce texte est **chiffré** dans le code source de la page : il n’apparaît qu’après le mot de passe.',
          meta: 'MEMBRES',
          mediaType: 'none',
        },
        {
          title: 'Ressources du mois',
          description: 'La sélection mensuelle des documents réservés aux membres.',
          meta: 'ARCHIVES',
          mediaType: 'none',
        },
      ],
    });

    await writeSite('universel', {
      ...defaultSiteConfig(),
      projectName: 'CENTRE_HORIZON',
      title: 'Centre Éducatif Horizon',
      tagline: 'Apprendre, progresser, réussir',
      description:
        'Cours de soutien, préparation aux examens et accompagnement personnalisé pour les élèves du collège au lycée, à Lomé et en ligne.',
      template: 'multipage',
      theme: 'cosmic',
      primaryColor: '#a855f7',
      mission: 'Offrir à chaque élève un accompagnement rigoureux et bienveillant pour révéler son potentiel.',
      vision: 'Devenir le centre de référence de l’apprentissage au Togo grâce à des résultats mesurables.',
      values: ['Rigueur', 'Bienveillance', 'Résultats'],
      whyChooseUs: ['Enseignants certifiés', 'Groupes de 10 élèves maximum', 'Suivi hebdomadaire des parents', 'Cours en présentiel et en ligne'],
      services: [
        { name: 'Soutien scolaire', description: 'Mathématiques, physique, français — du collège au lycée.', price: '10 000 FCFA / mois' },
        { name: 'Préparation examen', description: 'Bac, Brevet, concours d’entrée : sessions intensives.', price: '25 000 FCFA' },
        { name: 'Coaching individuel', description: 'Méthode de travail et organisation personnalisées.', price: '15 000 FCFA / séance' },
      ],
      testimonials: [
        { author: 'Koffi A.', text: 'Ma fille est passée de 9 à 15 de moyenne en un trimestre. Merci à toute l’équipe !', rating: 5 },
        { author: 'Ama D.', text: 'Les professeurs sont pédagogues et le suivi des parents est vraiment sérieux.', rating: 4 },
      ],
      stats: [
        { value: '250+', label: 'Élèves accompagnés' },
        { value: '92 %', label: 'Réussite au Bac' },
        { value: '12', label: 'Enseignants' },
        { value: '5 ans', label: 'D’expérience' },
      ],
      phone: '+228 90 12 34 56',
      whatsapp: '+228 90 12 34 56',
      address: 'Bd du 13 Janvier, Lomé, Togo',
      schedule: 'Lun–Sam : 08h–19h',
      social: {
        facebook: 'https://facebook.com/horizon.togo',
        instagram: 'https://instagram.com/horizon.togo',
        tiktok: '',
        linkedin: '',
      },
      hiddenSections: [],
      hiddenPages: [],
      sectionOrder: {},
    });
  }, 60_000);
});
