import { PROJECT_LIMITS } from '../codestudio/projectStorage.js';

function isRecord(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  );
}

function validId(value) {
  return typeof value === 'string' && value.length > 0;
}

function fail(error) {
  return {
    ok: false,
    project: null,
    error,
  };
}

export function prepareRecoveredProject(
  snapshot,
  originalProject = null,
  { projectId } = {}
) {
  if (
    !isRecord(snapshot) ||
    !validId(snapshot.projectId) ||
    !validId(projectId) ||
    projectId === snapshot.projectId ||
    !Array.isArray(snapshot.files) ||
    snapshot.files.length === 0
  ) {
    return fail('Invalid recovery snapshot.');
  }

  const fileIds = new Set();
  const files = [];

  const originalFiles = Array.isArray(originalProject?.files) &&
    originalProject.id === snapshot.projectId
    ? originalProject.files
    : [];

  for (const file of snapshot.files) {
    if (
      !isRecord(file) ||
      !validId(file.id) ||
      typeof file.name !== 'string' ||
      typeof file.content !== 'string' ||
      fileIds.has(file.id)
    ) {
      return fail('Recovery snapshot contains invalid files.');
    }

    fileIds.add(file.id);

    const previous = originalFiles.find(
      item => item.id === file.id
    );

    const reference = Object.hasOwn(file, 'reference')
      ? file.reference
      : previous?.reference;

    files.push({
      id: file.id,
      name: file.name,
      language: typeof file.language === 'string'
        ? file.language
        : previous?.language || 'js-subset',
      content: file.content,
      updatedAt: file.updatedAt ||
        snapshot.updatedAt ||
        snapshot.snapshotAt,
      reference: isRecord(reference)
        ? {
          algorithmId: reference.algorithmId,
          language: reference.language,
          title: reference.title,
          originalSource: reference.originalSource,
          kind: reference.kind,
        }
        : null,
    });
  }

  const matchingOriginal =
    originalProject?.id === snapshot.projectId
      ? originalProject
      : null;

  const activeCandidate =
    snapshot.activeFileId ||
    matchingOriginal?.activeFileId;

  const activeFileId = fileIds.has(activeCandidate)
    ? activeCandidate
    : files[0].id;

  const entryCandidate =
    snapshot.entryFileId ??
    matchingOriginal?.entryFileId ??
    null;

  const isHeader = file =>
    /\.(h|hpp|hh|hxx)$/i.test(file.name);

  const entryFileId = files.some(file =>
    file.id === entryCandidate && !isHeader(file)
  )
    ? entryCandidate
    : files.find(file => !isHeader(file))?.id || null;

  const tabs = Array.isArray(snapshot.openFileIds)
    ? snapshot.openFileIds
    : matchingOriginal?.openFileIds || [];

  const openFileIds = [...new Set([
    ...tabs.filter(id => fileIds.has(id)),
    activeFileId,
  ])];

  const testCases = Array.isArray(snapshot.testCases)
    ? snapshot.testCases
    : matchingOriginal?.testCases || [];

  if (testCases.some(tc => !isRecord(tc))) {
    return fail('Recovery snapshot contains invalid test cases.');
  }

  const suffix = ' (Recovered)';

  const name = String(
    snapshot.name || 'Recovered Project'
  ).slice(
    0,
    PROJECT_LIMITS.MAX_PROJECT_NAME - suffix.length
  ) + suffix;

  const project = {
    version: snapshot.version ??
      matchingOriginal?.version ??
      2,
    id: projectId,
    name,
    rawInput: snapshot.rawInput ??
      matchingOriginal?.rawInput ??
      '',
    activeFileId,
    entryFileId,
    openFileIds,
    migratedFromDraft: Boolean(
      snapshot.migratedFromDraft ??
      matchingOriginal?.migratedFromDraft
    ),
    localOnly: true,
    updatedAt: new Date().toISOString(),
    files,
    testCases: testCases.map(tc => ({
      id: tc.id,
      name: tc.name,
      stdin: tc.stdin,
      expectedOutput: tc.expectedOutput,
      comparisonMode: tc.comparisonMode,
      tolerance: tc.tolerance,
      selected: tc.selected,
    })),
  };

  return {
    ok: true,
    project,
    error: null,
  };
}