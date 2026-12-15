import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { canFormatLanguage, formatCodeLocally } from '../codestudio/formatter.js';
import { createRevision, listRevisions, VERSION_HISTORY_LIMITS } from '../codestudio/versionHistory.js';
import { extractLocalSymbols, registerEnhancedIntellisense } from '../codestudio/intellisenseProvider.js';

describe('P08.24 Code Studio & Experiment Worker Coverage', () => {
  const origSelf = globalThis.self;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.resetModules();
  });

  afterEach(() => {
    globalThis.self = origSelf;
    vi.restoreAllMocks();
  });

  it('exercises formatter.js across C/C++/Java/JS and Python unsupported', () => {
    expect(canFormatLanguage('c')).toBe(true);
    expect(canFormatLanguage('python')).toBe(false);

    const py = formatCodeLocally('def f():\n  return 1\n', 'python');
    expect(py.supported).toBe(false);

    const unknown = formatCodeLocally('x', 'rust');
    expect(unknown.supported).toBe(false);

    const empty = formatCodeLocally('   ', 'c');
    expect(empty.supported).toBe(true);
    expect(empty.changed).toBe(false);

    const cCode = [
      '#include <stdio.h>',
      'int main() {',
      '/* block {',
      'comment */',
      'printf("{hello}");',
      'if (1) {',
      'return 0;',
      '}',
      '}',
    ].join('\n');
    const formatted = formatCodeLocally(cCode, 'c', { indentSize: 4 });
    expect(formatted.supported).toBe(true);
    expect(formatted.formatted).toContain('    printf("{hello}");');
    expect(formatted.formatted).toContain('        return 0;');
  });

  it('exercises versionHistory.js createRevision, deduplication, listing, and retention', () => {
    expect(createRevision({ projectId: '', fileId: 'f1', content: 'x' }).ok).toBe(false);

    const r1 = createRevision({
      projectId: 'p1',
      fileId: 'f1',
      filename: 'main.js',
      language: 'js-subset',
      content: 'const a = 1;',
      kind: 'auto',
    });
    expect(r1.ok).toBe(true);

    // Identical consecutive auto-checkpoint deduplicates
    const rDup = createRevision({
      projectId: 'p1',
      fileId: 'f1',
      filename: 'main.js',
      language: 'js-subset',
      content: 'const a = 1;',
      kind: 'auto',
    });
    expect(rDup.ok).toBe(true);
    expect(listRevisions('p1', 'f1').length).toBe(1);

    for (let i = 0; i < VERSION_HISTORY_LIMITS.MAX_REVISIONS_PER_PROJECT + 5; i++) {
      createRevision({
        projectId: 'p1',
        fileId: 'f2',
        filename: 'other.js',
        language: 'js-subset',
        content: `const x = ${i};`,
        kind: 'manual',
        label: `v${i}`,
      });
    }
    expect(listRevisions('p1').length).toBeLessThanOrEqual(VERSION_HISTORY_LIMITS.MAX_REVISIONS_PER_PROJECT);
  });

  it('exercises intellisenseProvider.js symbol extraction and Monaco provider registration', () => {
    const syms = extractLocalSymbols('function binarySearch(arr, target) {}\nconst maxVal = 10;', 'javascript');
    expect(syms).toContain('binarySearch');

    const providers = [];
    const mockMonaco = {
      languages: {
        CompletionItemKind: { Snippet: 1, Function: 2, Keyword: 3, Variable: 4 },
        CompletionItemInsertTextRule: { InsertAsSnippet: 4 },
        registerCompletionItemProvider: (lang, prov) => providers.push({ kind: 'completion', lang, prov }),
        registerSignatureHelpProvider: (lang, prov) => providers.push({ kind: 'signature', lang, prov }),
      },
    };
    const disposable = registerEnhancedIntellisense(mockMonaco);
    expect(providers.length).toBeGreaterThanOrEqual(5);

    const model = {
      getWordUntilPosition: () => ({ startColumn: 1, endColumn: 3 }),
      getValue: () => 'function helper() {}\n',
      getLineContent: () => 'Math.max(1, ',
    };
    for (const p of providers) {
      if (p.kind === 'completion') {
        const res = p.prov.provideCompletionItems(model, { lineNumber: 1, column: 3 });
        expect(Array.isArray(res.suggestions)).toBe(true);
      } else if (p.kind === 'signature') {
        const sig = p.prov.provideSignatureHelp(model, { lineNumber: 1, column: 13 });
        expect(sig === null || typeof sig === 'object').toBe(true);
      }
    }
    disposable?.dispose?.();
  });

  it('exercises experimentWorker.js race, stress-test, cancel, and unsupported tasks', async () => {
    const listeners = [];
    const posted = [];
    globalThis.self = {
      addEventListener: (ev, fn) => { if (ev === 'message') listeners.push(fn); },
      postMessage: (msg) => posted.push(msg),
    };
    await import('../experiment/experimentWorker.js');
    const handler = listeners[0];
    expect(typeof handler).toBe('function');

    await handler({ data: null });
    await handler({ data: { jobId: 'j-bad', type: 'unknown-type' } });
    expect(posted.at(-1)).toMatchObject({ jobId: 'j-bad', type: 'error' });

    await handler({ data: { jobId: 'j-cancel', type: 'cancel' } });
    await handler({
      data: {
        jobId: 'j-cancel',
        type: 'run-race',
        payload: { algorithmIds: ['bubble-sort'], input: [3, 1, 2] },
      },
    });
    expect(posted.at(-1)).toMatchObject({ jobId: 'j-cancel', type: 'cancelled' });

    await handler({
      data: {
        jobId: 'j-race',
        type: 'run-race',
        payload: { algorithmIds: ['bubble-sort', 'merge-sort'], input: [5, 2, 4, 1, 3] },
      },
    });
    expect(posted.at(-1)).toMatchObject({ jobId: 'j-race', type: 'result' });
  });
});
