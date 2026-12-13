/* Éditeur — cf. cahier des charges §2 : panneau de réglages à gauche, aperçu à droite.
   6 onglets, sauvegarde automatique, annuler/rétablir, liste des champs manquants,
   aperçu ordinateur/tablette/mobile, ZIP et publication GitHub via le serveur. */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SiteConfig, UserData } from '../types';
import {
  AlertCircle, BadgeCheck, CheckCircle, Copy, Download, Eye, FileText, Github,
  LayoutList, Loader2, Palette, Phone, Search, Undo2, Redo2, Zap, X, AlertTriangle,
} from 'lucide-react';
import { IdentityTab } from '../editor/IdentityTab';
import { AppearanceTab } from '../editor/AppearanceTab';
import { PagesTab } from '../editor/PagesTab';
import { ContentTab } from '../editor/ContentTab';
import { ContactTab } from '../editor/ContactTab';
import { SeoTab } from '../editor/SeoTab';
import { PreviewModal, PreviewDevice } from '../editor/PreviewModal';
import { saveProject } from '../editor/projects';
import { renderSite, siteSlug } from '../engine/render';
import { buildZip } from '../engine/export';
import { missingFields } from '../engine/validators';

interface Props {
  siteConfig: SiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  user: UserData | null;
  onBackToProjects?: () => void;
}

type TabId = 'identite' | 'apparence' | 'pages' | 'contenus' | 'contact' | 'seo';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }> }[] = [
  { id: 'identite', label: 'Identité', icon: BadgeCheck },
  { id: 'apparence', label: 'Apparence', icon: Palette },
  { id: 'pages', label: 'Pages & sections', icon: LayoutList },
  { id: 'contenus', label: 'Contenus', icon: FileText },
  { id: 'contact', label: 'Contact', icon: Phone },
  { id: 'seo', label: 'Référencement', icon: Search },
];

type PublishStatus = 'idle' | 'creating' | 'pushing' | 'pages' | 'success' | 'error';

export const Customization: React.FC<Props> = ({ siteConfig, setSiteConfig, user, onBackToProjects }) => {
  /* ---------- Historique (annuler / rétablir) ---------- */
  const past = useRef<SiteConfig[]>([]);
  const future = useRef<SiteConfig[]>([]);
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });

  const update = useCallback(
    (patch: Partial<SiteConfig>) => {
      past.current.push(siteConfig);
      if (past.current.length > 80) past.current.shift();
      future.current = [];
      setSiteConfig({ ...siteConfig, ...patch });
      setHistoryMeta({ canUndo: true, canRedo: false });
    },
    [siteConfig, setSiteConfig],
  );

  const undo = useCallback(() => {
    const previous = past.current.pop();
    if (!previous) return;
    future.current.push(siteConfig);
    setSiteConfig(previous);
    setHistoryMeta({ canUndo: past.current.length > 0, canRedo: true });
  }, [siteConfig, setSiteConfig]);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(siteConfig);
    setSiteConfig(next);
    setHistoryMeta({ canUndo: true, canRedo: future.current.length > 0 });
  }, [siteConfig, setSiteConfig]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  /* ---------- Sauvegarde automatique ---------- */
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const configRef = useRef(siteConfig);
  configRef.current = siteConfig;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      try {
        saveProject(configRef.current);
        setSavedAt(new Date());
      } catch {
        // stockage indisponible : l'aperçu reste utilisable
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [siteConfig]);

  useEffect(() => {
    const flush = () => {
      try {
        saveProject(configRef.current);
      } catch {
        // ignoré
      }
    };
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  /* ---------- État de l'interface ---------- */
  const [activeTab, setActiveTab] = useState<TabId>('identite');
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' | 'warning' } | null>(null);
  const [preview, setPreview] = useState<{ html: string; url: string | null } | null>(null);
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [githubToken, setGithubToken] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState<PublishStatus>('idle');
  const [publishedUrl, setPublishedUrl] = useState(siteConfig.publishedUrl || '');
  const [errorMessage, setErrorMessage] = useState('');

  const showNotification = (text: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(prev => (prev?.text === text ? null : prev)), 4500);
  };

  /* ---------- Rendu ---------- */
  const renderOptions = () => ({
    developer: user?.firstName || '',
    email: user?.email || '',
    apiBase: configRef.current.apiEndpoint || window.location.origin,
  });

  const handlePreview = async () => {
    setIsRendering(true);
    try {
      const result = await renderSite(siteConfig, { ...renderOptions(), inlineLocalMedia: true, apiBase: '' });
      setPreview({ html: result.pages['index.html'] || Object.values(result.pages)[0], url: null });
      try {
        const res = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ files: result.pages, assets: result.assets }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.url) setPreview(prev => (prev ? { ...prev, url: data.url } : prev));
        }
      } catch {
        // Repli silencieux sur srcDoc si le endpoint est indisponible.
      }
      showNotification('Prévisualisation activée', 'success');
    } catch (err: any) {
      showNotification(err?.message || 'Erreur lors de la génération de l\u2019aperçu.', 'error');
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      const blob = await buildZip(siteConfig, renderOptions());
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `STARCODE_${siteConfig.projectName || 'SITE'}.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
      showNotification('Archive ZIP générée et téléchargée avec succès !', 'success');
    } catch (err: any) {
      showNotification('Erreur lors de la génération ZIP : ' + (err?.message || 'Erreur inconnue'), 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePublish = async () => {
    if (!githubToken.trim()) {
      setErrorMessage('Token GitHub requis');
      setPublishStatus('error');
      showNotification('Token GitHub requis pour le déploiement', 'warning');
      return;
    }
    setIsPublishing(true);
    setErrorMessage('');
    try {
      setPublishStatus('creating');
      const result = await renderSite(siteConfig, { ...renderOptions(), inlineLocalMedia: false });

      const toBase64 = (content: string) => btoa(unescape(encodeURIComponent(content)));
      const files: { path: string; base64: string }[] = [
        ...Object.entries(result.pages).map(([path, content]) => ({ path, base64: toBase64(content) })),
        ...Object.entries(result.assets).map(([path, content]) => ({ path, base64: toBase64(content) })),
        ...Object.entries(result.images).map(([path, base64]) => ({ path, base64 })),
      ];

      setPublishStatus('pushing');
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: githubToken,
          repoName: siteSlug(siteConfig.projectName),
          title: siteConfig.title,
          files,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || `Publication impossible (${res.status})`);
      }

      setPublishStatus('pages');
      const url: string = body?.url || '';
      if (url) {
        setPublishedUrl(url);
        update({ status: 'published', publishedUrl: url });
      }
      setPublishStatus('success');
      showNotification('Site publié sur GitHub Pages !', 'success');
    } catch (error: any) {
      console.error('GitHub publish error:', error);
      setErrorMessage(error?.message || 'Erreur lors de la publication');
      setPublishStatus('error');
    } finally {
      setIsPublishing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showNotification('URL copiée dans le presse-papier', 'success');
  };

  const checklist = missingFields(siteConfig, user);
  const criticalCount = checklist.filter(f => f.critical).length;

  const publishStatusLabel =
    publishStatus === 'creating'
      ? 'Création du dépôt…'
      : publishStatus === 'pushing'
      ? 'Envoi du code…'
      : publishStatus === 'pages'
      ? 'Activation des pages…'
      : '';

  const TabContent =
    activeTab === 'identite' ? IdentityTab
    : activeTab === 'apparence' ? AppearanceTab
    : activeTab === 'pages' ? PagesTab
    : activeTab === 'contenus' ? ContentTab
    : activeTab === 'contact' ? ContactTab
    : SeoTab;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 pb-32">
      {/* ---------- Barre supérieure ---------- */}
      <div className="glass-panel rounded-[2.5rem] p-6 md:p-8 mb-8 relative overflow-hidden">
        <div
          className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"
          aria-hidden="true"
        ></div>
        <header className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-cyan-500/10 rounded-2xl border border-cyan-500/25 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
              <Zap className="text-cyan-400 w-6 h-6 fill-cyan-400" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black uppercase italic tracking-tight text-white">
                {siteConfig.projectName || 'Nouveau_site'}
              </h2>
              <p className="text-cyan-500/60 text-[10px] font-bold uppercase tracking-[0.5em] mt-1 italic">
                {savedAt ? `Sauvegardé à ${savedAt.toLocaleTimeString('fr-FR')}` : 'Sauvegarde automatique activée'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onBackToProjects && (
              <button type="button" onClick={onBackToProjects} className="sc-btn-ghost text-xs cursor-pointer">
                ← Mes projets
              </button>
            )}
            <button
              type="button"
              onClick={undo}
              disabled={!historyMeta.canUndo}
              className="sc-btn-ghost cursor-pointer"
              aria-label="Annuler la dernière modification"
              title="Annuler (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!historyMeta.canRedo}
              className="sc-btn-ghost cursor-pointer"
              aria-label="Rétablir la modification"
              title="Rétablir (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Onglets */}
        <nav className="mt-6 flex gap-2 overflow-x-auto custom-scrollbar pb-1" role="tablist" aria-label="Réglages du site">
          {TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer border ${
                activeTab === tab.id
                  ? 'bg-cyan-500 text-black border-cyan-500 shadow-lg'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              <tab.icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ---------- Panneau de réglages ---------- */}
        <div className="lg:col-span-8">
          <div className="glass-panel rounded-[2.5rem] p-6 md:p-10 relative overflow-hidden">
            <TabContent key={activeTab} config={siteConfig} update={update} user={user} />
          </div>
        </div>

        {/* ---------- Publication ---------- */}
        <div className="lg:col-span-4 space-y-8">
          {/* Champs manquants */}
          <section className="glass-panel rounded-[2.5rem] p-8 relative overflow-hidden">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.5em] mb-6 flex items-center gap-3 text-slate-400 italic">
              {criticalCount > 0 ? (
                <AlertTriangle className="w-5 h-5 text-amber-500" aria-hidden="true" />
              ) : (
                <CheckCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />
              )}
              Avant publication
            </h3>
            {checklist.length === 0 ? (
              <p className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                <CheckCircle className="w-4 h-4" aria-hidden="true" /> Tout est prêt, vous pouvez publier !
              </p>
            ) : (
              <ul className="space-y-2.5">
                {checklist.map(field => (
                  <li
                    key={field.id}
                    className={`flex items-start gap-2.5 text-sm rounded-xl px-3 py-2.5 border ${
                      field.critical
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-white/[0.02] border-white/10 text-slate-400'
                    }`}
                  >
                    {field.critical ? (
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
                    ) : (
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-500 flex-shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {field.label}
                      {field.critical && <strong className="ml-2 text-[10px] uppercase tracking-wider">bloquant</strong>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* GitHub publish */}
          <section className="glass-panel rounded-[2.5rem] p-8 relative overflow-hidden">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.5em] mb-8 flex items-center gap-3 text-slate-400 italic">
              <Github className="w-5 h-5 text-cyan-500" aria-hidden="true" /> Publier sur GitHub
            </h3>
            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="githubToken" className="sc-label ml-1">Token GitHub personnel</label>
                <input
                  id="githubToken"
                  type="password"
                  value={githubToken}
                  onChange={e => setGithubToken(e.target.value)}
                  placeholder="ghp_xxxxxx"
                  autoComplete="off"
                  className="sc-input font-mono"
                  disabled={isPublishing}
                />
                <p className="text-[10px] text-slate-500 ml-1 leading-relaxed">
                  Créez un token sur{' '}
                  <a
                    href="https://github.com/settings/tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-500 hover:underline"
                  >
                    github.com/settings/tokens
                  </a>{' '}
                  avec la permission <span className="text-cyan-400">repo</span>. Le token part du navigateur
                  vers le serveur du studio uniquement : il n'est ni stocké ni intégré au site généré.
                </p>
              </div>

              <button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing || !githubToken.trim()}
                className="sc-btn-primary w-full py-5"
              >
                {isPublishing ? (
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Github className="w-5 h-5" aria-hidden="true" />
                )}
                <span className="uppercase tracking-wide text-sm font-black">
                  {isPublishing ? publishStatusLabel : publishedUrl ? 'Mettre à jour le site' : 'Publier sur GitHub'}
                </span>
              </button>

              {publishStatus === 'success' && publishedUrl && (
                <div className="space-y-4 px-5 py-5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300 font-bold text-sm uppercase tracking-wide">
                      Publié avec succès !
                    </span>
                  </div>
                  <div className="flex items-center gap-2 bg-black/40 rounded-xl p-3">
                    <span className="text-cyan-300 text-xs font-mono truncate flex-1">{publishedUrl}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(publishedUrl)}
                      aria-label="Copier l'URL"
                      className="p-2 hover:bg-white/10 rounded-lg transition-all cursor-pointer"
                    >
                      <Copy className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    </button>
                  </div>
                  <a
                    href={publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full bg-emerald-500 text-black font-bold py-3 rounded-xl text-center uppercase text-sm tracking-wide hover:bg-emerald-400 transition-all"
                  >
                    Ouvrir le site
                  </a>
                  <p className="text-[9px] text-slate-500 text-center">
                    Le site peut prendre 1-2 minutes pour être accessible.
                  </p>
                </div>
              )}

              {publishStatus === 'error' && errorMessage && (
                <div className="px-5 py-5 bg-rose-500/10 border border-rose-500/30 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-400" aria-hidden="true" />
                    <span className="text-rose-300 font-bold text-sm uppercase tracking-wide">Erreur</span>
                  </div>
                  <p className="text-rose-300/80 text-xs mt-3 leading-relaxed">{errorMessage}</p>
                </div>
              )}
            </div>
          </section>

          {/* Export */}
          <section className="glass-panel rounded-[2.5rem] p-8 relative overflow-hidden">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.5em] mb-8 flex items-center gap-3 text-slate-400 italic">
              <Eye className="w-5 h-5 text-cyan-500" aria-hidden="true" /> Aperçu &amp; export
            </h3>

            <button
              type="button"
              onClick={handlePreview}
              disabled={isRendering}
              className="sc-btn-primary w-full py-5 mb-4"
              style={{
                background: 'linear-gradient(135deg, #8b5cf6, #db2777)',
                borderColor: 'rgba(168,85,247,0.5)',
                boxShadow: '0 12px 40px rgba(168,85,247,0.3)',
              }}
            >
              {isRendering ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : (
                <Eye className="w-5 h-5" aria-hidden="true" />
              )}
              <span className="uppercase tracking-wide text-base font-black">Prévisualiser</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="sc-btn-primary w-full py-6"
            >
              {isExporting ? (
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-5 h-5" aria-hidden="true" />
              )}
              <span className="uppercase tracking-wide text-base font-black">
                {isExporting ? 'Génération…' : 'Télécharger ZIP'}
              </span>
            </button>

            <div className="mt-8 text-center">
              <div className="text-[8px] font-bold uppercase text-cyan-500/50 tracking-[0.5em] mb-2">
                Star Code Engine
              </div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Développé par Astarté
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div
            role="status"
            className={`px-5 py-4 rounded-2xl border shadow-2xl backdrop-blur-xl flex items-center gap-3 text-sm font-semibold ${
              notification.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                : notification.type === 'warning'
                ? 'bg-amber-950/90 border-amber-500/40 text-amber-200'
                : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
            }`}
          >
            <span>{notification.text}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Fermer la notification"
              className="ml-2 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Fenêtre de prévisualisation */}
      {preview && (
        <PreviewModal
          title={siteConfig.projectName || siteConfig.title}
          html={preview.html}
          url={preview.url}
          device={previewDevice}
          onDeviceChange={setPreviewDevice}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
};
