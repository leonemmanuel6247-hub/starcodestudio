/* Onglet 6 — Référencement : titre, description, image de partage. */

import React from 'react';
import { TabProps } from './tabProps';

export const SeoTab: React.FC<TabProps> = ({ config, update }) => {
  const seoTitle = config.seoTitle || '';
  const seoDescription = config.seoDescription || '';

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <label htmlFor="cfg-seoTitle" className="sc-label ml-1">Titre de référencement</label>
        <input
          id="cfg-seoTitle"
          value={seoTitle}
          onChange={e => update({ seoTitle: e.target.value })}
          placeholder={config.title || 'Nom du site'}
          className="sc-input"
        />
        <p className="text-[10px] text-slate-500 ml-1">
          {seoTitle.length}/60 caractères — c'est le titre affiché dans les résultats de recherche
          et l'onglet du navigateur. Vide = nom du site.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="cfg-seoDesc" className="sc-label ml-1">Description de référencement</label>
        <textarea
          id="cfg-seoDesc"
          value={seoDescription}
          onChange={e => update({ seoDescription: e.target.value })}
          rows={3}
          className="sc-input resize-none"
          placeholder="Résumé attractif de votre site en 1 à 2 phrases…"
        />
        <p className={`text-[10px] ml-1 ${seoDescription.length >= 50 ? 'text-emerald-400' : 'text-slate-500'}`}>
          {seoDescription.length} caractères — visez 50 à 160 caractères.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="cfg-ogImage" className="sc-label ml-1">Image de partage (Open Graph, URL https://)</label>
        <input
          id="cfg-ogImage"
          value={config.ogImage || ''}
          onChange={e => update({ ogImage: e.target.value })}
          placeholder="https://exemple.com/banniere.jpg"
          className="sc-input"
        />
        <p className="text-[10px] text-slate-500 ml-1">
          Image affichée quand le site est partagé sur WhatsApp ou Facebook — idéalement 1200×630 px,
          hébergée en ligne (URL directe).
        </p>
      </div>

      {/* Aperçu façon moteur de recherche */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 space-y-3">
        <h3 className="sc-label ml-1">Aperçu dans les résultats de recherche</h3>
        <div className="rounded-2xl bg-white text-black p-5 max-w-xl mx-auto">
          <p className="text-xs text-[#4d5156]">https://exemple.com</p>
          <p className="text-lg text-[#1a0dab] leading-snug">
            {(seoTitle || config.title || 'Titre du site').slice(0, 60)}
          </p>
          <p className="text-sm text-[#4d5156] leading-snug">
            {(seoDescription || config.description || 'Description du site…').slice(0, 160)}
          </p>
        </div>
      </div>
    </div>
  );
};
