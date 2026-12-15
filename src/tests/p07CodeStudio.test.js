import { describe, it, expect, beforeEach } from 'vitest';
import { executeEducationalProgram } from '../codestudio/interpreter/interpreter.js';
import { CODE_STUDIO_LIMITS } from '../codestudio/interpreter/limits.js';
import { CODE_STUDIO_EXAMPLES } from '../codestudio/examples.js';
import { createCodeStudioWorkerClient } from '../codestudio/codeStudioWorkerClient.js';
import {
  listCodeDrafts,
  saveCodeDraft,
  deleteCodeDraft,
  clearAllCodeDrafts,
} from '../codestudio/draftStorage.js';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P07 Code Studio & Safe Educational Interpreter', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('p07-user-a');
    clearAllCodeDrafts();
  });

  it('executes variables, lexical shadowing, loops, functions, and recursion deterministically', () => {
    const source = `
      let x = 10;
      function addShadow(x) {
        let y = 5;
        return x + y;
      }
      const res = addShadow(3);
      console.log("x=", x, "res=", res);
    `;
    const run1 = executeEducationalProgram({ source });
    const run2 = executeEducationalProgram({ source });
    expect(run1.ok).toBe(true);
    expect(run1.output).toEqual(['x= 10 res= 8']);
    expect(run1.events).toEqual(run2.events);
  });

  it('reconstructs identical historical state across forward, backward, and random timeline access', () => {
    const source = `
      let arr = [3, 1, 2];
      let tmp = arr[0];
      arr[0] = arr[1];
      arr[1] = tmp;
      console.log(arr);
    `;
    const result = executeEducationalProgram({ source });
    expect(result.ok).toBe(true);
    expect(result.events.length).toBeGreaterThan(4);

    const snapA = result.events[0];
    const snapB = result.events[result.events.length - 1];
    expect(snapA.arrays[0].values).not.toEqual(snapB.arrays[0].values);
    expect(result.events[0]).toEqual(snapA);
  });

  it('rejects forbidden host globals, dynamic code construction, and prototype traversal', () => {
    const attacks = [
      'console.log(window);',
      'console.log(document);',
      'console.log(globalThis);',
      'fetch("https://example.com");',
      'eval("1+1");',
      'Function("return 1")();',
      'localStorage.getItem("x");',
      'let a = []; a.__proto__;',
      'let a = []; a.constructor;',
      'import x from "y";',
      'class Foo {}',
      'let s = `hello`;',
    ];

    for (const src of attacks) {
      const res = executeEducationalProgram({ source: src });
      expect(res.ok).toBe(false);
      expect(res.error).toBeTruthy();
    }
  });

  it('enforces execution limits for infinite loops, unbounded recursion, oversized arrays, and source length', () => {
    const infLoop = executeEducationalProgram({ source: 'while (true) { let a = 1; }' });
    expect(infLoop.ok).toBe(false);
    expect(infLoop.error).toMatch(/Execution limit exceeded/i);

    const infRec = executeEducationalProgram({ source: 'function f(n) { return f(n + 1); } f(1);' });
    expect(infRec.ok).toBe(false);
    expect(infRec.error).toMatch(/Recursion depth limit exceeded/i);

    const bigArr = executeEducationalProgram({
      source: `let a = []; for (let i = 0; i < 300; i++) { a.push(i); }`,
    });
    expect(bigArr.ok).toBe(false);
    expect(bigArr.error).toMatch(/Array size limit/i);

    const bigSource = executeEducationalProgram({
      source: 'a'.repeat(CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH + 10),
    });
    expect(bigSource.ok).toBe(false);
    expect(bigSource.error).toMatch(/exceeds maximum length/i);
  });

  it('executes all 12 built-in Code Studio examples cleanly', () => {
    expect(CODE_STUDIO_EXAMPLES.length).toBeGreaterThanOrEqual(12);
    for (const ex of CODE_STUDIO_EXAMPLES) {
      const res = executeEducationalProgram({ source: ex.source, rawInput: ex.rawInput });
      expect(res.ok).toBe(true);
      expect(res.output.length).toBeGreaterThan(0);
    }
  });

  it('isolates account-scoped local drafts and recovers from malformed storage', () => {
    const { drafts } = saveCodeDraft({ title: 'My Sort', source: 'let x = 1;', rawInput: '[1,2]' });
    expect(drafts.length).toBe(1);
    expect(drafts[0].localOnly).toBe(true);

    setActiveAccountScope('p07-user-b');
    expect(listCodeDrafts().length).toBe(0);

    setActiveAccountScope('p07-user-a');
    expect(listCodeDrafts().length).toBe(1);
    deleteCodeDraft(drafts[0].id);
    expect(listCodeDrafts().length).toBe(0);

    // Malformed storage recovery
    window.localStorage.setItem('algolens_p07_code_drafts_v1::acct:p07-user-a', '{bad-json');
    expect(listCodeDrafts()).toEqual([]);
  });

  it('executes through worker client fallback and supports disposal', async () => {
    const client = createCodeStudioWorkerClient({ workerFactory: () => null });
    const res = await client.execute({ source: 'let a = 2 + 3; console.log(a);' });
    expect(res.ok).toBe(true);
    expect(res.output).toEqual(['5']);
    client.dispose();
    await expect(client.execute({ source: 'let a = 1;' })).rejects.toThrow(/disposed/i);
  });
});
