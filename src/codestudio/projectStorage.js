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
  bottomCollapsed: false,
  bottomMaximized: false,
});

const EXTENSION_TO_LANGUAGE = {
  js: 'js-subset',
  mjs: 'js-subset',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  hh: 'cpp',
  hxx: 'cpp',
  py: 'python',
  java: 'java',
};

const HEADER_EXTENSIONS = new Set(['h', 'hpp', 'hh', 'hxx']);

export function getFilenameExtension(filename) {
  const name = String(filename || '').trim();
  const dotIdx = name.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === name.length - 1) return '';
  return name.slice(dotIdx + 1).toLowerCase();
}

export function isHeaderFilename(filename) {
  return HEADER_EXTENSIONS.has(getFilenameExtension(filename));
}

export function hasKnownLanguageExtension(filename) {
  const ext = getFilenameExtension(filename);
  return Boolean(ext && Object.prototype.hasOwnProperty.call(EXTENSION_TO_LANGUAGE, ext));
}

export function inferLanguageFromFilename(filename) {
  const ext = getFilenameExtension(filename);
  return Object.hasOwn(EXTENSION_TO_LANGUAGE, ext)
    ? EXTENSION_TO_LANGUAGE[ext]
    : 'js-subset';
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
    ? [...new Set(
      proj.openFileIds.filter(id =>
        files.some(f => f.id === id)
      )
    )]
    : [activeFileId];

  if (!openFileIds.includes(activeFileId)) {
    openFileIds.push(activeFileId);
  }

  const firstExecutable = files.find((f) => !isHeaderFilename(f.name) && hasKnownLanguageExtension(f.name)) || files.find((f) => !isHeaderFilename(f.name)) || null;
  const entryFileId =
    proj.entryFileId && files.some((f) => f.id === proj.entryFileId && !isHeaderFilename(f.name))
      ? proj.entryFileId
      : firstExecutable?.id || null;

  const testCases = Array.isArray(proj.testCases)
    ? proj.testCases
        .slice(0, 50)
        .filter((tc) => tc && typeof tc === 'object')
        .map((tc, tIdx) => ({
          id: typeof tc.id === 'string' && tc.id ? tc.id : `tc-${Date.now()}-${tIdx}`,
          name: String(tc.name || `Test ${tIdx + 1}`).slice(0, 80),
          stdin: String(tc.stdin ?? '').slice(0, PROJECT_LIMITS.MAX_INPUT_SIZE),
          expectedOutput: String(tc.expectedOutput ?? '').slice(0, PROJECT_LIMITS.MAX_FILE_CONTENT),
          comparisonMode: ['exact', 'trim-trailing', 'normalize-whitespace', 'numeric-tolerance'].includes(tc.comparisonMode)
            ? tc.comparisonMode
            : 'trim-trailing',
          tolerance: typeof tc.tolerance === 'number' && Number.isFinite(tc.tolerance) ? Math.max(0, tc.tolerance) : 1e-6,
          selected: tc.selected !== false,
        }))
    : [];

  return {
    version: PROJECT_VERSION,
    id: typeof proj.id === 'string' && proj.id ? proj.id : `proj-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(proj.name || 'Untitled Project').trim().slice(0, PROJECT_LIMITS.MAX_PROJECT_NAME) || 'Untitled Project',
    rawInput: String(proj.rawInput ?? '').slice(0, PROJECT_LIMITS.MAX_INPUT_SIZE),
    files,
    activeFileId,
    entryFileId,
    openFileIds,
    testCases,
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
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: false, error: 'Browser storage is unavailable in this environment.' };
  }
  try {
    const bounded = list.slice(0, PROJECT_LIMITS.MAX_PROJECTS);
    window.localStorage.setItem(getAccountScopedStorageKey(PROJECTS_BASE_KEY), JSON.stringify(bounded));
    return { ok: true, error: null };
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' ||
      err?.code === 22 ||
      String(err?.message || '').toLowerCase().includes('quota');
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded. Export your project to avoid losing changes.'
        : 'Unable to save project to browser storage.',
    };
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
    try {
      const corrupted = window.localStorage.getItem(key);
      if (corrupted) {
        window.localStorage.setItem(`${key}::corrupted_backup`, corrupted.slice(0, 65536));
      }
    } catch {
      // Ignore backup failure
    }
    const fallback = [buildStarterProject()];
    writeProjectsRaw(fallback);
    return fallback;
  }
}

function validateProjectForSave(project) {
  if (
    !project ||
    typeof project !== 'object' ||
    Array.isArray(project) ||
    !Array.isArray(project.files) ||
    project.files.length === 0
  ) {
    return 'Project data is invalid.';
  }

  if (project.files.length > PROJECT_LIMITS.MAX_FILES_PER_PROJECT) {
    return 'Project exceeds the file count limit.';
  }

  if (
    String(project.rawInput ?? '').length >
    PROJECT_LIMITS.MAX_INPUT_SIZE
  ) {
    return 'Project input exceeds the storage limit. Export your unsaved project before reducing its size.';
  }

  const fileIds = new Set();
  const fileNames = new Set();

  for (const file of project.files) {
    if (
      !file ||
      typeof file !== 'object' ||
      Array.isArray(file) ||
      typeof file.id !== 'string' ||
      !file.id ||
      typeof file.name !== 'string' ||
      !file.name.trim() ||
      typeof file.content !== 'string'
    ) {
      return 'Project contains an invalid source file.';
    }

    if (fileIds.has(file.id)) {
      return 'Project contains duplicate file identifiers.';
    }

    fileIds.add(file.id);

    const nameKey = sanitizeFileName(file.name).toLowerCase();

    if (fileNames.has(nameKey)) {
      return 'Project contains duplicate filenames.';
    }

    fileNames.add(nameKey);

    if (
      file.content.length > PROJECT_LIMITS.MAX_FILE_CONTENT ||
      String(file.reference?.originalSource ?? '').length >
        PROJECT_LIMITS.MAX_FILE_CONTENT
    ) {
      return `Source content exceeds the storage limit: ${file.name}. Export your unsaved project before reducing its size.`;
    }
  }

  if (
    project.testCases !== undefined &&
    !Array.isArray(project.testCases)
  ) {
    return 'Project contains an invalid test case inventory.';
  }

  const tests = project.testCases || [];

  if (tests.length > 50) {
    return 'Project exceeds the 50-test-case limit.';
  }

  const testIds = new Set();

  for (const tc of tests) {
    if (
      !tc ||
      typeof tc !== 'object' ||
      Array.isArray(tc)
    ) {
      return 'Project contains an invalid test case.';
    }

    if (typeof tc.id === 'string' && tc.id) {
      if (testIds.has(tc.id)) {
        return 'Project contains duplicate test case identifiers.';
      }

      testIds.add(tc.id);
    }

    if (
      String(tc.stdin ?? '').length >
        PROJECT_LIMITS.MAX_INPUT_SIZE ||
      String(tc.expectedOutput ?? '').length >
        PROJECT_LIMITS.MAX_FILE_CONTENT
    ) {
      return 'Test case content exceeds the storage limit.';
    }
  }

  return null;
}

export function saveProjectWithStatus(project) {
  const validationError = validateProjectForSave(project);

  if (validationError) {
    return {
      ok: false,
      projects: listProjects(),
      error: validationError,
    };
  }

  const sanitized = sanitizeProject({
    ...project,
    updatedAt: new Date().toISOString(),
  });
  if (!sanitized) {
    return { ok: false, projects: listProjects(), error: 'Project data is invalid.' };
  }
  const existing = listProjects();
  const alreadyExists = existing.some((p) => p.id === sanitized.id);

  if (!alreadyExists && existing.length >= PROJECT_LIMITS.MAX_PROJECTS) {
    return {
      ok: false,
      projects: existing,
      error: `Project limit reached (${PROJECT_LIMITS.MAX_PROJECTS}). Export or delete a project before creating another.`,
    };
  }

  const next = [sanitized, ...existing.filter((p) => p.id !== sanitized.id)];
  const writeRes = writeProjectsRaw(next);
  return {
    ok: writeRes.ok,
    projects: next,
    error: writeRes.error,
  };
}

export function saveProject(project) {
  return saveProjectWithStatus(project).projects;
}

export function createProject({
  name = 'New Project',
  rawInput = '',
  files = null,
  testCases = [],
} = {}) {
  const created = sanitizeProject({
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    rawInput,
    testCases,
    files: files || [
      {
        id: `file-${Date.now()}`,
        name: 'main.js',
        language: 'js-subset',
        content: '// Educational JS Subset\nconst nums = INPUT || [5, 2, 9, 1];\nconsole.log("Input:", nums);\n',
      },
    ],
  });
  const result = saveProjectWithStatus(created);
  return {
    ...result,
    project: result.ok ? created : null,
  };
}

export function renameProject(projectId, newName) {
  const existing = listProjects();
  const target = existing.find((p) => p.id === projectId);
  if (!target) return existing;
  const safeName = String(newName || '').trim().slice(0, PROJECT_LIMITS.MAX_PROJECT_NAME);
  if (!safeName) return existing;
  return saveProject({ ...target, name: safeName });
}

export function deleteProjectWithStatus(projectId) {
  const existing = listProjects();

  if (!existing.some(p => p.id === projectId)) {
    return {
      ok: false,
      projects: existing,
      error: 'Project not found.',
    };
  }

  const remaining = existing.filter(p => p.id !== projectId);
  const next = remaining.length > 0
    ? remaining
    : [buildStarterProject()];

  const result = writeProjectsRaw(next);

  return {
    ok: result.ok,
    projects: result.ok ? next : existing,
    error: result.error,
  };
}

export function deleteProject(projectId) {
  return deleteProjectWithStatus(projectId).projects;
}

function appendFilenameSuffix(name, suffix) {
  const dotIdx = name.lastIndexOf('.');
  const extension = dotIdx > 0 ? name.slice(dotIdx) : '';
  const stem = dotIdx > 0 ? name.slice(0, dotIdx) : name;

  if (extension.length + suffix.length >= PROJECT_LIMITS.MAX_FILE_NAME) {
    return `${name.slice(
      0,
      PROJECT_LIMITS.MAX_FILE_NAME - suffix.length
    )}${suffix}`;
  }

  const available =
    PROJECT_LIMITS.MAX_FILE_NAME -
    extension.length -
    suffix.length;

  return `${stem.slice(0, available)}${suffix}${extension}`;
}

export function createFileInProject(project, { name, language, content = '', reference = null } = {}) {
  if (!project || project.files.length >= PROJECT_LIMITS.MAX_FILES_PER_PROJECT) {
    return { error: `Maximum ${PROJECT_LIMITS.MAX_FILES_PER_PROJECT} files per project reached.`, project };
  }
  const baseName = sanitizeFileName(name || `untitled${getExtensionForLanguage(language || 'js-subset')}`);
  let finalName = baseName;
  let counter = 1;
  while (project.files.some((f) => f.name.toLowerCase() === finalName.toLowerCase())) {
    finalName = appendFilenameSuffix(
      baseName,
      `_${counter}`
    );
    counter += 1;
  }

  const resolvedLanguage = hasKnownLanguageExtension(finalName)
    ? inferLanguageFromFilename(finalName)
    : language || 'js-subset';

  const newFile = sanitizeFile({
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: finalName,
    language: resolvedLanguage,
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

export function renameFileInProjectWithStatus(project, fileId, nextName) {
  if (!project) return { ok: false, project, error: 'No active project.' };
  const safeName = sanitizeFileName(nextName, '');
  if (!safeName) {
    return { ok: false, project, error: 'Filename cannot be empty.' };
  }
  const duplicate = project.files.some(
    (f) => f.id !== fileId && f.name.toLowerCase() === safeName.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, project, error: `A file named "${safeName}" already exists in this project.` };
  }

  let updatedFile = null;
  const updatedProject = {
    ...project,
    files: project.files.map((f) => {
      if (f.id !== fileId) return f;
      const nextLanguage = hasKnownLanguageExtension(safeName)
        ? inferLanguageFromFilename(safeName)
        : f.language || 'js-subset';
      updatedFile = {
        ...f,
        name: safeName,
        language: nextLanguage,
        updatedAt: new Date().toISOString(),
      };
      return updatedFile;
    }),
    updatedAt: new Date().toISOString(),
  };

  if (!updatedFile) {
    return {
      ok: false,
      project,
      file: null,
      error: 'File not found.',
    };
  }

  if (
    updatedProject.entryFileId === fileId &&
    isHeaderFilename(updatedFile.name)
  ) {
    updatedProject.entryFileId =
      updatedProject.files.find(f =>
        !isHeaderFilename(f.name)
      )?.id || null;
  }

  return {
    ok: true,
    project: updatedProject,
    file: updatedFile,
    error: null,
  };
}

export function renameFileInProject(project, fileId, nextName) {
  return renameFileInProjectWithStatus(project, fileId, nextName).project;
}

export function duplicateFileInProject(project, fileId) {
  if (!project) return { error: 'No project selected.', project };
  const sourceFile = project.files.find((f) => f.id === fileId);
  if (!sourceFile) return { error: 'File not found.', project };
  const copyName = appendFilenameSuffix(
    sourceFile.name,
    '_copy'
  );

  return createFileInProject(project, {
    name: copyName,
    language: sourceFile.language,
    content: sourceFile.content,
    reference: sourceFile.reference,
  });
}

export function deleteFileInProject(project, fileId) {
  if (
    !project ||
    project.files.length <= 1 ||
    !project.files.some(f => f.id === fileId)
  ) return project;

  const nextFiles = project.files.filter(f => f.id !== fileId);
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
    entryFileId:
      nextFiles.some(f =>
        f.id === project.entryFileId &&
        !isHeaderFilename(f.name)
      )
        ? project.entryFileId
        : nextFiles.find(f => !isHeaderFilename(f.name))?.id || null,
    openFileIds: [...new Set([...nextOpen, nextActive])],
    updatedAt: new Date().toISOString(),
  };
}

export function exportProjectBundle(project) {
  if (!project || !Array.isArray(project.files)) {
    throw new Error('Cannot export invalid project data.');
  }

  const exportedProject = {
    version: PROJECT_VERSION,
    id: project.id,
    name: project.name,
    rawInput: project.rawInput ?? '',
    activeFileId: project.activeFileId,
    entryFileId: project.entryFileId ?? null,
    openFileIds: [...(project.openFileIds || [])],
    migratedFromDraft: Boolean(project.migratedFromDraft),
    localOnly: true,
    updatedAt: project.updatedAt,
    files: project.files.map(file => ({
      id: file.id,
      name: file.name,
      language: file.language,
      content: file.content,
      updatedAt: file.updatedAt,
      reference: file.reference
        ? {
          algorithmId: file.reference.algorithmId,
          language: file.reference.language,
          title: file.reference.title,
          originalSource: file.reference.originalSource,
          kind: file.reference.kind,
        }
        : null,
    })),
    testCases: (project.testCases || []).map(tc => ({
      id: tc.id,
      name: tc.name,
      stdin: tc.stdin,
      expectedOutput: tc.expectedOutput,
      comparisonMode: tc.comparisonMode,
      tolerance: tc.tolerance,
      selected: tc.selected,
    })),
  };

  const validationError = validateProjectForSave(project);

  return JSON.stringify(
    {
      algolensStudioExport: 1,
      exportedAt: new Date().toISOString(),
      ...(validationError
        ? {
          recoveryExport: true,
          importWarning:
            'This export preserves unsaved data that exceeds normal project validation limits. Correct the indicated issue before importing.',
          validationError,
        }
        : {}),
      project: exportedProject,
    },
    null,
    2
  );
}

export const MAX_PROJECT_IMPORT_BYTES = 16 * 1024 * 1024;

function validateImportedProject(candidate) {
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    Array.isArray(candidate) ||
    !Array.isArray(candidate.files)
  ) {
    throw new Error(
      'Invalid project bundle structure: missing files array.'
    );
  }

  if (
    candidate.files.length === 0 ||
    candidate.files.length > PROJECT_LIMITS.MAX_FILES_PER_PROJECT
  ) {
    throw new Error('Invalid imported project file count.');
  }

  const names = new Set();
  const ids = new Set();

  for (const file of candidate.files) {
    if (
      !file ||
      typeof file !== 'object' ||
      Array.isArray(file) ||
      typeof file.name !== 'string' ||
      !file.name.trim() ||
      typeof file.content !== 'string'
    ) {
      throw new Error('Invalid imported source file.');
    }

    if (
      file.name.length > PROJECT_LIMITS.MAX_FILE_NAME ||
      sanitizeFileName(file.name) !== file.name ||
      [...file.name].some(char => { const code = char.charCodeAt(0); return code <= 31 || code === 127; }) ||
      file.name === '.' ||
      file.name === '..'
    ) {
      throw new Error(`Invalid imported filename: ${file.name}`);
    }

    const nameKey = file.name.toLowerCase();

    if (names.has(nameKey)) {
      throw new Error(`Duplicate imported filename: ${file.name}`);
    }

    names.add(nameKey);

    if (typeof file.id === 'string' && file.id) {
      if (ids.has(file.id)) {
        throw new Error('Duplicate imported file ID.');
      }

      ids.add(file.id);
    }

    if (
      file.content.length > PROJECT_LIMITS.MAX_FILE_CONTENT ||
      (
        typeof file.reference?.originalSource === 'string' &&
        file.reference.originalSource.length >
          PROJECT_LIMITS.MAX_FILE_CONTENT
      )
    ) {
      throw new Error(
        `Imported source exceeds the file content limit: ${file.name}`
      );
    }
  }

  if (
    typeof candidate.rawInput === 'string' &&
    candidate.rawInput.length > PROJECT_LIMITS.MAX_INPUT_SIZE
  ) {
    throw new Error('Imported input exceeds the input limit.');
  }

  if (
    candidate.testCases !== undefined &&
    !Array.isArray(candidate.testCases)
  ) {
    throw new Error('Invalid imported test case inventory.');
  }

  const testCases = candidate.testCases || [];

  if (testCases.length > 50) {
    throw new Error('Imported project exceeds the 50-test-case limit.');
  }

  const testIds = new Set();

  for (const tc of testCases) {
    if (
      !tc ||
      typeof tc !== 'object' ||
      Array.isArray(tc)
    ) {
      throw new Error('Invalid imported test case.');
    }

    if (typeof tc.id === 'string' && tc.id) {
      if (testIds.has(tc.id)) {
        throw new Error('Duplicate imported test case ID.');
      }

      testIds.add(tc.id);
    }

    if (
      String(tc.stdin ?? '').length >
        PROJECT_LIMITS.MAX_INPUT_SIZE ||
      String(tc.expectedOutput ?? '').length >
        PROJECT_LIMITS.MAX_FILE_CONTENT
    ) {
      throw new Error('Imported test case exceeds content limits.');
    }
  }
}

export function importProjectBundle(rawJson) {
  const text = String(rawJson || '');

  if (
    new TextEncoder().encode(text).byteLength >
      MAX_PROJECT_IMPORT_BYTES
  ) {
    throw new Error('Project import exceeds the 16 MiB size limit.');
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON file. Could not parse project bundle.');
  }
  const candidate = parsed?.project && typeof parsed.project === 'object' ? parsed.project : parsed;
  validateImportedProject(candidate);
  const imported = sanitizeProject({
    ...candidate,
    id: `proj-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(candidate.name || 'Imported Project'),
  });
  const result = saveProjectWithStatus(imported);
  if (!result.ok) {
    throw new Error(result.error || 'Unable to save imported project.');
  }
  return { project: imported, projects: result.projects };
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
      bottomHeight: Math.min(560, Math.max(120, Number(parsed.bottomHeight) || DEFAULT_STUDIO_PREFS.bottomHeight)),
      bottomCollapsed: Boolean(parsed.bottomCollapsed),
      bottomMaximized: Boolean(parsed.bottomMaximized),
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

export function resolveProjectEntrypoint(project, activeFile = null) {
  if (!project || !Array.isArray(project.files) || project.files.length === 0) {
    return { entryFile: null, valid: false, reason: 'Project has no files.' };
  }
  const byId = project.entryFileId
    ? project.files.find((f) => f.id === project.entryFileId)
    : null;
  if (byId && !isHeaderFilename(byId.name)) {
    return { entryFile: byId, valid: true, reason: null };
  }
  const matchingActive = activeFile
    ? project.files.find(f => f.id === activeFile.id)
    : null;

  if (matchingActive && !isHeaderFilename(matchingActive.name)) {
    return {
      entryFile: matchingActive,
      valid: true,
      reason: null,
    };
  }
  const fallback = project.files.find((f) => !isHeaderFilename(f.name));
  if (fallback) {
    return { entryFile: fallback, valid: true, reason: null };
  }
  return {
    entryFile: null,
    valid: false,
    reason: 'No executable source file found. Header files (.h/.hpp) cannot be executed standalone.',
  };
}

export function setProjectEntrypoint(project, fileId) {
  if (!project) return project;
  const target = project.files?.find((f) => f.id === fileId);
  if (!target || isHeaderFilename(target.name)) {
    return project;
  }
  return {
    ...project,
    entryFileId: target.id,
    updatedAt: new Date().toISOString(),
  };
}

export function clearAllProjects() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountScopedStorageKey(PROJECTS_BASE_KEY));
  } catch {
    // Ignore
  }
}
