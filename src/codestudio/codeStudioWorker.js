/**
 * @file codeStudioWorker.js
 * Isolated Web Worker executing the P07 bounded AST interpreter.
 * Never exposes host application modules, Supabase, or DOM.
 */

import { executeEducationalProgram } from './interpreter/interpreter.js';
import { CODE_STUDIO_LIMITS } from './interpreter/limits.js';

self.addEventListener('message', (event) => {
  const msg = event?.data;
  if (!msg || typeof msg !== 'object' || typeof msg.jobId !== 'string' || !/^[-\w]{1,128}$/.test(msg.jobId)) return;
  if (typeof msg.source !== 'string' || msg.source.length > CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH ||
      typeof msg.rawInput !== 'string' || msg.rawInput.length > CODE_STUDIO_LIMITS.MAX_INPUT_SIZE) {
    self.postMessage({ jobId: msg.jobId, type: 'error', error: 'Invalid or oversized JavaScript subset request.' });
    return;
  }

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
