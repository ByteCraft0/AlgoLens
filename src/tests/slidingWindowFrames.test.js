import { describe, expect, it } from 'vitest';
import { slidingWindows } from '../algorithms/slidingWindow/catalogue.js';
import { loadWindowAdapter } from '../algorithms/slidingWindow/adapter.js';
import { validateFrameSemantics } from '../engine/frameValidator.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

// Hand-checkable operation totals exclude initialization and completion.
const expectedOperations = [10, 8, 12, 16, 21, 20, 25, 18, 18, 21, 20, 49, 33, 14, 14];

describe('Sliding window playback', () => {
  it.each(slidingWindows.map((entry, index) => [entry.id, expectedOperations[index]]))(
    '%s preserves deterministic, reversible snapshots and its default operation count',
    async (id, operations) => {
      const adapter = await loadWindowAdapter(id);
      const engine = new VisualizationEngine();
      try {
        expect(engine.loadAdapter(adapter).success).toBe(true);
        const frames = engine.frames;
        expect(validateFrameSemantics(frames)).toEqual({ valid: true, errors: [] });
        expect(frames).toHaveLength(operations + 2);
        const final = frames.at(-1);
        expect(Object.values(final.stats.custom).reduce((a, b) => a + b, 0)).toBe(operations);
        for (const frame of frames) {
          expect(Object.isFrozen(frame.metadata.panel)).toBe(true);
          expect(frame.metadata.end - frame.metadata.start).toBe(frame.metadata.panel.length);
        }
        engine.goToStep(frames.length - 1);
        engine.prevStep();
        expect(engine.getState().currentFrame).toBe(frames.at(-2));
        engine.nextStep();
        expect(engine.getState().currentFrame).toBe(final);
        expect(engine.loadAdapter(adapter).success).toBe(true);
        expect(engine.frames).toEqual(frames);
      } finally { engine.destroy(); }
    }
  );

  it('keeps equal maxima in index order, then expires and removes dominated candidates', async () => {
    const adapter = await loadWindowAdapter('sliding-window-maximum');
    const frames = adapter.generateFrames([[3, 3, 1, 4], 3]);
    const queue = frames.filter(f => f.explanation === 'queue insertion').map(f => f.metadata.indices);
    expect(queue).toEqual([[0], [0, 1], [0, 1, 2], [3]]);
    expect(frames.at(-1).stats.custom).toMatchObject({ 'queue expiration': 1, 'dominated candidate': 2 });
  });

  it('records overlapping matches and validates each replacement witness', async () => {
    const matches = await loadWindowAdapter('find-all-anagrams');
    expect(matches.generateFrames(['aaaa', 'aa']).filter(f => f.explanation === 'match').map(f => f.metadata.start))
      .toEqual([0, 1, 2]);
    const replace = await loadWindowAdapter('longest-repeating-character-replacement');
    for (const frame of replace.generateFrames(['AABABBA', 1]).filter(f => f.explanation === 'best window')) {
      const text = frame.state.slice(frame.metadata.start, frame.metadata.end);
      expect([...text].some(char => [...text].filter(c => c !== char).length <= 1)).toBe(true);
    }
  });
});
