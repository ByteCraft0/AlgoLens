/**
 * @file experimentWorker.js
 * Dedicated Web Worker for P06 Race & Stress-Test Arena.
 * Runs race benchmarks and stress-test sweeps off the main UI thread.
 */

import { runAlgorithmRace } from './raceEngine.js';
import { runStressTest } from './stressTestEngine.js';

const cancelledJobs = new Set();

self.addEventListener('message', async (event) => {
  const msg = event?.data;
  if (!msg || typeof msg !== 'object' || !msg.jobId) return;

  if (msg.type === 'cancel') {
    cancelledJobs.add(msg.jobId);
    if (cancelledJobs.size > 128) {
      const oldest = cancelledJobs.values().next().value;
      cancelledJobs.delete(oldest);
    }
    return;
  }

  const { jobId, type, payload } = msg;
  const controller = {
    get aborted() {
      return cancelledJobs.has(jobId);
    },
  };

  try {
    if (type === 'run-race') {
      const result = await runAlgorithmRace({ ...payload, signal: controller });
      if (cancelledJobs.has(jobId)) {
        self.postMessage({ jobId, type: 'cancelled' });
        return;
      }
      self.postMessage({ jobId, type: 'result', payload: result });
      return;
    }

    if (type === 'run-stress-test') {
      const result = runStressTest({
        ...payload,
        signal: controller,
        onProgress: (progress) => {
          self.postMessage({ jobId, type: 'progress', payload: progress });
        },
      });
      if (cancelledJobs.has(jobId)) {
        self.postMessage({ jobId, type: 'cancelled' });
        return;
      }
      self.postMessage({ jobId, type: 'result', payload: result });
      return;
    }

    self.postMessage({ jobId, type: 'error', error: `Unsupported experiment task: ${String(type)}` });
  } catch (err) {
    if (cancelledJobs.has(jobId)) {
      self.postMessage({ jobId, type: 'cancelled' });
      return;
    }
    self.postMessage({
      jobId,
      type: 'error',
      error: err instanceof Error ? err.message : 'Experiment worker execution failed.',
    });
  }
});
