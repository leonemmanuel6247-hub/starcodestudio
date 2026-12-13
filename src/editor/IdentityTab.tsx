/* Onglet 1 — Identité : nom, slogan, description, logo, favicon,
   et mot de passe de protection pour le modèle « Protégé ». */

import React from 'react';
import { Eye, EyeOff, Info, Trash2, UploadCloud } from 'lucide-react';
import { TabProps } from './tabProps';
import { readFileAsDataUrl } from './fileUtils';

export const IdentityTab: React.FC<TabProps> = ({ config, update }) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [draggingLogo, setDraggingLogo] = React.useState(false);

  const handleImage = (file: File | undefined | null, field: 'logoDataUrl' | 'faviconDataUrl') => {
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return; // 2 Mo max pour logo/favicon
    readFileAsDataUrl(file)
      .then(url => update({ [field]: url }))
      .catch(() => undefined);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="cfg-projectName" className="sc-label ml-1">Identifiant du projet (mesure de sauvegarde)</label>
          <input
            id="cfg-projectName"
            value={config.projectName}
            onChange={e => update({ projectName: e.target.value.toUpperCase().replace(/\s/g, '_') })}
            placeholder="EX: MON_SITE_2026"
            autoComplete="off"
            className="sc-input font-bold tracking-wide uppercase"
          />
          <p className="text-[10px] text-slate-500 ml-1">Lettres, chiffres, tirets et _ — sert d'identifiant de projet et de nom de dépôt.</p>
        </div>
        <div className="space-y-2">
          <label htmlFor="cfg-title" className="sc-label ml-1">Nom du site</label>
          <input
            id="cfg-title"
            value={config.title}
            onChange={e => update({ title: e.target.value })}
            placeholder="Centre Éducatif Horizon"
            className="sc-input font-bold"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="cfg-tagline" className="sc-label ml-1">Slogan / accroche</label>
        <input
          id="cfg-tagline"
          value={config.tagline}
          onChange={e => update({ tagline: e.target.value })}
          placeholder="Votre satisfaction, notre priorité"
          className="sc-input"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="cfg-description" className="sc-label ml-1">Description du site</label>
        <textarea
          id="cfg-description"
          value={config.description}
          onChange={e => update({ description: e.target.value })}
          placeholder="Présentez votre activité en une ou deux phrases…"
          rows={3}
          className="sc-input resize-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Logo */}
        <div className="space-y-2">
          <label className="sc-label ml-1">Logo (glisser-déposer ou cliquer)</label>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            id="cfg-logo-input"
            onChange={e => {
              handleImage(e.target.files?.[0], 'logoDataUrl');
              e.target.value = '';
            }}
          />
          <label
            htmlFor="cfg-logo-input"
            onDragOver={e => {
              e.preventDefault();
              setDraggingLogo(true);
            }}
            onDragLeave={() => setDraggingLogo(false)}
            onDrop={e => {
              e.preventDefault();
              setDraggingLogo(false);
              handleImage(e.dataTransfer.files?.[0], 'logoDataUrl');
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed py-6 transition-all ${
              draggingLogo ? 'border-cyan-500 bg-cyan-500/10' : 'border-white/15 hover:border-cyan-500/50 hover:bg-white/5'
            }`}
          >
            {config.logoDataUrl ? (
              <img src={config.logoDataUrl} alt="Logo" className="h-20 object-contain rounded-xl" />
            ) : (
              <>
                <UploadCloud className="w-6 h-6 text-cyan-400" aria-hidden="true" />
                <span className="text-xs text-slate-400 font-semibold">Déposez votre logo ici</span>
              </>
            )}
          </label>
          {config.logoDataUrl && (
            <button
              type="button"
              onClick={() => update({ logoDataUrl: '' })}
              className="flex items-center gap-1 text-[10px] text-red-400 underline mt-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" /> Retirer le logo
            </button>
          )}
        </div>

        {/* Favicon */}
        <div className="space-y-2">
          <label className="sc-label ml-1">Favicon (icône d'onglet)</label>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            id="cfg-favicon-input"
            onChange={e => {
              handleImage(e.target.files?.[0], 'faviconDataUrl');
              e.target.value = '';
            }}
          />
          <label
            htmlFor="cfg-favicon-input"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 py-6 hover:border-cyan-500/50 hover:bg-white/5 transition-all"
          >
            {config.faviconDataUrl ? (
              <img src={config.faviconDataUrl} alt="Favicon" className="h-14 w-14 object-contain rounded-lg" />
            ) : (
              <>
                <UploadCloud className="w-6 h-6 text-cyan-400" aria-hidden="true" />
                <span className="text-xs text-slate-400 font-semibold">Déposez une petite icône carrée</span>
              </>
            )}
          </label>
          {config.faviconDataUrl && (
            <button
              type="button"
              onClick={() => update({ faviconDataUrl: '' })}
              className="flex items-center gap-1 text-[10px] text-red-400 underline mt-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" /> Retirer le favicon
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="cfg-watermark" className="sc-label ml-1">Texte en arrière-plan (filigrane)</label>
        <input
          id="cfg-watermark"
          value={config.watermark || ''}
          onChange={e => update({ watermark: e.target.value })}
          className="sc-input"
          placeholder="Texte géant en arrière-plan (vide = aucun)"
        />
      </div>

      {config.template === 'locked' && (
        <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <p className="text-amber-200/90 text-sm leading-relaxed">
              Modèle <strong>Protégé</strong> : le contenu sera chiffré (AES-GCM + PBKDF2) à la génération et
              déchiffré uniquement dans le navigateur du visiteur après saisie de ce mot de passe.
              Le code source du site publié ne contiendra ni le contenu ni le mot de passe.
            </p>
          </div>
          <div className="relative">
            <label htmlFor="cfg-pass" className="sc-label ml-1 mb-2">Mot de passe de protection (4 caractères minimum)</label>
            <div className="flex gap-2">
              <input
                id="cfg-pass"
                type={showPassword ? 'text' : 'password'}
                value={config.protectionPassword || ''}
                onChange={e => update({ protectionPassword: e.target.value })}
                placeholder="Choisissez un mot de passe long"
                autoComplete="new-password"
                className="sc-input font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-300 cursor-pointer"
                aria-label={showPassword ? 'Masquer' : 'Afficher'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
