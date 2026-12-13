/* Onglet 4 — Contenus : ressources (ajouter ✅, modifier et réordonner 🆕),
   services, témoignages, chiffres, valeurs et arguments. */

import React from 'react';
import {
  AlertCircle, ArrowDown, ArrowUp, CheckCircle, Eye, FileImage, FileText,
  Film, Image as ImageIcon, Link2, PencilRuler, PlusCircle, Sparkles, Trash2, Type,
  UploadCloud, X,
} from 'lucide-react';
import { TabProps } from './tabProps';
import { ResourceItem } from '../types';
import { resolveMediaUrl, getYoutubeId } from '../engine/media';
import { readFileAsDataUrl } from './fileUtils';
import { ListEditor, ServiceListEditor, StatListEditor, TestimonialListEditor } from './listEditors';

const EMPTY_ITEM: ResourceItem = {
  title: '',
  description: '',
  link: '',
  meta: 'PDF',
  mediaType: 'none',
  mediaUrl: '',
  mediaPosition: 'top',
  fontSize: '1.7rem',
  localFileName: '',
  localDataUrl: '',
};

function UrlPreview({ url }: { url: string }) {
  const media = resolveMediaUrl(url);
  if (media.type === 'youtube') {
    return (
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-cyan-500/30 bg-black">
        <iframe
          src={media.url}
          title="Aperçu YouTube"
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }
  if (media.type === 'image' && media.isDirect) {
    return (
      <div className="rounded-2xl overflow-hidden border border-cyan-500/30 bg-white/5">
        <img src={media.url} alt="Aperçu du média" className="w-full max-h-72 object-contain" loading="lazy" />
      </div>
    );
  }
  if (media.type === 'video' && media.isDirect) {
    return (
      <div className="rounded-2xl overflow-hidden border border-cyan-500/30 bg-black">
        <video src={media.url} controls preload="metadata" className="w-full max-h-72" />
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 px-4 py-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
      <AlertCircle className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" aria-hidden="true" />
      <p className="text-xs text-amber-200/90 leading-relaxed">
        Aperçu indisponible pour ce lien — il sera affiché comme lien cliquable.
        Utilisez un fichier local ou un lien se terminant par .jpg, .png, .webp ou .mp4.
      </p>
    </div>
  );
}

export const ContentTab: React.FC<TabProps> = ({ config, update }) => {
  const resources = config.resources;
  const [draft, setDraft] = React.useState<ResourceItem>({ ...EMPTY_ITEM });
  const [editingIndex, setEditingIndex] = React.useState<number | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const setResources = (next: ResourceItem[]) => update({ resources: next });

  const resetDraft = () => {
    setDraft({ ...EMPTY_ITEM });
    setEditingIndex(null);
  };

  const loadSample = () => {
    setResources([
      ...resources,
      {
        title: "Manuel de référence 2026",
        description:
          "Ce document de référence rassemble les spécifications, les modules d'optimisation et les modèles de déploiement. **Nouveauté** : édition annotée.",
        link: 'https://example.com/guide',
        meta: 'GUIDE PDF',
        mediaType: 'none',
        fontSize: '1.7rem',
        mediaPosition: 'top',
      },
    ]);
  };

  const saveItem = () => {
    if (!draft.title.trim() || !draft.description.trim()) return;
    const item: ResourceItem = {
      ...draft,
      localFileName: draft.localDataUrl
        ? draft.localFileName || `media_${Date.now()}.${(draft.localDataUrl.split(',')[0] || '').includes('png') ? 'png' : 'jpg'}`
        : '',
    };
    if (editingIndex !== null) {
      const next = [...resources];
      next[editingIndex] = item;
      setResources(next);
    } else {
      setResources([...resources, item]);
    }
    resetDraft();
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= resources.length) return;
    const next = [...resources];
    [next[index], next[target]] = [next[target], next[index]];
    setResources(next);
  };

  const handleLocalFile = (file: File | undefined | null) => {
    if (!file || !file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) return;
    readFileAsDataUrl(file)
      .then(dataUrl => {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        setDraft(prev => ({
          ...prev,
          mediaType: 'image',
          localDataUrl: dataUrl,
          localFileName: `media_${Date.now()}.${ext}`,
          mediaUrl: '',
        }));
      })
      .catch(() => undefined);
  };

  const formValid = draft.title.trim() && draft.description.trim();
  const mediaSelectedButEmpty =
    draft.mediaType !== 'none' && !draft.mediaUrl?.trim() && !draft.localDataUrl;

  return (
    <div className="space-y-10">
      {/* ---- Éditeur de ressource ---- */}
      <section className="p-6 md:p-8 bg-black/40 rounded-[2rem] border border-white/8 space-y-6">
        <header className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-3">
            <FileText className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            {editingIndex !== null ? `Modifier la ressource n°${editingIndex + 1}` : 'Nouvelle ressource'}
          </h3>
          <div className="flex gap-2">
            {editingIndex !== null && (
              <button type="button" onClick={resetDraft} className="sc-btn-ghost text-xs cursor-pointer">
                <X className="w-3.5 h-3.5" aria-hidden="true" /> Annuler la modification
              </button>
            )}
            {editingIndex === null && resources.length > 0 && (
              <button type="button" onClick={loadSample} className="sc-btn-ghost text-xs cursor-pointer">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Charger un exemple
              </button>
            )}
          </div>
        </header>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="res-title" className="sc-label ml-1 mb-2">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" /> Titre de la ressource
              </label>
              <input
                id="res-title"
                value={draft.title}
                onChange={e => setDraft({ ...draft, title: e.target.value })}
                placeholder="Titre de la ressource…"
                className="sc-input font-bold uppercase"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="res-meta" className="sc-label ml-1 mb-2">
                <Type className="w-3.5 h-3.5" aria-hidden="true" /> Étiquette (type de document)
              </label>
              <input
                id="res-meta"
                value={draft.meta}
                onChange={e => setDraft({ ...draft, meta: e.target.value })}
                placeholder="PDF, GUIDE, VIDÉO…"
                className="sc-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="res-desc" className="sc-label ml-1 mb-2">
              <Type className="w-3.5 h-3.5" aria-hidden="true" /> Texte / description (Markdown : **gras**, *italique*, listes)
            </label>
            <textarea
              id="res-desc"
              value={draft.description}
              onChange={e => setDraft({ ...draft, description: e.target.value })}
              placeholder="Texte / description…"
              rows={3}
              className="sc-input resize-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="res-link" className="sc-label ml-1 mb-2">
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" /> Lien de redirection (optionnel, https://)
            </label>
            <input
              id="res-link"
              value={draft.link || ''}
              onChange={e => setDraft({ ...draft, link: e.target.value })}
              placeholder="https://…"
              className="sc-input"
            />
          </div>
        </div>

        {/* Média */}
        <div className="space-y-4 pt-5 border-t border-white/5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="res-mediaType" className="sc-label ml-1">
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" /> Type de média
              </label>
              <select
                id="res-mediaType"
                value={draft.mediaType}
                onChange={e => setDraft({ ...draft, mediaType: e.target.value as ResourceItem['mediaType'] })}
                className="sc-input cursor-pointer"
              >
                <option value="none">Aucun média</option>
                <option value="image">Image</option>
                <option value="video">Vidéo</option>
              </select>
            </div>
            {draft.mediaType !== 'none' && !draft.localDataUrl && (
              <div className="space-y-2">
                <label htmlFor="res-mediaUrl" className="sc-label ml-1">
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" /> URL du média (https://)
                </label>
                <input
                  id="res-mediaUrl"
                  value={draft.mediaUrl || ''}
                  onChange={e => setDraft({ ...draft, mediaUrl: e.target.value, localDataUrl: '', localFileName: '' })}
                  placeholder="https://exemple.com/image.jpg"
                  className="sc-input"
                />
              </div>
            )}
          </div>

          {draft.mediaType === 'image' && (
            <div className="space-y-3">
              {!draft.localDataUrl && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      handleLocalFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Glisser-déposer ou sélectionner une image"
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={e => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={e => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleLocalFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`cursor-pointer border-2 border-dashed rounded-2xl px-6 py-6 text-center transition-all ${
                      isDragging ? 'border-cyan-500 bg-cyan-500/10' : 'border-white/15 hover:border-cyan-500/40 hover:bg-white/5'
                    }`}
                  >
                    <UploadHint />
                  </div>
                </>
              )}
              {draft.localDataUrl && (
                <div className="relative rounded-2xl overflow-hidden border border-cyan-500/40">
                  <img src={draft.localDataUrl} alt="Aperçu de l'image téléchargée" className="w-full h-44 object-cover" />
                  <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between gap-2 px-4 py-2.5 bg-black/75 backdrop-blur-sm">
                    <span className="flex items-center gap-2 text-[10px] font-mono text-cyan-300 truncate">
                      <FileImage className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                      {draft.localFileName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraft(prev => ({ ...prev, localDataUrl: '', localFileName: '' }))}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-[10px] font-bold uppercase tracking-wide cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Retirer
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {draft.mediaType !== 'none' && draft.mediaUrl?.trim() && (
            <div className="space-y-2">
              <label className="sc-label ml-1">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Aperçu du média
              </label>
              <UrlPreview url={draft.mediaUrl.trim()} />
            </div>
          )}

          {draft.mediaType !== 'none' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="res-pos" className="sc-label ml-1">
                  <PencilRuler className="w-3.5 h-3.5" aria-hidden="true" /> Position du média
                </label>
                <select
                  id="res-pos"
                  value={draft.mediaPosition}
                  onChange={e => setDraft({ ...draft, mediaPosition: e.target.value as ResourceItem['mediaPosition'] })}
                  className="sc-input cursor-pointer"
                >
                  <option value="top">Haut (au-dessus du texte)</option>
                  <option value="bottom">Bas (au-dessous)</option>
                  <option value="left">Gauche (texte à droite)</option>
                  <option value="right">Droite (texte à gauche)</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="res-size" className="sc-label ml-1">
                  <Type className="w-3.5 h-3.5" aria-hidden="true" /> Taille du titre
                </label>
                <select
                  id="res-size"
                  value={draft.fontSize}
                  onChange={e => setDraft({ ...draft, fontSize: e.target.value })}
                  className="sc-input cursor-pointer"
                >
                  <option value="1.2rem">Petit</option>
                  <option value="1.7rem">Normal</option>
                  <option value="2.2rem">Grand</option>
                  <option value="2.8rem">Très grand</option>
                </select>
              </div>
            </div>
          )}

          {mediaSelectedButEmpty && (
            <p className="flex items-center gap-2 text-amber-300/90 text-xs font-semibold px-3 py-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Un média est sélectionné mais vide : chargez un fichier ou collez une URL https.
            </p>
          )}

          <button
            type="button"
            onClick={saveItem}
            disabled={!formValid || mediaSelectedButEmpty}
            className="sc-btn-primary w-full py-4"
          >
            <PlusCircle className="w-5 h-5" aria-hidden="true" />
            <span className="uppercase tracking-wide text-sm font-black">
              {editingIndex !== null ? 'Enregistrer la modification' : 'Ajouter la ressource'}
            </span>
          </button>
        </div>
      </section>

      {/* ---- Liste des ressources ---- */}
      <section className="space-y-4">
        <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-3 px-1">
          <Film className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          Ressources du site ({resources.length})
        </h3>
        {resources.length === 0 ? (
          <div className="text-center py-12 px-6 border-2 border-dashed border-white/10 rounded-[2rem] space-y-4">
            <Sparkles className="w-9 h-9 mx-auto text-cyan-400/60 animate-pulse" aria-hidden="true" />
            <p className="opacity-50 uppercase font-bold tracking-[0.6em] text-[10px]">Aucune ressource</p>
            <button type="button" onClick={loadSample} className="sc-btn-ghost mx-auto cursor-pointer">
              <PlusCircle className="w-4 h-4" aria-hidden="true" /> Charger un exemple
            </button>
          </div>
        ) : (
          resources.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 bg-white/5 border border-white/5 p-5 rounded-[1.75rem] hover:border-cyan-500/40 transition-all"
            >
              <div className="flex flex-col gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer disabled:opacity-25"
                  aria-label="Monter"
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, 1)}
                  disabled={idx === resources.length - 1}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer disabled:opacity-25"
                  aria-label="Descendre"
                >
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {item.mediaType === 'image' && (item.localDataUrl || item.mediaUrl) ? (
                <img
                  src={item.localDataUrl || resolveMediaUrl(item.mediaUrl).url || item.mediaUrl}
                  alt={item.title}
                  className="w-14 h-14 rounded-2xl object-cover border border-white/10 flex-shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-cyan-500" aria-hidden="true" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest mb-1 opacity-70">
                  {item.meta}
                </div>
                <div className="font-black text-base md:text-lg uppercase truncate tracking-tight italic">{item.title}</div>
                <div className="text-sm text-slate-400 mt-0.5 line-clamp-1">{item.description}</div>
              </div>

              <div className="flex gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingIndex(idx);
                    setDraft({ ...EMPTY_ITEM, ...item });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="p-3 bg-white/5 rounded-xl text-slate-300 hover:text-cyan-400 transition-all border border-transparent hover:border-cyan-500/30 cursor-pointer"
                  aria-label={`Modifier ${item.title}`}
                  title="Modifier"
                >
                  <PencilRuler className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setResources(resources.filter((_, i) => i !== idx))}
                  className="p-3 bg-red-500/5 text-red-500/50 hover:text-red-500 rounded-xl transition-all border border-transparent hover:border-red-500/30 cursor-pointer"
                  aria-label={`Supprimer ${item.title}`}
                  title="Supprimer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
        {resources.length > 0 && (
          <p className="flex items-center gap-2 text-emerald-300/90 text-xs font-semibold px-3 py-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
            <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
            {resources.length} ressource{resources.length > 1 ? 's' : ''} enregistrée{resources.length > 1 ? 's' : ''} — tout est sauvegardé automatiquement.
          </p>
        )}
      </section>

      {/* ---- Autres contenus ---- */}
      <section className="grid grid-cols-1 gap-8">
        <div className="p-6 md:p-8 bg-black/40 rounded-[2rem] border border-white/8 space-y-6">
          <h3 className="text-sm font-black uppercase tracking-widest text-white">Bloc « Qui sommes-nous »</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label htmlFor="cfg-mission" className="sc-label ml-1">Mission</label>
              <textarea
                id="cfg-mission"
                value={config.mission || ''}
                onChange={e => update({ mission: e.target.value })}
                className="sc-input resize-none"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="cfg-vision" className="sc-label ml-1">Vision</label>
              <textarea
                id="cfg-vision"
                value={config.vision || ''}
                onChange={e => update({ vision: e.target.value })}
                className="sc-input resize-none"
                rows={2}
              />
            </div>
          </div>
          <ListEditor
            title="Nos valeurs"
            values={config.values || []}
            onChange={v => update({ values: v })}
            placeholder="Qualité, Sérieux, Innovation…"
            addLabel="Ajouter une valeur"
          />
          <ListEditor
            title="Pourquoi nous choisir ?"
            values={config.whyChooseUs || []}
            onChange={v => update({ whyChooseUs: v })}
            placeholder="Accompagnement garanti"
            addLabel="Ajouter un argument"
          />
        </div>

        <div className="p-6 md:p-8 bg-black/40 rounded-[2rem] border border-white/8">
          <ServiceListEditor services={config.services || []} onChange={s => update({ services: s })} />
        </div>

        <div className="p-6 md:p-8 bg-black/40 rounded-[2rem] border border-white/8">
          <TestimonialListEditor testimonials={config.testimonials || []} onChange={t => update({ testimonials: t })} />
        </div>

        <div className="p-6 md:p-8 bg-black/40 rounded-[2rem] border border-white/8">
          <StatListEditor stats={config.stats || []} onChange={s => update({ stats: s })} />
        </div>
      </section>
    </div>
  );
};

function UploadHint() {
  return (
    <>
      <UploadCloudIcon />
      <p className="text-sm font-bold text-white">Glissez-déposez votre image ici</p>
      <p className="text-[11px] text-slate-500 mt-1">ou cliquez pour parcourir • JPG, PNG, WEBP, GIF — 8 Mo max</p>
    </>
  );
}

function UploadCloudIcon() {
  return <UploadCloud className="w-8 h-8 mx-auto text-cyan-400 mb-2" aria-hidden="true" />;
}
