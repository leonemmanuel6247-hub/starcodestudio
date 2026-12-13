/* Accueil — cf. cahier des charges §2 : présentation, exemples, galerie de modèles,
   écran « Mes projets », bouton « Créer mon site ». */

import React, { useState } from 'react';
import { SiteConfig, ProjectMeta } from '../types';
import { TEMPLATES, TemplateDefinition } from '../templates/manifest';
import {
  ArrowRight, Copy, Files, FolderOpen, PencilRuler, Rocket, ShieldCheck,
  Sparkles, Trash2, Zap, Layers, Check,
} from 'lucide-react';

const CATEGORY_LABELS: Record<TemplateDefinition['category'], string> = {
  education: 'Éducation',
  universal: 'Universel',
  business: 'Entreprise',
  portfolio: 'Portfolio',
};

interface Props {
  siteConfig: SiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  projects: ProjectMeta[];
  onNavigate: () => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onDuplicateProject: (id: string) => void;
  onRenameProject: (id: string) => void;
}

/** Vignette stylisée d'un modèle (aucune image manquante : tout est dessiné). */
function TemplateThumb({ tpl }: { tpl: TemplateDefinition }) {
  const accent = tpl.defaultConfig.primaryColor || '#06b6d4';
  const bg = tpl.defaultConfig.bgColor || '#020617';
  const light = (tpl.defaultConfig.textColor || '#ffffff') === '#1e293b';
  const card = light ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';
  return (
    <div
      className="rounded-2xl h-36 p-3 flex flex-col gap-2 overflow-hidden border border-white/10"
      style={{ background: `radial-gradient(circle at 50% 0%, ${accent}22, ${bg} 70%)` }}
      aria-hidden="true"
    >
      <div className="flex gap-1.5">
        {tpl.pages.map(p => (
          <span key={p.slug} className="h-1.5 flex-1 rounded-full" style={{ background: accent, opacity: 0.8 }}></span>
        ))}
      </div>
      <div className="mx-auto mt-2 h-3 w-3/5 rounded-full" style={{ background: accent }}></div>
      <div className="mx-auto h-2 w-2/5 rounded-full" style={{ background: card }}></div>
      <div className="mt-auto grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map(i => (
          <div key={i} className="h-8 rounded-md" style={{ background: card }}></div>
        ))}
      </div>
    </div>
  );
}

export const Landing: React.FC<Props> = ({
  siteConfig,
  setSiteConfig,
  projects,
  onNavigate,
  onOpenProject,
  onDeleteProject,
  onDuplicateProject,
  onRenameProject,
}) => {
  const canContinue = Boolean(siteConfig.projectName && siteConfig.title);
  const [category, setCategory] = useState<'all' | TemplateDefinition['category']>('all');
  const selectedTemplate = TEMPLATES.find(t => t.key === siteConfig.template) ?? TEMPLATES[0];
  const visibleTemplates = TEMPLATES.filter(t => category === 'all' || t.category === category);

  return (
    <div className="max-w-6xl mx-auto px-6 py-16 md:py-24 text-center space-y-16 md:space-y-20">
      {/* HERO */}
      <header className="space-y-10 animate-in fade-in zoom-in duration-1000">
        <div className="inline-flex items-center gap-3 px-5 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-cyan-400 text-[10px] font-bold uppercase tracking-[0.35em] shadow-[0_0_20px_rgba(6,182,212,0.12)]">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Créez votre site en moins de 10 minutes
        </div>

        <div className="relative inline-block">
          <h1 className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tight uppercase leading-none italic text-white drop-shadow-[0_0_40px_rgba(255,255,255,0.06)]">
            Star Code{' '}
            <span className="text-cyan-400 text-glow-cyan bg-gradient-to-r from-cyan-300 via-cyan-400 to-sky-400 bg-clip-text text-transparent">
              Studio
            </span>
          </h1>
          <div className="mt-6 text-cyan-500/80 text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.6em] italic opacity-90 flex items-center justify-center gap-6">
            <span className="h-px w-16 bg-cyan-500/30" aria-hidden="true"></span>
            Développé par Astarté
            <span className="h-px w-16 bg-cyan-500/30" aria-hidden="true"></span>
          </div>
        </div>

        <p className="text-slate-400 max-w-3xl mx-auto font-medium text-base md:text-lg tracking-wide leading-relaxed pt-2">
          Choisissez un modèle, remplissez vos informations, voyez le résultat en direct, publiez.
          Aucune compétence en code n'est nécessaire — vos données restent enregistrées, même si vous rechargez la page.
        </p>
      </header>

      {/* MES PROJETS */}
      {projects.length > 0 && (
        <section className="text-left space-y-6" aria-label="Mes projets">
          <h2 className="text-xl md:text-2xl font-black uppercase italic tracking-tight text-white flex items-center gap-3">
            <FolderOpen className="w-6 h-6 text-cyan-400" aria-hidden="true" /> Mes projets
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map(project => (
              <article key={project.id} className="glass-panel rounded-3xl p-5 space-y-3 hover:border-cyan-500/40 transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-black text-white truncate">{project.title || project.id}</h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-500/70 mt-1">
                      {TEMPLATES.find(t => t.key === project.template)?.name || project.template}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Modifié le {new Date(project.updatedAt).toLocaleString('fr-FR')}
                    </p>
                  </div>
                  {project.updatedAt && siteConfig.projectName === project.id && (
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold hover:bg-cyan-500/25 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" /> Ouvrir
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(project.id)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs font-bold hover:bg-white/10 cursor-pointer"
                    aria-label={`Dupliquer ${project.title}`}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Dupliquer
                  </button>
                  <button
                    type="button"
                    onClick={() => onRenameProject(project.id)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-xs font-bold hover:bg-white/10 cursor-pointer"
                    aria-label={`Renommer ${project.title}`}
                  >
                    <PencilRuler className="w-3.5 h-3.5" aria-hidden="true" /> Renommer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Supprimer définitivement « ${project.title || project.id} » ?`)) {
                        onDeleteProject(project.id);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs font-bold hover:bg-red-500/20 cursor-pointer"
                    aria-label={`Supprimer ${project.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Supprimer
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* CONFIGURATION */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 text-left max-w-5xl mx-auto">
        <div className="md:col-span-12 glass-panel rounded-[3rem] p-8 md:p-14 space-y-12 relative overflow-hidden group">
          <div
            className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"
            aria-hidden="true"
          ></div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            <div className="space-y-4">
              <label htmlFor="projectName" className="sc-label ml-2">
                Identifiant du projet
              </label>
              <input
                id="projectName"
                value={siteConfig.projectName}
                onChange={e =>
                  setSiteConfig({
                    ...siteConfig,
                    projectName: e.target.value.toUpperCase().replace(/\s/g, '_'),
                  })
                }
                placeholder="EX: MON_SITE_2026"
                autoComplete="off"
                className="sc-input italic py-5 font-bold tracking-wide uppercase"
              />
            </div>
            <div className="space-y-4">
              <label htmlFor="studioTitle" className="sc-label ml-2">
                Nom du site
              </label>
              <input
                id="studioTitle"
                value={siteConfig.title}
                onChange={e => setSiteConfig({ ...siteConfig, title: e.target.value })}
                placeholder="Mon Studio Personnel"
                className="sc-input italic py-5 font-bold"
              />
            </div>
          </div>

          {/* GALERIE DE MODÈLES */}
          <div className="space-y-6 pt-10 border-t border-white/5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-black uppercase italic tracking-tight text-white flex items-center gap-3">
                <Layers className="w-5 h-5 text-cyan-400" aria-hidden="true" /> Choisissez un modèle
              </h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
                {(['all', 'education', 'universal', 'business', 'portfolio'] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all cursor-pointer ${
                      category === cat
                        ? 'bg-cyan-500 text-black border-cyan-500'
                        : 'border-white/15 text-slate-400 hover:text-white hover:border-white/40'
                    }`}
                  >
                    {cat === 'all' ? 'Tous' : CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {visibleTemplates.map(tpl => {
                const selected = siteConfig.template === tpl.key;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSiteConfig({ ...siteConfig, template: tpl.key, ...tpl.defaultConfig })}
                    className={`text-left rounded-3xl border-2 p-4 space-y-3 transition-all cursor-pointer ${
                      selected
                        ? 'border-cyan-500 bg-cyan-500/10 scale-[1.02] shadow-[0_0_30px_rgba(6,182,212,0.15)]'
                        : 'border-white/10 hover:border-cyan-500/40 hover:bg-white/5'
                    }`}
                  >
                    <TemplateThumb tpl={tpl} />
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-black text-white">{tpl.name}</h3>
                      <span className="text-[9px] font-bold uppercase tracking-widest text-cyan-500/80 border border-cyan-500/30 rounded-full px-2.5 py-1">
                        {CATEGORY_LABELS[tpl.category]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{tpl.description}</p>
                    <p className="text-[10px] text-slate-500 font-semibold">
                      {tpl.pages.length} page{tpl.pages.length > 1 ? 's' : ''} ·{' '}
                      {tpl.pages.map(p => p.label).join(', ')}
                    </p>
                    <span className={`inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest ${selected ? 'text-cyan-300' : 'text-slate-500'}`}>
                      {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      {selected ? 'Modèle sélectionné' : 'Sélectionner'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-8 items-center justify-between pt-10 border-t border-white/5">
            <p className="text-slate-400 text-sm font-semibold flex items-center gap-3">
              <span className="w-9 h-9 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center flex-shrink-0">
                <Files className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              </span>
              Modèle sélectionné :{' '}
              <strong className="text-white uppercase">{selectedTemplate.name}</strong>
            </p>
            <div className="text-left md:text-right">
              <button
                type="button"
                onClick={onNavigate}
                disabled={!canContinue}
                className="sc-btn-primary px-10 md:px-16 py-5 text-lg group relative overflow-hidden"
              >
                <span className="relative z-10 flex items-center justify-center gap-3 font-black">
                  Créer mon site
                  <ArrowRight
                    className="w-5 h-5 transition-transform duration-200 group-hover:translate-x-1.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
              {!canContinue && (
                <p className="mt-3 text-cyan-500/70 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center md:justify-end gap-2">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  Remplissez les deux champs ci-dessus pour continuer
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CAPACITÉS */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-5xl mx-auto text-left">
        {[
          {
            icon: Rocket,
            title: 'Sites statiques et rapides',
            desc: 'Des pages légères (moins de 300 Ko hors images), hébergeables gratuitement sur GitHub Pages.',
          },
          {
            icon: ShieldCheck,
            title: 'Contenu réellement protégé',
            desc: 'Le modèle Protégé chiffre vos contenus (AES-GCM + PBKDF2) : le code source ne révèle rien.',
          },
          {
            icon: Zap,
            title: 'Aucune saisie perdue',
            desc: 'Sauvegarde automatique à chaque modification, aperçu en direct, ZIP et publication en un geste.',
          },
        ].map(f => (
          <div
            key={f.title}
            className="glass-panel rounded-3xl p-7 space-y-4 transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center">
              <f.icon className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            </div>
            <h3 className="font-bold uppercase tracking-wide text-sm text-white">{f.title}</h3>
            <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>

      <footer className="opacity-50 text-[10px] font-bold uppercase tracking-[0.8em] pt-10 flex flex-col items-center gap-4">
        <div className="w-32 h-px bg-cyan-500/40" aria-hidden="true"></div>
        <div className="flex flex-col gap-2 items-center">
          <span>Star Code Studio</span>
          <span className="text-[8px] text-cyan-500/60 font-bold tracking-[0.5em]">
            Développé par Astarté
          </span>
        </div>
      </footer>
    </div>
  );
};
