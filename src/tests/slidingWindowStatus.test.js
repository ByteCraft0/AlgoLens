import { describe, expect, it } from 'vitest';
import { slidingWindows } from '../algorithms/slidingWindow/catalogue.js';
import { loadWindowAdapter } from '../algorithms/slidingWindow/adapter.js';

const allowedStatuses = new Set([
  'building',
  'ready',
  'valid',
  'invalid',
  'matched',
  'not-matched',
  'completed'
]);

describe('Sliding Window status semantics', () => {
  it.each(slidingWindows.map(entry => [entry.id]))(
    '%s generates recognized statuses and completes correctly',
    async (id) => {
      const adapter = await loadWindowAdapter(id);
      const frames = adapter.generateFrames(adapter.defaultInput);

      const statuses = frames.map(
        frame => frame.metadata.panel.status
      );

      console.log(id, {
        statuses: [...new Set(statuses)],
        first: statuses[0],
        last: statuses.at(-1),
        finalExplanation: frames.at(-1).explanation
      });

      expect(statuses.every(
        status => allowedStatuses.has(status)
      )).toBe(true);

      expect(statuses.at(-1)).toBe('completed');
    }
  );

  it('distinguishes building and ready fixed-size windows', async () => {
    const adapter = await loadWindowAdapter(
      'maximum-sum-subarray-k'
    );

    const frames = adapter.generateFrames([[3, 1, 4, 2], 3]);

    expect(frames.some(
      frame => frame.metadata.panel.status === 'building'
    )).toBe(true);

    expect(frames.some(
      frame => frame.metadata.panel.status === 'ready'
    )).toBe(true);

    for (const frame of frames) {
      const { start, end, panel } = frame.metadata;

      if (panel.status === 'building') {
        expect(end - start).toBeLessThan(3);
      }

      if (panel.status === 'ready') {
        expect(end - start).toBe(3);
      }
    }
  });

  it('distinguishes matching and non-matching patterns', async () => {
    const adapter = await loadWindowAdapter(
      'find-all-anagrams'
    );

    const frames = adapter.generateFrames(['abxaba', 'ab']);

    const statuses = frames.map(
      frame => frame.metadata.panel.status
    );

    expect(statuses).toContain('building');
    expect(statuses).toContain('matched');
    expect(statuses).toContain('not-matched');

    for (const frame of frames) {
      if (frame.metadata.panel.status === 'matched') {
        const { start, end } = frame.metadata;
        const window = frame.state.slice(start, end);

        expect([...window].sort().join('')).toBe('ab');
      }
    }
  });
});