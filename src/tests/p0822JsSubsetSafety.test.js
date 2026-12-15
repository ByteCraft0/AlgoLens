import { describe, it, expect } from 'vitest';
import { executeEducationalProgram } from '../codestudio/interpreter/interpreter.js';
import { createCodeStudioWorkerClient } from '../codestudio/codeStudioWorkerClient.js';

describe('P08.22 JavaScript Educational Subset Safety & Formatting', () => {
  it('handles cyclic arrays safely without stack overflow', () => {
    const res = executeEducationalProgram({
      source: 'let a = [1]; a.push(a); console.log(a);',
    });
    expect(res.ok).toBe(true);
    expect(res.output[0]).toContain('[Circular]');
  });

  it('bounds empty while/for loops with instruction accounting', () => {
    const res = executeEducationalProgram({
      source: 'while (true) {}',
    });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Execution limit exceeded/);
  });

  it('fails closed in codeStudioWorkerClient when allowMainThreadFallback is false and Worker is unavailable', async () => {
    const client = createCodeStudioWorkerClient({
      workerFactory: () => null,
      allowMainThreadFallback: false,
    });
    await expect(client.execute({ source: 'let x = 1;' })).rejects.toThrow(/Web Worker isolation/);
    client.dispose();
  });
});
