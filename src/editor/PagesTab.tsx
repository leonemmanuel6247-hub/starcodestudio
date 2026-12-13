/* Onglet 3 — Pages et sections : activer, masquer et réordonner. */

import React from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Info } from 'lucide-react';
import { TabProps } from './tabProps';
import { getTemplate } from '../templates/manifest';

export const PagesTab: React.FC<TabProps> = ({ config, update }) => {
  const tpl = getTemplate(config.template);
  const hiddenPages = config.hiddenPages ?? [];
  const hiddenSections = config.hiddenSections ?? [];
  const sectionOrder = config.sectionOrder ?? {};

  const togglePage = (slug: string) => {
    const next = hiddenPages.includes(slug)
      ? hiddenPages.filter(s => s !== slug)
      : [...hiddenPages, slug];
    update({ hiddenPages: next });
  };

  const toggleSection = (slug: string) => {
    const next = hiddenSections.includes(slug)
      ? hiddenSections.filter(s => s !== slug)
      : [...hiddenSections, slug];
    update({ hiddenSections: next });
  };

  const moveSection = (pageSlug: string, index: number, direction: -1 | 1) => {
    const current = sectionOrder[pageSlug] ?? [...tpl.pages.find(p => p.slug === pageSlug)?.sections ?? []];
    const target = index + direction;
    if (target < 0 || target >= current.length) return;
    const next = [...current];
    [next[index], next[target]] = [next[target], next[index]];
    update({ sectionOrder: { ...sectionOrder, [pageSlug]: next } });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-3 px-4 py-3.5 bg-cyan-500/10 border border-cyan-500/25 rounded-2xl">
        <Info className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <p className="text-cyan-300/90 text-sm leading-relaxed">
          Masquer une page la retire du menu et du site publié. Masquer une section retire son
          bloc de la page d'accueil. Les pages légales (conditions, confidentialité) sont toujours générées.
        </p>
      </div>

      {tpl.pages.map(page => {
        const pageHidden = hiddenPages.includes(page.slug) && page.slug !== 'index';
        const order = sectionOrder[page.slug] ?? page.sections;
        return (
          <section key={page.slug} className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 space-y-4">
            <header className="flex items-center justify-between gap-4">
              <h3 className="font-black uppercase tracking-wide text-white">{page.label}</h3>
              {page.slug === 'index' ? (
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Page d'accueil — toujours visible
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => togglePage(page.slug)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-all ${
                    pageHidden
                      ? 'bg-white/5 border-white/10 text-slate-400'
                      : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                  }`}
                  aria-pressed={!pageHidden}
                >
                  {pageHidden ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  {pageHidden ? 'Masquée' : 'Visible'}
                </button>
              )}
            </header>

            <ul className="space-y-2">
              {order.map((section, i) => {
                const hidden = hiddenSections.includes(section);
                return (
                  <li
                    key={section}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-black/30 px-4 py-3"
                  >
                    <span className={`font-semibold text-sm ${hidden ? 'opacity-40 line-through' : ''}`}>
                      {section}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveSection(page.slug, i, -1)}
                        disabled={i === 0}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer disabled:opacity-25"
                        aria-label="Monter la section"
                      >
                        <ArrowUp className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(page.slug, i, 1)}
                        disabled={i === order.length - 1}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer disabled:opacity-25"
                        aria-label="Descendre la section"
                      >
                        <ArrowDown className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSection(section)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"
                        aria-label={hidden ? 'Afficher la section' : 'Masquer la section'}
                        title={hidden ? 'Afficher' : 'Masquer'}
                      >
                        {hidden ? <EyeOff className="w-4 h-4 text-slate-400" aria-hidden="true" /> : <Eye className="w-4 h-4 text-cyan-400" aria-hidden="true" />}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
};
