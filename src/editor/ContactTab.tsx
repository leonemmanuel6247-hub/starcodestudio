/* Onglet 5 — Contact : e-mail, téléphone, WhatsApp, adresse, horaires,
   réseaux sociaux et destination des formulaires. */

import React from 'react';
import { Info } from 'lucide-react';
import { TabProps } from './tabProps';

export const ContactTab: React.FC<TabProps> = ({ config, update, user }) => {
  const setSocial = (key: string, value: string) => update({ social: { ...config.social, [key]: value } });

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-3 px-4 py-3.5 bg-cyan-500/10 border border-cyan-500/25 rounded-2xl">
        <Info className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <p className="text-cyan-300/90 text-sm leading-relaxed">
          E-mail de contact du site : <strong className="text-white">{user?.email || 'à définir à la connexion'}</strong>.
          Les formulaires des sites générés envoient les messages au serveur Star Code Studio,
          qui les enregistre puis vous les transmet — aucune clé d'API ne figure dans le site.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="cfg-phone" className="sc-label ml-1">Téléphone</label>
          <input
            id="cfg-phone"
            value={config.phone || ''}
            onChange={e => update({ phone: e.target.value })}
            placeholder="+228 00 00 00 00"
            className="sc-input"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="cfg-whatsapp" className="sc-label ml-1">WhatsApp</label>
          <input
            id="cfg-whatsapp"
            value={config.whatsapp || ''}
            onChange={e => update({ whatsapp: e.target.value })}
            placeholder="+228 00 00 00 00"
            className="sc-input"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="cfg-address" className="sc-label ml-1">Adresse</label>
          <input
            id="cfg-address"
            value={config.address || ''}
            onChange={e => update({ address: e.target.value })}
            placeholder="Lomé, Togo"
            className="sc-input"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="cfg-schedule" className="sc-label ml-1">Horaires</label>
          <input
            id="cfg-schedule"
            value={config.schedule || ''}
            onChange={e => update({ schedule: e.target.value })}
            placeholder="Lun–Ven : 08h–18h"
            className="sc-input"
          />
        </div>
      </div>

      <div className="space-y-4">
        <label className="sc-label ml-1">Réseaux sociaux (URLs https://)</label>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ['facebook', 'Facebook'],
              ['instagram', 'Instagram'],
              ['tiktok', 'TikTok'],
              ['linkedin', 'LinkedIn'],
            ] as const
          ).map(([key, label]) => (
            <input
              key={key}
              value={config.social?.[key] || ''}
              onChange={e => setSocial(key, e.target.value)}
              className="sc-input"
              placeholder={`${label} — https://…`}
              aria-label={label}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="cfg-api" className="sc-label ml-1">Adresse du serveur pour les formulaires (optionnel)</label>
        <input
          id="cfg-api"
          value={config.apiEndpoint || ''}
          onChange={e => update({ apiEndpoint: e.target.value })}
          placeholder="https://votre-studio.example.com"
          className="sc-input font-mono"
        />
        <p className="text-[10px] text-slate-500 ml-1">
          Laissez vide si le site est servi depuis la même adresse que le studio
          (aperçu, hébergement sur le studio). Pour un site publié ailleurs (GitHub Pages…),
          indiquez l'URL publique de votre instance Star Code Studio.
        </p>
      </div>
    </div>
  );
};
