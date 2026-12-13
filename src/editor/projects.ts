/* Projets enregistrés localement — cf. cahier des charges §2 « Mes projets »
   et §3 (sauvegarde automatique : recharger ne fait rien perdre). */

import { ProjectMeta, SiteConfig } from '../types';

const INDEX_KEY = 'starcode_projects';

export function projectId(projectName: string): string {
  return (projectName || 'projet').toUpperCase().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_-]/g, '') || 'PROJET';
}

function projectKey(id: string): string {
  return `starcode_project_${id}`;
}

export function listProjects(): ProjectMeta[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as ProjectMeta[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveIndex(list: ProjectMeta[]): void {
  localStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

/** Enregistre le projet et met à jour l'index « Mes projets ». */
export function saveProject(config: SiteConfig): ProjectMeta {
  const id = projectId(config.projectName);
  const meta: ProjectMeta = {
    id,
    title: config.title || id,
    template: config.template,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(projectKey(id), JSON.stringify(config));
  const others = listProjects().filter(p => p.id !== id);
  saveIndex([meta, ...others]);
  return meta;
}

export function loadProject(id: string): SiteConfig | null {
  try {
    const raw = localStorage.getItem(projectKey(id));
    return raw ? (JSON.parse(raw) as SiteConfig) : null;
  } catch {
    return null;
  }
}

export function deleteProject(id: string): void {
  localStorage.removeItem(projectKey(id));
  saveIndex(listProjects().filter(p => p.id !== id));
}

export function duplicateProject(id: string): ProjectMeta | null {
  const config = loadProject(id);
  if (!config) return null;
  const copy: SiteConfig = {
    ...config,
    projectName: `${config.projectName || 'PROJET'}_COPIE`,
    status: 'draft',
    publishedUrl: undefined,
  };
  return saveProject(copy);
}

export function renameProject(oldId: string, newProjectName: string): ProjectMeta | null {
  const config = loadProject(oldId);
  if (!config) return null;
  const newId = projectId(newProjectName);
  if (!newId || newId === oldId) return null;
  const renamed: SiteConfig = { ...config, projectName: newProjectName };
  const meta = saveProject(renamed);
  deleteProject(oldId);
  return meta;
}
