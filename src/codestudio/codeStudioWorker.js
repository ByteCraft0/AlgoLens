/**
 * @file codeStudioWorker.js
 * Isolated Web Worker executing the P07 bounded AST interpreter.
 * Never exposes host application modules, Supabase, or DOM.
 */

import { executeEducationalProgram } from './interpreter/interpreter.js';

self.addEventListener('message', (event) => {
  const msg = event?.data;
  if (!msg || typeof msg !== 'object' || !msg.jobId) return;

  try {
    const result = executeEducationalProgram({
      source: msg.source,
      rawInput: msg.rawInput,
    });
    self.postMessage({ jobId: msg.jobId, type: 'result', payload: result });
  } catch (err) {
    self.postMessage({
      jobId: msg.jobId,
      type: 'error',
      error: err instanceof Error ? err.message : 'Code Studio execution failed.',
    });
  }
});
