/* App — flux : Accueil → Connexion → Mes projets → Choix du modèle → Éditeur.
   Gère la session locale, la liste « Mes projets » et la restauration d'un projet. */

import React, { useState, useEffect, useRef } from 'react';
import { Landing } from './pages/Landing';
import { Signup } from './pages/Signup';
import { Customization } from './pages/Customization';
import { PolarisAssistant } from './components/PolarisAssistant';
import { GalaxyBackground } from './components/GalaxyBackground';
import { Page, ProjectMeta, SiteConfig, UserData } from './types';
import { deleteProject, duplicateProject, listProjects, loadProject, renameProject, saveProject } from './editor/projects';

const SESSION_KEY = 'star_code_studio_session';

/** Configuration par défaut (base de migration pour les anciens projets). */
export function defaultSiteConfig(): SiteConfig {
  return {
    projectName: '',
    title: 'STAR CODE STUDIO',
    tagline: 'Votre satisfaction, notre priorité',
    description: 'Portail de ressources haute performance.',
    theme: 'neon',
    primaryColor: '#06b6d4',
    fontFamily: 'Outfit',
    textColor: '#FFFFFF',
    animationSpeed: 0.6,
    particleDensity: 120,
    backgroundStyle: 'constellation',
    template: 'standard',
    deploymentType: 'premium',
    registrationUrl: '',
    resourcesUrl: '',
    resources: [],
    services: [],
    testimonials: [],
    stats: [],
    values: [],
    whyChooseUs: [],
    phone: '',
    whatsapp: '',
    address: '',
    schedule: '',
    social: {},
    logoDataUrl: '',
    bgColor: '#020617',
    watermark: 'STAR CODE STUDIO',
  };
}

/** Complète une configuration sauvegardée (ancienne version) avec les champs manquants. */
function normalizeConfig(saved: Partial<SiteConfig>): SiteConfig {
  return {
    ...defaultSiteConfig(),
    ...saved,
    resources: Array.isArray(saved.resources) ? saved.resources : [],
    services: Array.isArray(saved.services) ? saved.services : [],
    testimonials: Array.isArray(saved.testimonials) ? saved.testimonials : [],
    stats: Array.isArray(saved.stats) ? saved.stats : [],
    values: Array.isArray(saved.values) ? saved.values : [],
    whyChooseUs: Array.isArray(saved.whyChooseUs) ? saved.whyChooseUs : [],
  };
}

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const [isChecking, setIsChecking] = useState(true);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(defaultSiteConfig());
  const [projects, setProjects] = useState<ProjectMeta[]>([]);
  const [user, setUser] = useState<UserData | null>(null);
  const pendingProjectId = useRef<string | null>(null);

  useEffect(() => {
    checkExistingUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshProjects = () => setProjects(listProjects());

  const applyProject = (id: string) => {
    const saved = loadProject(id);
    if (saved) {
      setSiteConfig(normalizeConfig(saved));
    }
    setCurrentPage('customization');
  };

  const checkExistingUser = async () => {
    try {
      // Vérification LocalStorage
      const localSession = localStorage.getItem(SESSION_KEY);
      const savedData = localSession ? JSON.parse(localSession) : null;

      if (savedData?.email && savedData?.firstName) {
        const userData: UserData = {
          firstName: savedData.firstName,
          lastName: savedData.lastName || '',
          email: savedData.email,
          country: savedData.country || 'Togo',
          grade: savedData.grade || 'Général',
          ip: savedData.ip || '',
          birthDate: { day: 1, month: 1, year: 2000 },
          userAgent: navigator.userAgent,
        };
        setUser(userData);
        // Restaure le dernier projet ouvert, s'il existe.
        const savedProject = savedData.projectName ? loadProject(savedData.projectName) : null;
        if (savedProject) {
          setSiteConfig(normalizeConfig(savedProject));
        } else if (savedData.projectName) {
          setSiteConfig(prev => ({ ...prev, projectName: savedData.projectName }));
        }
        setCurrentPage('customization');
      }
    } catch {
      // Nouveau créateur ou session invalide : on reste sur la landing.
    } finally {
      // Petite latence pour laisser l'animation briller
      setTimeout(() => setIsChecking(false), 1500);
    }
  };

  const handleSignupSuccess = (userData: UserData) => {
    setUser(userData);
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        email: userData.email,
        ip: userData.ip,
        firstName: userData.firstName,
        lastName: userData.lastName,
        country: userData.country,
        grade: userData.grade,
        projectName: siteConfig.projectName,
      }),
    );
    if (pendingProjectId.current) {
      const id = pendingProjectId.current;
      pendingProjectId.current = null;
      applyProject(id);
      return;
    }
    setCurrentPage('customization');
  };

  /* ---------- Mes projets ---------- */
  const handleOpenProject = (id: string) => {
    if (user) {
      applyProject(id);
    } else {
      pendingProjectId.current = id;
      setCurrentPage('signup');
    }
  };

  const handleDeleteProject = (id: string) => {
    deleteProject(id);
    refreshProjects();
    if (siteConfig.projectName === id) {
      setSiteConfig(prev => ({ ...prev, projectName: '' }));
      setCurrentPage('landing');
    }
  };

  const handleDuplicateProject = (id: string) => {
    duplicateProject(id);
    refreshProjects();
  };

  const handleRenameProject = (id: string) => {
    const next = window.prompt('Nouvel identifiant du projet :', id);
    if (!next) return;
    const clean = next.toUpperCase().replace(/\s/g, '_').replace(/[^A-Za-z0-9_-]/g, '');
    if (!clean) return;
    renameProject(id, clean);
    refreshProjects();
    if (siteConfig.projectName === id) {
      setSiteConfig(prev => ({ ...prev, projectName: clean }));
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <GalaxyBackground theme="neon" speed={0.8} density={150} style="constellation" />
        <div className="text-center space-y-8 relative z-10">
          <div className="relative">
            <div className="w-24 h-24 border-t-2 border-cyan-500 rounded-full animate-spin mx-auto shadow-[0_0_40px_rgba(6,182,212,0.4)]"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-ping"></div>
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-white font-black uppercase tracking-[0.8em] text-xs italic">Star Code Studio</h2>
            <p className="text-cyan-500/40 text-[9px] font-black uppercase tracking-[0.4em] animate-pulse">Reconnaissance du créateur...</p>
          </div>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return (
          <Landing
            siteConfig={siteConfig}
            setSiteConfig={setSiteConfig}
            projects={projects}
            onNavigate={() => {
              refreshProjects();
              setCurrentPage('signup');
            }}
            onOpenProject={handleOpenProject}
            onDeleteProject={handleDeleteProject}
            onDuplicateProject={handleDuplicateProject}
            onRenameProject={handleRenameProject}
          />
        );
      case 'signup':
        return <Signup siteConfig={siteConfig} onSuccess={handleSignupSuccess} onBack={() => setCurrentPage('landing')} />;
      case 'customization':
        return (
          <Customization
            siteConfig={siteConfig}
            setSiteConfig={setSiteConfig}
            user={user}
            onBackToProjects={() => {
              saveProject(siteConfig);
              refreshProjects();
              setCurrentPage('landing');
            }}
          />
        );
      default:
        return (
          <Landing
            siteConfig={siteConfig}
            setSiteConfig={setSiteConfig}
            projects={projects}
            onNavigate={() => setCurrentPage('signup')}
            onOpenProject={handleOpenProject}
            onDeleteProject={handleDeleteProject}
            onDuplicateProject={handleDuplicateProject}
            onRenameProject={handleRenameProject}
          />
        );
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#020617] transition-all duration-1000" style={{ fontFamily: siteConfig.fontFamily, color: siteConfig.textColor }}>
      <GalaxyBackground theme={siteConfig.theme} speed={siteConfig.animationSpeed} density={siteConfig.particleDensity} style={siteConfig.backgroundStyle} />
      <main className="relative z-10">{renderPage()}</main>
      <PolarisAssistant />
    </div>
  );
};

export default App;
