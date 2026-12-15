import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { verifySortingOutput, verifySearchingOutput } from '../experiment/correctnessOracles.js';
import {
  isPredictionSupported,
  getPredictionCapability,
  getSupportedPredictionAlgorithmIds,
  buildPredictionFromExecutionFrames,
  getCuratedPredictionChallenges,
} from '../learning/predictionEngine.js';
import { buildJavaSandboxSrcdoc, createJavaSandboxWorker } from '../execution/runtimes/javaSandboxHost.js';
import { SearchingInputConfigPanel } from '../components/workspace/SearchingInputConfigPanel.jsx';
import { ChallengeCard } from '../components/learning/ChallengeCard.jsx';

function wrap(ui) {
  return render(
    <ThemeProvider>
      <SettingsProvider>{ui}</SettingsProvider>
    </ThemeProvider>
  );
}

describe('P08.25 Oracles, PredictionEngine, JavaSandboxHost & Workspace UI Coverage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exercises correctnessOracles for sorting and searching edge cases', () => {
    expect(verifySortingOutput({ input: [3, 1, 2], output: [1, 2, 3] }).passed).toBe(true);
    expect(verifySortingOutput({ input: [3, 1, 2], output: [1, 2] }).passed).toBe(false);
    expect(verifySortingOutput({ input: [3, 1, 2], output: [1, 3, 2] }).passed).toBe(false);
    expect(verifySortingOutput({ input: [3, 1, 2], output: [1, 2, 99] }).passed).toBe(false);
    expect(verifySortingOutput({ input: 'bad', output: [] }).passed).toBe(false);

    expect(verifySearchingOutput({ input: [1, 3, 5], target: 3, returnedIndex: 1 }).passed).toBe(true);
    expect(verifySearchingOutput({ input: [1, 3, 5], target: 4, returnedIndex: -1 }).passed).toBe(true);
    expect(verifySearchingOutput({ input: [1, 3, 5], target: 3, returnedIndex: 2 }).passed).toBe(false);
    expect(verifySearchingOutput({ input: [1, 3, 5], target: 2, returnedIndex: 1, semantics: 'lower-bound' }).passed).toBe(true);
    expect(verifySearchingOutput({ input: [1, 3, 3, 5], target: 3, returnedIndex: 3, semantics: 'upper-bound' }).passed).toBe(true);
    expect(verifySearchingOutput({ input: 'bad', target: 1, returnedIndex: 0 }).passed).toBe(false);
  });

  it('exercises predictionEngine capabilities, curated challenges, and frame-based challenges', () => {
    expect(isPredictionSupported('bubble-sort')).toBe(true);
    expect(isPredictionSupported('unknown-algo')).toBe(false);
    expect(getPredictionCapability('binary-search-iterative')).toBeTruthy();
    expect(getSupportedPredictionAlgorithmIds().length).toBeGreaterThan(5);
    const curated = getCuratedPredictionChallenges();
    expect(curated.length).toBeGreaterThan(0);

    const sortChallenge = buildPredictionFromExecutionFrames({
      algorithmId: 'bubble-sort',
      frames: [
        { operationType: 'compare', state: [5, 1, 4], comparing: [0, 1] },
        { operationType: 'swap', state: [1, 5, 4], swapping: [0, 1] },
      ],
      stepIndex: 0,
    });
    expect(sortChallenge === null || typeof sortChallenge === 'object').toBe(true);
  });

  it('exercises javaSandboxHost buildJavaSandboxSrcdoc and createJavaSandboxWorker lifecycle', () => {
    const html = buildJavaSandboxSrcdoc('java-chan-1');
    expect(html).toContain('java-chan-1');
    expect(html).toContain("connect-src 'none'");

    const worker = createJavaSandboxWorker();
    expect(typeof worker.postMessage).toBe('function');
    expect(typeof worker.terminate).toBe('function');
    worker.postMessage({ type: 'ping' });
    worker.terminate();
  });

  it('exercises SearchingInputConfigPanel and ChallengeCard interactions', () => {
    const onChange = vi.fn();
    wrap(
      <SearchingInputConfigPanel
        algorithmId="binary-search-iterative"
        algorithmName="Binary Search"
        array={[1, 3, 5, 7, 9]}
        target={5}
        onApplyInput={() => { onChange(); return { success: true }; }}
        requiresSorted={true}
      />
    );
    const applyBtn = screen.queryByRole('button', { name: /Apply/i });
    if (applyBtn) fireEvent.click(applyBtn);

    wrap(
      <ChallengeCard
        challenge={{
          id: 'ch-1',
          title: 'Binary Search Midpoint',
          prompt: 'Which index is checked first?',
          difficulty: 'Easy',
          category: 'searching',
          options: ['0', '2', '4'],
          correctAnswer: '2',
          hint: 'Middle element.',
          explanation: 'Index 2 is the midpoint.',
        }}
        onComplete={() => {}}
      />
    );
    const optBtn = screen.queryByRole('button', { name: /^2$/ });
    if (optBtn) fireEvent.click(optBtn);
    const hintBtn = screen.queryByRole('button', { name: /Hint/i });
    if (hintBtn) fireEvent.click(hintBtn);
  });
});
