import { executeEducationalJava } from '../java/javaInterpreter.js';

self.onmessage = (event) => {
  const data = event.data || {};
  if (data.type !== 'run') return;

  try {
    const result = executeEducationalJava({
      source: data.source,
      sourceFiles: data.sourceFiles,
      entryFile: data.entryFile,
      stdin: data.stdin || '',
      args: Array.isArray(data.args) ? data.args : [],
      timeoutMs: data.timeoutMs,
      maxInstructions: data.maxInstructions,
      maxOutputChars: data.maxOutputChars,
    });

    self.postMessage({
      type: 'java-result',
      requestId: data.requestId,
      ...result,
    });
  } catch (err) {
    self.postMessage({
      type: 'java-result',
      requestId: data.requestId,
      ok: false,
      stdout: '',
      stderr: err instanceof Error ? err.message : 'Educational Java worker failed.',
      error: err instanceof Error ? err.message : 'Educational Java worker failed.',
      exitCode: 1,
      instructionsExecuted: 0,
      executionDurationMs: 0,
    });
  }
};
