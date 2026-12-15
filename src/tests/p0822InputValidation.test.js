import { describe, it, expect } from 'vitest';
import { createExecutionRequest, validateSourceFilename } from '../execution/executionContract.js';

describe('P08.22 Compiler Input & Project Validation', () => {
  it('rejects flag-prefixed filenames and path traversal', () => {
    expect(validateSourceFilename('-O3.c').valid).toBe(false);
    expect(validateSourceFilename('--help.c').valid).toBe(false);
    expect(validateSourceFilename('../main.c').valid).toBe(false);
    expect(validateSourceFilename('.hidden.c').valid).toBe(false);
    expect(validateSourceFilename('main.c').valid).toBe(true);
  });

  it('rejects duplicate filenames (case-insensitive) and mismatched extensions', () => {
    expect(() =>
      createExecutionRequest({
        languageId: 'c',
        sourceFiles: [
          { name: 'main.c', content: 'int main(){return 0;}' },
          { name: 'Main.c', content: 'int main(){return 0;}' },
        ],
        entryFile: 'main.c',
      })
    ).toThrow(/Duplicate source filename/);

    expect(() =>
      createExecutionRequest({
        languageId: 'c',
        sourceFiles: [{ name: 'main.py', content: 'print(1)' }],
        entryFile: 'main.py',
      })
    ).toThrow(/Unsupported file extension/);
  });

  it('rejects multi-file projects for single-file-only js-subset and invalid requestId', () => {
    expect(() =>
      createExecutionRequest({
        languageId: 'js-subset',
        sourceFiles: [
          { name: 'main.js', content: 'let x = 1;' },
          { name: 'helper.js', content: 'let y = 2;' },
        ],
        entryFile: 'main.js',
      })
    ).toThrow(/single-file execution only/);

    expect(() =>
      createExecutionRequest({
        requestId: 'bad id with spaces!',
        languageId: 'js-subset',
        source: 'let x = 1;',
      })
    ).toThrow(/Invalid requestId/);
  });

  it('rejects arbitrary compiler flags in runtimeConfig', () => {
    expect(() =>
      createExecutionRequest({
        languageId: 'c',
        source: 'int main(){return 0;}',
        runtimeConfig: { compilerFlags: ['-fsomething'] },
      })
    ).toThrow(/Unsupported runtime configuration/);
  });
});
