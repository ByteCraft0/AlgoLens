/**
 * @file projectArchive.js
 * Validated versioned project import/export archive service (P07.11).
 * Enforces file count, file size, total archive size, path traversal rejection,
 * and safe metadata parsing. Never executes imported code or imports credentials.
 */

import { validateSourceFilename } from '../execution/executionContract.js';
import { PROJECT_LIMITS } from '../codestudio/projectStorage.js';

export const ARCHIVE_LIMITS = Object.freeze({
  MAX_ARCHIVE_BYTES: 512 * 1024, // 512 KB
  MAX_FILES: PROJECT_LIMITS.MAX_FILES_PER_PROJECT,
  MAX_FILE_BYTES: PROJECT_LIMITS.MAX_FILE_CONTENT,
});

export function exportProjectArchive(project, { includeTestCases = true, revisions = [] } = {}) {
  const payload = {
    algolensProjectArchive: 2,
    exportedAt: new Date().toISOString(),
    project: {
      name: String(project?.name || 'Exported Project').slice(0, PROJECT_LIMITS.MAX_PROJECT_NAME),
      rawInput: String(project?.rawInput || '').slice(0, PROJECT_LIMITS.MAX_INPUT_SIZE),
      entryFileId: project?.entryFileId || null,
      files: (project?.files || []).slice(0, ARCHIVE_LIMITS.MAX_FILES).map((f) => ({
        id: f.id,
        name: f.name,
        language: f.language,
        content: String(f.content || '').slice(0, ARCHIVE_LIMITS.MAX_FILE_BYTES),
      })),
      testCases: includeTestCases ? (project?.testCases || []).slice(0, 50) : [],
    },
    revisions: Array.isArray(revisions) ? revisions.slice(0, 30) : [],
  };
  return JSON.stringify(payload, null, 2);
}

export function validateAndParseProjectArchive(rawJson) {
  const raw = String(rawJson || '');
  if (raw.length > ARCHIVE_LIMITS.MAX_ARCHIVE_BYTES) {
    throw new Error(`Archive exceeds maximum size of ${ARCHIVE_LIMITS.MAX_ARCHIVE_BYTES} bytes.`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid archive JSON.');
  }
  const candidate = parsed?.project && typeof parsed.project === 'object' ? parsed.project : parsed;
  if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.files)) {
    throw new Error('Archive missing required project.files array.');
  }
  if (candidate.files.length === 0 || candidate.files.length > ARCHIVE_LIMITS.MAX_FILES) {
    throw new Error(`Archive must contain between 1 and ${ARCHIVE_LIMITS.MAX_FILES} files.`);
  }

  const seenNames = new Set();
  const validatedFiles = [];
  for (const f of candidate.files) {
    const check = validateSourceFilename(f?.name);
    if (!check.valid) {
      throw new Error(check.reason);
    }
    const lower = check.filename.toLowerCase();
    if (seenNames.has(lower)) {
      throw new Error(`Duplicate filename in archive: "${check.filename}".`);
    }
    seenNames.add(lower);
    const content = String(f?.content ?? '');
    if (content.length > ARCHIVE_LIMITS.MAX_FILE_BYTES) {
      throw new Error(`File "${check.filename}" exceeds max length.`);
    }
    validatedFiles.push({
      id: typeof f.id === 'string' ? f.id : undefined,
      name: check.filename,
      language: typeof f.language === 'string' ? f.language : undefined,
      content,
    });
  }

  return {
    name: String(candidate.name || 'Imported Project').slice(0, PROJECT_LIMITS.MAX_PROJECT_NAME),
    rawInput: String(candidate.rawInput ?? '').slice(0, PROJECT_LIMITS.MAX_INPUT_SIZE),
    files: validatedFiles,
    testCases: Array.isArray(candidate.testCases) ? candidate.testCases.slice(0, 50) : [],
    revisions: Array.isArray(parsed?.revisions) ? parsed.revisions.slice(0, 30) : [],
  };
}
