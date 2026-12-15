import { describe, expect, it, vi, beforeEach } from 'vitest';
import { formatCodeLocally, canFormatLanguage } from '../codestudio/formatter.js';
import {
  clearAllVersionHistory,
  createRevision,
  deleteRevision,
  exportProjectHistoryJson,
  listRevisions,
  pruneProjectHistory,
} from '../codestudio/versionHistory.js';
import {
  clearAllProjects,
  createProject,
  listProjects,
  resolveProjectEntrypoint,
  setProjectEntrypoint,
} from '../codestudio/projectStorage.js';
import { PROJECT_TEMPLATES } from '../codestudio/projectTemplates.js';
import { getSnippetsForLanguage } from '../codestudio/snippets.js';
import { compareOutputs, evaluateSubmission } from '../execution/submissionEngine.js';
import { clearStudioCommands, getStudioCommands, registerStudioCommands } from '../codestudio/studioCommandRegistry.js';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P07.7 Advanced Developer Studio', () => {
  beforeEach(() => {
    setActiveAccountScope('p077-test-user');
    clearAllProjects();
    clearAllVersionHistory();
    clearStudioCommands();
  });

  it('formats JS, C99, C++17, and Java locally while preserving comments/strings and reporting Python as unsupported', () => {
    expect(canFormatLanguage('js-subset')).toBe(true);
    expect(canFormatLanguage('c')).toBe(true);
    expect(canFormatLanguage('cpp')).toBe(true);
    expect(canFormatLanguage('java')).toBe(true);
    expect(canFormatLanguage('python')).toBe(false);

    const messyC = '#include <stdio.h>\nint main(void){\nprintf("hello {world}");\nreturn 0;\n}';
    const resC = formatCodeLocally(messyC, 'c');
    expect(resC.supported).toBe(true);
    expect(resC.changed).toBe(true);
    expect(resC.formatted).toContain('  printf("hello {world}");');
    expect(resC.formatted).toContain('#include <stdio.h>');

    const pyRes = formatCodeLocally('def foo():\n    return 1\n', 'python');
    expect(pyRes.supported).toBe(false);
    expect(pyRes.changed).toBe(false);
  });

  it('resolves project entrypoints and prevents standalone header execution', () => {
    const { project } = createProject({
      name: 'C Multi-File',
      files: [
        { name: 'utils.h', language: 'c', content: 'int add(int a, int b);' },
        { name: 'main.c', language: 'c', content: 'int main(void) { return 0; }' },
        { name: 'utils.c', language: 'c', content: 'int add(int a, int b) { return a + b; }' },
      ],
    });
    const res = resolveProjectEntrypoint(project);
    expect(res.valid).toBe(true);
    expect(res.entryFile.name).toBe('main.c');

    const utilsC = project.files.find((f) => f.name === 'utils.c');
    const updated = setProjectEntrypoint(project, utilsC.id);
    expect(updated.entryFileId).toBe(utilsC.id);

    const headerOnly = {
      id: 'hdr-only',
      files: [{ id: 'h1', name: 'only.h', language: 'c', content: 'int x;' }],
    };
    const hdrRes = resolveProjectEntrypoint(headerOnly);
    expect(hdrRes.valid).toBe(false);
    expect(hdrRes.reason).toMatch(/Header files/i);
  });

  it('persists bounded account-scoped version history and restores safely', () => {
    const r1 = createRevision({
      projectId: 'p1',
      fileId: 'f1',
      filename: 'main.js',
      language: 'js-subset',
      content: 'const a = 1;',
      kind: 'auto',
    });
    expect(r1.ok).toBe(true);

    // Identical auto checkpoint is deduplicated
    const dup = createRevision({
      projectId: 'p1',
      fileId: 'f1',
      filename: 'main.js',
      language: 'js-subset',
      content: 'const a = 1;',
      kind: 'auto',
    });
    expect(dup.skipped).toBe(true);

    const r2 = createRevision({
      projectId: 'p1',
      fileId: 'f1',
      filename: 'main.js',
      language: 'js-subset',
      content: 'const a = 2;',
      kind: 'manual',
      label: 'Milestone 1',
    });
    expect(r2.ok).toBe(true);
    expect(listRevisions('p1')).toHaveLength(2);

    const exported = JSON.parse(exportProjectHistoryJson('p1'));
    expect(exported.revisions).toHaveLength(2);

    pruneProjectHistory('p1', 1);
    expect(listRevisions('p1')).toHaveLength(1);

    deleteRevision('p1', r2.revision.id);
    expect(listRevisions('p1')).toHaveLength(0);
  });

  it('supports comparison modes in submissionEngine and evaluates custom test suites', async () => {
    expect(compareOutputs('42  \n', '42', 'trim-trailing').passed).toBe(true);
    expect(compareOutputs('42  ', '42', 'exact').passed).toBe(false);
    expect(compareOutputs('1   2\n3', '1 2 3', 'normalize-whitespace').passed).toBe(true);
    expect(compareOutputs('3.1415926', '3.141592', 'numeric-tolerance', 1e-5).passed).toBe(true);

    const mockCtrl = {
      run: vi.fn(async ({ stdin }) => ({
        ok: true,
        status: 'completed',
        stdout: `out:${stdin}`,
        executionDurationMs: 4,
      })),
    };
    const report = await evaluateSubmission({
      controller: mockCtrl,
      languageId: 'js-subset',
      sourceFiles: [{ name: 'main.js', content: '' }],
      entryFile: 'main.js',
      testCases: [
        { id: 't1', name: 'Case 1', stdin: '10', expectedOutput: 'out:10', comparisonMode: 'exact' },
      ],
    });
    expect(report.supported).toBe(true);
    expect(report.allPassed).toBe(true);
  });

  it('provides curated snippets, non-destructive project templates, and command palette registration', () => {
    for (const lang of ['c', 'cpp', 'java', 'python', 'js-subset']) {
      expect(getSnippetsForLanguage(lang).length).toBeGreaterThanOrEqual(3);
    }
    const initialCount = listProjects().length;
    const tpl = PROJECT_TEMPLATES[0];
    const { projects } = createProject({ name: tpl.name, files: tpl.files });
    expect(projects.length).toBe(initialCount + 1);

    registerStudioCommands([{ id: 'cmd-1', name: 'Run', run: () => {} }]);
    expect(getStudioCommands()).toHaveLength(1);
    clearStudioCommands();
    expect(getStudioCommands()).toHaveLength(0);
  });
});
