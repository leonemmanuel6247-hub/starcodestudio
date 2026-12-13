/* Onglet 2 — Apparence : thème, police, couleurs (avec contrôle de contraste),
   fond animé et densité. */

import React from 'react';
import { Contrast, Wand2 } from 'lucide-react';
import { TabProps } from './tabProps';
import { SiteConfig, FontId, ThemeId } from '../types';
import { FONTS, THEMES, contrastRatio, readableTextColor } from '../engine/theme';

export const AppearanceTab: React.FC<TabProps> = ({ config, update }) => {
  const ratio = contrastRatio(config.textColor || '#ffffff', config.bgColor || '#020617');
  const isReadable = ratio >= 4.5;

  return (
    <div className="space-y-8">
      {/* Thèmes */}
      <div className="space-y-3">
        <label className="sc-label ml-1">Thème</label>
        <div className="grid grid-cols-3 gap-3">
          {(Object.entries(THEMES) as [ThemeId, { label: string; color: string }][]).map(([id, t]) => (
            <button
              key={id}
              type="button"
              aria-pressed={config.theme === id}
              aria-label={`Thème ${t.label}`}
              onClick={() => update({ theme: id, primaryColor: t.color })}
              className={`flex flex-col items-center gap-2 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                config.theme === id
                  ? 'border-cyan-500 bg-cyan-500/10 scale-[1.04]'
                  : 'border-transparent opacity-50 hover:opacity-100 hover:bg-white/5'
              }`}
            >
              <div className="w-9 h-9 rounded-full shadow-xl border border-white/15" style={{ backgroundColor: t.color }}></div>
              <span className="text-[9px] font-bold uppercase tracking-widest">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Police */}
      <div className="space-y-2">
        <label htmlFor="cfg-font" className="sc-label ml-1">Police</label>
        <select
          id="cfg-font"
          value={config.fontFamily}
          onChange={e => update({ fontFamily: e.target.value as FontId })}
          className="sc-input cursor-pointer"
        >
          {(Object.entries(FONTS) as [FontId, { label: string }][]).map(([id, f]) => (
            <option key={id} value={id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* Couleurs + contraste */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="sc-label ml-1">Couleur du texte</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={config.textColor}
              onChange={e => update({ textColor: e.target.value })}
              className="h-10 w-12 rounded-xl border border-white/10 bg-transparent cursor-pointer"
              aria-label="Couleur du texte"
            />
            <span className="text-xs font-mono text-slate-400">{config.textColor}</span>
          </div>
        </div>
        <div className="space-y-2">
          <label className="sc-label ml-1">Couleur du fond</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={config.bgColor || '#020617'}
              onChange={e => update({ bgColor: e.target.value })}
              className="h-10 w-12 rounded-xl border border-white/10 bg-transparent cursor-pointer"
              aria-label="Couleur du fond"
            />
            <span className="text-xs font-mono text-slate-400">{config.bgColor || '#020617'}</span>
          </div>
        </div>
      </div>

      {/* Contraste vérifié automatiquement */}
      <div
        className={`flex flex-wrap items-center gap-3 px-4 py-3 rounded-2xl border text-sm ${
          isReadable
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
        }`}
        role="status"
      >
        <Contrast className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
        <span className="flex-1">
          Contraste texte / fond : <strong>{ratio.toFixed(2)}:1</strong>{' '}
          {isReadable
            ? '— lisible (norme WCAG AA respectée).'
            : '— trop faible pour une lecture confortable.'}
        </span>
        {!isReadable && (
          <button
            type="button"
            onClick={() => update({ textColor: readableTextColor(config.bgColor || '#020617') })}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" /> Corriger automatiquement
          </button>
        )}
      </div>

      {/* Fond */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <label htmlFor="cfg-bgstyle" className="sc-label ml-1">Fond du site généré</label>
          <select
            id="cfg-bgstyle"
            value={config.backgroundStyle}
            onChange={e => update({ backgroundStyle: e.target.value as SiteConfig['backgroundStyle'] })}
            className="sc-input cursor-pointer"
          >
            <option value="constellation">Constellation animée</option>
            <option value="stars_only">Étoiles fixes</option>
            <option value="static">Aucune animation</option>
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="cfg-speed" className="sc-label ml-1">
            Vitesse d'animation ({config.animationSpeed.toFixed(1)}×)
          </label>
          <input
            id="cfg-speed"
            type="range"
            min={0.2}
            max={2}
            step={0.1}
            value={config.animationSpeed}
            onChange={e => update({ animationSpeed: Number(e.target.value) })}
            className="w-full cursor-pointer accent-cyan-500"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="cfg-density" className="sc-label ml-1">
            Densité d'étoiles ({config.particleDensity})
          </label>
          <input
            id="cfg-density"
            type="range"
            min={0}
            max={300}
            step={10}
            value={config.particleDensity}
            onChange={e => update({ particleDensity: Number(e.target.value) })}
            className="w-full cursor-pointer accent-cyan-500"
          />
        </div>
      </div>
      <p className="text-[10px] text-slate-500 ml-1">
        Le fond animé s'applique à l'interface du studio ; les sites générés respectent aussi la
        préférence « réduction des animations » du système du visiteur.
      </p>
    </div>
  );
};
