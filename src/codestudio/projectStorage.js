/**
 * @file projectStorage.js
 * Account-scoped, local-only multi-file project & preferences persistence for P07.1 Developer Studio.
 * Safely migrates legacy v1 Code Studio drafts, enforces bounded inventory/size,
 * and recovers cleanly from malformed storage or imports.
 */

import { getAccountScopedStorageKey } from '../services/storageService.js';
import { CODE_STUDIO_LIMITS } from './interpreter/limits.js';
import { listCodeDrafts } from './draftStorage.js';
import { CODE_STUDIO_EXAMPLES } from './examples.js';

const PROJECTS_BASE_KEY = 'algolens_p07_projects_v2';
const PREFS_BASE_KEY = 'algolens_p07_studio_prefs_v1';
const PROJECT_VERSION = 2;

export const PROJECT_LIMITS = Object.freeze({
  MAX_PROJECTS: 15,
  MAX_FILES_PER_PROJECT: 20,
  MAX_FILE_CONTENT: CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH,
  MAX_INPUT_SIZE: CODE_STUDIO_LIMITS.MAX_INPUT_SIZE,
  MAX_PROJECT_NAME: 80,
  MAX_FILE_NAME: 64,
});

export const DEFAULT_STUDIO_PREFS = Object.freeze({
  fontSize: 13,
  editorTheme: 'auto', // 'auto' | 'algolens-dark' | 'algolens-light'
  minimap: false,
  wordWrap: 'off', // 'on' | 'off'
  mascotAnimations: true,
  explorerWidth: 228,
  inspectorWidth: 276,
  bottomHeight: 190,
});

const EXTENSION_TO_LANGUAGE = {
  js: 'js-subset',
  mjs: 'js-subset',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  py: 'python',
  java: 'java',
};

export function inferLanguageFromFilename(filename) {
  const ext = String(filename || '').split('.').pop()?.toLowerCase();
  return EXTENSION_TO_LANGUAGE[ext] || 'js-subset';
}

export function getExtensionForLanguage(language) {
  switch (language) {
    case 'c':
      return '.c';
    case 'cpp':
      return '.cpp';
    case 'python':
      return '.py';
    case 'java':
      return '.java';
    default:
      return '.js';
  }
}

function sanitizeFileName(name, fallback = 'main.js') {
  const cleaned = String(name || '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()
    .slice(0, PROJECT_LIMITS.MAX_FILE_NAME);
  return cleaned || fallback;
}

function sanitizeFile(file, idx = 0) {
  if (!file || typeof file !== 'object') return null;
  const name = sanitizeFileName(file.name, `file-${idx + 1}.js`);
  const language =
    typeof file.language === 'string' && ['js-subset', 'c', 'cpp', 'python', 'java'].includes(file.language)
      ? file.language
      : inferLanguageFromFilename(name);
  const content = String(file.content ?? '').slice(0, PROJECT_LIMITS.MAX_FILE_CONTENT);
  const reference =
    file.reference && typeof file.reference === 'object'
      ? {
          algorithmId: String(file.reference.algorithmId || ''),
          language: String(file.reference.language || language),
          title: String(file.reference.title || name).slice(0, 100),
          originalSource: String(file.reference.originalSource || '').slice(0, PROJECT_LIMITS.MAX_FILE_CONTENT),
          kind: file.reference.kind === 'challenge' ? 'challenge' : 'curriculum',
        }
      : null;

  return {
    id: typeof file.id === 'string' && file.id ? file.id : `file-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    language,
    content,
    reference,
    updatedAt: typeof file.updatedAt === 'string' ? file.updatedAt : new Date().toISOString(),
  };
}

function sanitizeProject(proj, idx = 0) {
  if (!proj || typeof proj !== 'object') return null;
  const rawFiles = Array.isArray(proj.files) ? proj.files : [];
  const files = rawFiles
    .slice(0, PROJECT_LIMITS.MAX_FILES_PER_PROJECT)
    .map((f, fIdx) => sanitizeFile(f, fIdx))
    .filter(Boolean);

  if (files.length === 0) {
    files.push(
      sanitizeFile({
        id: 'main-js',
        name: 'main.js',
        language: 'js-subset',
        content: '// New file\nconsole.log("Hello AlgoLens");',
      })
    );
  }

  const activeFileId = files.some((f) => f.id === proj.activeFileId) ? proj.activeFileId : files[0].id;
  const openFileIds = Array.isArray(proj.openFileIds)
    ? proj.openFileIds.filter((id) => files.some((f) => f.id === id))
    : [activeFileId];

  if (openFileIds.length === 0) {
    openFileIds.push(activeFileId);
  }

  return {
    version: PROJECT_VERSION,
    id: typeof proj.id === 'string' && proj.id ? proj.id : `proj-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(proj.name || 'Untitled Project').trim().slice(0, PROJECT_LIMITS.MAX_PROJECT_NAME) || 'Untitled Project',
    rawInput: String(proj.rawInput ?? '').slice(0, PROJECT_LIMITS.MAX_INPUT_SIZE),
    files,
    activeFileId,
    openFileIds,
    migratedFromDraft: Boolean(proj.migratedFromDraft),
    localOnly: true,
    updatedAt: typeof proj.updatedAt === 'string' ? proj.updatedAt : new Date().toISOString(),
  };
}

function buildStarterProject() {
  const ex = CODE_STUDIO_EXAMPLES[0];
  return sanitizeProject({
    id: 'starter-workspace',
    name: 'Starter Workspace',
    rawInput: ex.rawInput,
    files: [
      {
        id: 'file-linear-search',
        name: 'linear_search.js',
        language: 'js-subset',
        content: ex.source,
        reference: {
          algorithmId: 'linear-search',
          language: 'javascript',
          title: ex.title,
          originalSource: ex.source,
          kind: 'curriculum',
        },
      },
      {
        id: 'file-notes',
        name: 'scratchpad.js',
        language: 'js-subset',
        content: '// Scratchpad for custom algorithm experiments\nconst arr = INPUT || [3, 1, 4, 1, 5];\nconsole.log("Items:", arr);\n',
      },
    ],
    activeFileId: 'file-linear-search',
    openFileIds: ['file-linear-search', 'file-notes'],
  });
}

function migrateLegacyDrafts() {
  const drafts = listCodeDrafts();
  if (!Array.isArray(drafts) || drafts.length === 0) return [];
  return drafts.slice(0, PROJECT_LIMITS.MAX_PROJECTS - 1).map((d, idx) =>
    sanitizeProject({
      id: `migrated-${d.id}`,
      name: `${d.title} (Migrated)`,
      rawInput: d.rawInput || '',
      migratedFromDraft: true,
      updatedAt: d.updatedAt || new Date().toISOString(),
      files: [
        {
          id: `file-${d.id}`,
          name: 'main.js',
          language: 'js-subset',
          content: d.source || '',
          updatedAt: d.updatedAt || new Date().toISOString(),
        },
      ],
    }, idx)
  ).filter(Boolean);
}

function writeProjectsRaw(list) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const bounded = list.slice(0, PROJECT_LIMITS.MAX_PROJECTS);
    window.localStorage.setItem(getAccountScopedStorageKey(PROJECTS_BASE_KEY), JSON.stringify(bounded));
  } catch {
    // Ignore storage quota errors
  }
}

export function listProjects() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [buildStarterProject()];
  }
  const key = getAccountScopedStorageKey(PROJECTS_BASE_KEY);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const migrated = migrateLegacyDrafts();
      const initial = migrated.length > 0 ? [buildStarterProject(), ...migrated] : [buildStarterProject()];
      writeProjectsRaw(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const fallback = [buildStarterProject()];
      writeProjectsRaw(fallback);
      return fallback;
    }
    const cleaned = parsed.slice(0, PROJECT_LIMITS.MAX_PROJECTS).map((p, i) => sanitizeProject(p, i)).filter(Boolean);
    if (cleaned.length === 0) {
      const fallback = [buildStarterProject()];
      writeProjectsRaw(fallback);
      return fallback;
    }
    return cleaned;
  } catch {
    const fallback = [buildStarterProject()];
    writeProjectsRaw(fallback);
    return fallback;
  }
}

export function saveProject(project) {
  const sanitized = sanitizeProject({ ...project, updatedAt: new Date().toISOString() });
  if (!sanitized) return listProjects();
  const existing = listProjects();
  const next = [sanitized, ...existing.filter((p) => p.id !== sanitized.id)].slice(0, PROJECT_LIMITS.MAX_PROJECTS);
  writeProjectsRaw(next);
  return next;
}

export function createProject({ name = 'New Project', rawInput = '', files = null } = {}) {
  const created = sanitizeProject({
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    rawInput,
    files: files || [
      {
        id: `file-${Date.now()}`,
        name: 'main.js',
        language: 'js-subset',
        content: '// Educational JS Subset\nconst nums = INPUT || [5, 2, 9, 1];\nconsole.log("Input:", nums);\n',
      },
    ],
  });
  const next = saveProject(created);
  return { project: created, projects: next };
}

export function renameProject(projectId, newName) {
  const existing = listProjects();
  const target = existing.find((p) => p.id === projectId);
  if (!target) return existing;
  const safeName = String(newName || '').trim().slice(0, PROJECT_LIMITS.MAX_PROJECT_NAME);
  if (!safeName) return existing;
  return saveProject({ ...target, name: safeName });
}

export function deleteProject(projectId) {
  const existing = listProjects();
  const remaining = existing.filter((p) => p.id !== projectId);
  const next = remaining.length > 0 ? remaining : [buildStarterProject()];
  writeProjectsRaw(next);
  return next;
}

export function createFileInProject(project, { name, language, content = '', reference = null } = {}) {
  if (!project || project.files.length >= PROJECT_LIMITS.MAX_FILES_PER_PROJECT) {
    return { error: `Maximum ${PROJECT_LIMITS.MAX_FILES_PER_PROJECT} files per project reached.`, project };
  }
  const baseName = sanitizeFileName(name || `untitled${getExtensionForLanguage(language || 'js-subset')}`);
  let finalName = baseName;
  let counter = 1;
  while (project.files.some((f) => f.name.toLowerCase() === finalName.toLowerCase())) {
    const dotIdx = baseName.lastIndexOf('.');
    finalName =
      dotIdx > 0
        ? `${baseName.slice(0, dotIdx)}_${counter}${baseName.slice(dotIdx)}`
        : `${baseName}_${counter}`;
    counter += 1;
  }

  const newFile = sanitizeFile({
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: finalName,
    language: language || inferLanguageFromFilename(finalName),
    content,
    reference,
  });

  const updated = {
    ...project,
    files: [...project.files, newFile],
    activeFileId: newFile.id,
    openFileIds: [...new Set([...project.openFileIds, newFile.id])],
    updatedAt: new Date().toISOString(),
  };
  return { file: newFile, project: updated, error: null };
}

export function renameFileInProject(project, fileId, nextName) {
  if (!project) return project;
  const safeName = sanitizeFileName(nextName, '');
  if (!safeName) return project;
  const duplicate = project.files.some((f) => f.id !== fileId && f.name.toLowerCase() === safeName.toLowerCase());
  if (duplicate) return project;

  return {
    ...project,
    files: project.files.map((f) =>
      f.id === fileId
        ? {
            ...f,
            name: safeName,
            language: inferLanguageFromFilename(safeName),
            updatedAt: new Date().toISOString(),
          }
        : f
    ),
    updatedAt: new Date().toISOString(),
  };
}

export function duplicateFileInProject(project, fileId) {
  if (!project) return { error: 'No project selected.', project };
  const sourceFile = project.files.find((f) => f.id === fileId);
  if (!sourceFile) return { error: 'File not found.', project };
  const dotIdx = sourceFile.name.lastIndexOf('.');
  const copyName =
    dotIdx > 0
      ? `${sourceFile.name.slice(0, dotIdx)}_copy${sourceFile.name.slice(dotIdx)}`
      : `${sourceFile.name}_copy`;

  return createFileInProject(project, {
    name: copyName,
    language: sourceFile.language,
    content: sourceFile.content,
    reference: sourceFile.reference,
  });
}

export function deleteFileInProject(project, fileId) {
  if (!project || project.files.length <= 1) return project;
  const nextFiles = project.files.filter((f) => f.id !== fileId);
  const nextOpen = project.openFileIds.filter((id) => id !== fileId);
  const nextActive =
    project.activeFileId === fileId
      ? nextOpen[0] || nextFiles[0].id
      : project.activeFileId;
  if (nextOpen.length === 0 && nextFiles[0]) {
    nextOpen.push(nextFiles[0].id);
  }
  return {
    ...project,
    files: nextFiles,
    activeFileId: nextActive,
    openFileIds: nextOpen,
    updatedAt: new Date().toISOString(),
  };
}

export function exportProjectBundle(project) {
  return JSON.stringify(
    {
      algolensStudioExport: 1,
      exportedAt: new Date().toISOString(),
      project: sanitizeProject(project),
    },
    null,
    2
  );
}

export function importProjectBundle(rawJson) {
  let parsed;
  try {
    parsed = JSON.parse(String(rawJson || ''));
  } catch {
    throw new Error('Invalid JSON file. Could not parse project bundle.');
  }
  const candidate = parsed?.project && typeof parsed.project === 'object' ? parsed.project : parsed;
  if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.files)) {
    throw new Error('Invalid project bundle structure: missing files array.');
  }
  const imported = sanitizeProject({
    ...candidate,
    id: `proj-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${String(candidate.name || 'Imported Project').slice(0, 68)}`,
  });
  const projects = saveProject(imported);
  return { project: imported, projects };
}

export function getStudioPrefs() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_STUDIO_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(getAccountScopedStorageKey(PREFS_BASE_KEY));
    if (!raw) return { ...DEFAULT_STUDIO_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STUDIO_PREFS };
    return {
      fontSize: Math.min(22, Math.max(11, Number(parsed.fontSize) || DEFAULT_STUDIO_PREFS.fontSize)),
      editorTheme: ['auto', 'algolens-dark', 'algolens-light', 'vs-dark', 'light'].includes(parsed.editorTheme)
        ? parsed.editorTheme
        : DEFAULT_STUDIO_PREFS.editorTheme,
      minimap: Boolean(parsed.minimap),
      wordWrap: parsed.wordWrap === 'on' ? 'on' : 'off',
      mascotAnimations: parsed.mascotAnimations !== false,
      explorerWidth: Math.min(360, Math.max(180, Number(parsed.explorerWidth) || DEFAULT_STUDIO_PREFS.explorerWidth)),
      inspectorWidth: Math.min(380, Math.max(220, Number(parsed.inspectorWidth) || DEFAULT_STUDIO_PREFS.inspectorWidth)),
      bottomHeight: Math.min(420, Math.max(120, Number(parsed.bottomHeight) || DEFAULT_STUDIO_PREFS.bottomHeight)),
    };
  } catch {
    return { ...DEFAULT_STUDIO_PREFS };
  }
}

export function saveStudioPrefs(updates) {
  const next = { ...getStudioPrefs(), ...updates };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(getAccountScopedStorageKey(PREFS_BASE_KEY), JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function clearAllProjects() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountScopedStorageKey(PROJECTS_BASE_KEY));
  } catch {
    // Ignore
  }
}
