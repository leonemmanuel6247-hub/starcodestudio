/* Petits éditeurs de listes partagés entre les onglets de l'éditeur. */

import React from 'react';
import { PlusCircle, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

export interface ListEditorProps {
  title: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  addLabel?: string;
}

export function ListEditor({ title, values, onChange, placeholder, addLabel }: ListEditorProps) {
  return (
    <div className="space-y-2">
      <label className="sc-label ml-1">{title}</label>
      {values.map((val, i) => (
        <div key={i} className="flex gap-2">
          <input
            value={val}
            onChange={e => {
              const next = [...values];
              next[i] = e.target.value;
              onChange(next);
            }}
            className="sc-input"
            placeholder={placeholder}
          />
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => i > 0 && onChange(values.map((v, idx) => (idx === i - 1 ? values[i] : idx === i ? values[i - 1] : v)))}
              disabled={i === 0}
              className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg cursor-pointer disabled:opacity-25"
              aria-label={`Monter ${title}`}
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => i < values.length - 1 && onChange(values.map((v, idx) => (idx === i + 1 ? values[i] : idx === i ? values[i + 1] : v)))}
              disabled={i === values.length - 1}
              className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg cursor-pointer disabled:opacity-25"
              aria-label={`Descendre ${title}`}
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onChange(values.filter((_, idx) => idx !== i))}
            className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-300 rounded-xl cursor-pointer"
            aria-label={`Retirer ${title}`}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...values, ''])}
        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold cursor-pointer"
      >
        <PlusCircle className="w-4 h-4 text-cyan-500" aria-hidden="true" /> {addLabel || 'Ajouter'}
      </button>
    </div>
  );
}

export interface StatListEditorProps {
  stats: { value: string; label: string }[];
  onChange: (s: { value: string; label: string }[]) => void;
}

export function StatListEditor({ stats, onChange }: StatListEditorProps) {
  return (
    <div className="space-y-2">
      <label className="sc-label ml-1">Chiffres clés</label>
      {stats.map((s, i) => (
        <div key={i} className="flex gap-2">
          <input
            value={s.value}
            onChange={e => onChange(stats.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)))}
            className="sc-input"
            placeholder="500+"
          />
          <input
            value={s.label}
            onChange={e => onChange(stats.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)))}
            className="sc-input"
            placeholder="Élèves formés"
          />
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => i > 0 && onChange(stats.map((x, idx) => (idx === i - 1 ? stats[i] : idx === i ? stats[i - 1] : x)))}
              disabled={i === 0}
              className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg cursor-pointer disabled:opacity-25"
              aria-label="Monter"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => i < stats.length - 1 && onChange(stats.map((x, idx) => (idx === i + 1 ? stats[i] : idx === i ? stats[i + 1] : x)))}
              disabled={i === stats.length - 1}
              className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg cursor-pointer disabled:opacity-25"
              aria-label="Descendre"
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onChange(stats.filter((_, idx) => idx !== i))}
            className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-300 rounded-xl cursor-pointer"
            aria-label="Retirer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...stats, { value: '', label: '' }])}
        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold cursor-pointer"
      >
        <PlusCircle className="w-4 h-4 text-cyan-500" aria-hidden="true" /> Ajouter un chiffre clé
      </button>
    </div>
  );
}

export interface ServiceListEditorProps {
  services: { name: string; description: string; price?: string }[];
  onChange: (s: { name: string; description: string; price?: string }[]) => void;
}

export function ServiceListEditor({ services, onChange }: ServiceListEditorProps) {
  return (
    <div className="space-y-4">
      <label className="sc-label ml-1">Services / produits</label>
      {services.map((s, i) => (
        <div key={i} className="space-y-2 rounded-2xl border border-white/10 p-4 bg-white/[0.02]">
          <div className="flex gap-2">
            <input
              value={s.name}
              onChange={e => onChange(services.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))}
              className="sc-input"
              placeholder="Nom du service"
            />
            <button
              type="button"
              onClick={() => onChange(services.filter((_, idx) => idx !== i))}
              className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-300 rounded-xl cursor-pointer"
              aria-label="Retirer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <input
            value={s.description}
            onChange={e => onChange(services.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)))}
            className="sc-input"
            placeholder="Description courte"
          />
          <input
            value={s.price || ''}
            onChange={e => onChange(services.map((x, idx) => (idx === i ? { ...x, price: e.target.value } : x)))}
            className="sc-input"
            placeholder="Prix (optionnel)"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...services, { name: '', description: '' }])}
        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold cursor-pointer"
      >
        <PlusCircle className="w-4 h-4 text-cyan-500" aria-hidden="true" /> Ajouter un service
      </button>
    </div>
  );
}

export interface TestimonialListEditorProps {
  testimonials: { author: string; text: string; rating?: number }[];
  onChange: (t: { author: string; text: string; rating?: number }[]) => void;
}

export function TestimonialListEditor({ testimonials, onChange }: TestimonialListEditorProps) {
  return (
    <div className="space-y-4">
      <label className="sc-label ml-1">Témoignages</label>
      {testimonials.map((t, i) => (
        <div key={i} className="space-y-2 rounded-2xl border border-white/10 p-4 bg-white/[0.02]">
          <div className="flex gap-2">
            <input
              value={t.author}
              onChange={e => onChange(testimonials.map((x, idx) => (idx === i ? { ...x, author: e.target.value } : x)))}
              className="sc-input"
              placeholder="Nom de l'auteur"
            />
            <select
              value={String(t.rating || 5)}
              onChange={e => onChange(testimonials.map((x, idx) => (idx === i ? { ...x, rating: Number(e.target.value) } : x)))}
              className="sc-input cursor-pointer w-24"
              aria-label="Note"
            >
              {[5, 4, 3, 2, 1].map(n => (
                <option key={n} value={n}>
                  {'★'.repeat(n)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onChange(testimonials.filter((_, idx) => idx !== i))}
              className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-300 rounded-xl cursor-pointer"
              aria-label="Retirer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <textarea
            value={t.text}
            onChange={e => onChange(testimonials.map((x, idx) => (idx === i ? { ...x, text: e.target.value } : x)))}
            className="sc-input resize-none"
            rows={2}
            placeholder="Commentaire"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...testimonials, { author: '', text: '', rating: 5 }])}
        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold cursor-pointer"
      >
        <PlusCircle className="w-4 h-4 text-cyan-500" aria-hidden="true" /> Ajouter un témoignage
      </button>
    </div>
  );
}
