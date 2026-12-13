/* Fenêtre de prévisualisation : aperçu ordinateur, tablette et mobile ✅. */

import React from 'react';
import { ExternalLink, Eye, Monitor, Smartphone, Tablet, X } from 'lucide-react';

export type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

export interface PreviewModalProps {
  title: string;
  html: string;
  url: string | null;
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  onClose: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  title,
  html,
  url,
  device,
  onDeviceChange,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Prévisualisation du site"
    >
      <div className="w-full h-full max-w-6xl bg-slate-900 border border-cyan-500/30 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-slate-950/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-cyan-400" aria-hidden="true" />
            <span className="font-black text-white uppercase text-sm tracking-widest">
              Aperçu : <span className="text-cyan-400">{title}</span>
            </span>
          </div>

          <div className="flex items-center bg-black/50 border border-white/10 rounded-2xl p-1 gap-1" role="radiogroup" aria-label="Type d'appareil">
            {[
              { id: 'desktop' as const, icon: Monitor, label: 'Ordinateur', title: 'Écran ordinateur (100%)' },
              { id: 'tablet' as const, icon: Tablet, label: 'Tablette', title: 'Tablette (768px)' },
              { id: 'mobile' as const, icon: Smartphone, label: 'Mobile', title: 'Mobile (390px)' },
            ].map(dev => (
              <button
                key={dev.id}
                type="button"
                role="radio"
                aria-checked={device === dev.id}
                title={dev.title}
                onClick={() => onDeviceChange(dev.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  device === dev.id ? 'bg-cyan-500 text-black shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <dev.icon className="w-3.5 h-3.5" aria-hidden="true" /> {dev.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (url) {
                  window.open(url, '_blank', 'noopener');
                } else {
                  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                  window.open(URL.createObjectURL(blob), '_blank');
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl text-xs font-black uppercase tracking-wider text-white transition-all cursor-pointer"
              title="Ouvrir dans un nouvel onglet"
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span className="hidden sm:inline">Nouvel onglet</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la prévisualisation"
              className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-full transition-all cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-black/90 overflow-auto flex items-center justify-center p-4">
          <div
            className={`h-full transition-all duration-300 bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-700/50 ${
              device === 'desktop' ? 'w-full' : device === 'tablet' ? 'w-[768px] max-w-full' : 'w-[390px] max-w-full'
            }`}
          >
            <iframe
              title="Prévisualisation du site"
              {...(url ? { src: url } : { srcDoc: html })}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
