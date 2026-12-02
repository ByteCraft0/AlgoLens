import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';
import { useVisualizationEngine } from '../hooks/useVisualizationEngine.js';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { selectionSortAdapter } from '../algorithms/sorting/selectionSortAdapter.js';
import { insertionSortAdapter } from '../algorithms/sorting/insertionSortAdapter.js';
import { mergeSortAdapter } from '../algorithms/sorting/mergeSortAdapter.js';
import { quickSortLomutoAdapter } from '../algorithms/sorting/quickSortLomutoAdapter.js';
import { quickSortHoareAdapter } from '../algorithms/sorting/quickSortHoareAdapter.js';

describe('Playback Engine & Controls Integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  describe('VisualizationEngine Playback Mechanics', () => {
    it('automatically advances execution frames on play()', () => {
      const engine = new VisualizationEngine({ baseInterval: 200, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      expect(engine.currentStepIndex).toBe(0);
      expect(engine.isPlaying).toBe(false);

      engine.play();
      expect(engine.isPlaying).toBe(true);

      // Fast-forward 1 step interval (200ms)
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(engine.currentStepIndex).toBe(1);

      // Fast-forward another step interval
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(engine.currentStepIndex).toBe(2);

      engine.destroy();
    });

    it('immediately stops advancement on pause() and resumes from current frame', () => {
      const engine = new VisualizationEngine({ baseInterval: 200, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      engine.play();
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(engine.currentStepIndex).toBe(1);

      engine.pause();
      expect(engine.isPlaying).toBe(false);

      // Advance time while paused: step index must NOT change
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(engine.currentStepIndex).toBe(1);

      // Resume playback: advances from step 1 to 2
      engine.play();
      expect(engine.isPlaying).toBe(true);
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(engine.currentStepIndex).toBe(2);

      engine.destroy();
    });

    it('does not create duplicate timers or race conditions when play() is called repeatedly', () => {
      const engine = new VisualizationEngine({ baseInterval: 200, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      engine.play();
      engine.play();
      engine.play();

      act(() => {
        vi.advanceTimersByTime(200);
      });
      // Exactly one step should have elapsed, not three
      expect(engine.currentStepIndex).toBe(1);

      engine.destroy();
    });

    it('dynamically adapts interval when speed is changed during active playback', () => {
      const engine = new VisualizationEngine({ baseInterval: 800, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      engine.play();
      // At 1x, interval is 800ms
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(engine.currentStepIndex).toBe(0);

      // Change speed to 2x (interval becomes 400ms)
      engine.setSpeed(2);
      expect(engine.speed).toBe(2);
      expect(engine.isPlaying).toBe(true);

      // Now 400ms should trigger step advancement
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(engine.currentStepIndex).toBe(1);

      engine.destroy();
    });

    it('automatically halts playback at the final frame and marks completion', () => {
      const engine = new VisualizationEngine({ baseInterval: 100, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [3, 2, 1]);

      engine.play();

      // Advance through all steps
      act(() => {
        vi.advanceTimersByTime(100 * (engine.frames.length + 5));
      });

      expect(engine.currentStepIndex).toBe(engine.frames.length - 1);
      expect(engine.isPlaying).toBe(false);
      expect(engine.isCompleted).toBe(true);

      engine.destroy();
    });

    it('restarts execution from the beginning when play() is pressed after completion', () => {
      const engine = new VisualizationEngine({ baseInterval: 100, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [3, 2, 1]);

      // Jump directly to the final frame
      engine.goToStep(engine.frames.length - 1);
      expect(engine.isCompleted).toBe(true);
      expect(engine.currentStepIndex).toBe(engine.frames.length - 1);

      // Pressing play() from completed state restarts at step 0
      engine.play();
      expect(engine.currentStepIndex).toBe(0);
      expect(engine.isCompleted).toBe(false);
      expect(engine.isPlaying).toBe(true);

      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(engine.currentStepIndex).toBe(1);

      engine.destroy();
    });

    it('safely pauses and resets execution when setInput() is called during playback', () => {
      const engine = new VisualizationEngine({ baseInterval: 100, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      engine.play();
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(engine.currentStepIndex).toBe(2);
      expect(engine.isPlaying).toBe(true);

      // Changing input array
      const result = engine.setInput([9, 8, 7]);
      expect(result.success).toBe(true);
      expect(engine.isPlaying).toBe(false);
      expect(engine.currentStepIndex).toBe(0);
      expect(engine.currentInput).toEqual([9, 8, 7]);

      engine.destroy();
    });

    it('pauses playback when nextStep() is invoked manually', () => {
      const engine = new VisualizationEngine({ baseInterval: 200, initialSpeed: 1 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      engine.play();
      expect(engine.isPlaying).toBe(true);

      // Manual next step pauses automatic playback
      engine.nextStep();
      expect(engine.currentStepIndex).toBe(1);
      expect(engine.isPlaying).toBe(false);

      // Timer advance should NOT step further
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(engine.currentStepIndex).toBe(1);

      engine.destroy();
    });

    it('prevents playback from restarting through a stale reference after destruction', () => {
      const engine = new VisualizationEngine({ baseInterval: 200 });
      engine.loadAdapter(bubbleSortAdapter, [3, 2, 1]);
      engine.destroy();

      expect(engine.isDestroyed).toBe(true);
      // Attempting to invoke play on a destroyed engine must do nothing
      engine.play();
      expect(engine.isPlaying).toBe(false);

      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(engine.currentStepIndex).toBe(0);
    });
  });

  describe('useVisualizationEngine in React 18 StrictMode', () => {
    // Test harness component connecting useVisualizationEngine and PlaybackControls
    function TestWorkspace({ adapter, initialInput }) {
      const {
        state,
        loadError,
        togglePlay,
        restart,
        nextStep,
        prevStep,
        goToStep,
        setSpeed,
      } = useVisualizationEngine(adapter, initialInput);

      return (
        <div>
          {loadError && <div data-testid="load-error">{loadError}</div>}
          <div data-testid="current-step">{state?.stepIndex ?? -1}</div>
          <div data-testid="total-steps">{state?.totalSteps ?? 0}</div>
          <div data-testid="is-playing">{state?.isPlaying ? 'PLAYING' : 'PAUSED'}</div>
          <div data-testid="is-completed">{state?.isCompleted ? 'COMPLETED' : 'IN_PROGRESS'}</div>
          <div data-testid="active-explanation">{state?.currentFrame?.explanation || ''}</div>
          <div data-testid="stats-comparisons">{state?.currentFrame?.stats?.comparisons ?? 0}</div>
          <div data-testid="stats-swaps">{state?.currentFrame?.stats?.swaps ?? 0}</div>
          <div data-testid="stats-passes">{state?.currentFrame?.stats?.custom?.passes ?? 0}</div>
          <div data-testid="code-line">{state?.currentFrame?.codeLine ?? 0}</div>

          <PlaybackControls
            isPlaying={!!state?.isPlaying}
            isCompleted={!!state?.isCompleted}
            currentStep={state?.stepIndex || 0}
            totalSteps={state?.totalSteps || 1}
            speed={state?.speed || 1}
            onTogglePlay={togglePlay}
            onRestart={restart}
            onPrevStep={prevStep}
            onNextStep={nextStep}
            onGoToStep={goToStep}
            onSpeedChange={setSpeed}
          />
        </div>
      );
    }

    it('resiliently plays and advances frames inside <React.StrictMode>', async () => {
      render(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[5, 1, 4]} />
        </React.StrictMode>
      );

      // Verify initial state
      expect(screen.getByTestId('current-step').textContent).toBe('0');
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(Number(screen.getByTestId('total-steps').textContent)).toBeGreaterThan(1);

      // Play button click
      const playBtn = screen.getByRole('button', { name: /start playback/i });
      act(() => {
        fireEvent.click(playBtn);
      });

      // Must be playing now!
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      // Advance timers by 800ms (1x normal base interval)
      act(() => {
        vi.advanceTimersByTime(800);
      });

      // Frame must have advanced!
      expect(screen.getByTestId('current-step').textContent).toBe('1');

      // Advance another 800ms
      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('2');

      // Click pause button
      const pauseBtn = screen.getByRole('button', { name: /pause playback/i });
      act(() => {
        fireEvent.click(pauseBtn);
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('2');
    });

    it('synchronizes stats, code line, and explanation during playback in StrictMode', async () => {
      render(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[4, 2, 1]} />
        </React.StrictMode>
      );

      // Initial frame: 0 comparisons, 0 swaps, 0 passes
      expect(screen.getByTestId('stats-comparisons').textContent).toBe('0');
      expect(screen.getByTestId('stats-swaps').textContent).toBe('0');

      // Start playback
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });

      // Run multiple steps
      act(() => {
        vi.advanceTimersByTime(800 * 3);
      });

      // After 3 steps, stepIndex is 3, comparisons/swaps/code lines must be synchronized
      const step = Number(screen.getByTestId('current-step').textContent);
      expect(step).toBe(3);
      expect(screen.getByTestId('active-explanation').textContent.length).toBeGreaterThan(0);
      expect(Number(screen.getByTestId('code-line').textContent)).toBeGreaterThan(0);
    });

    it('replays from step 0 when clicking Replay after completion in StrictMode', async () => {
      render(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[2, 1]} />
        </React.StrictMode>
      );

      const totalSteps = Number(screen.getByTestId('total-steps').textContent);

      // Start playback and let it finish completely
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });

      act(() => {
        vi.advanceTimersByTime(800 * (totalSteps + 2));
      });

      expect(screen.getByTestId('is-completed').textContent).toBe('COMPLETED');
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe(String(totalSteps - 1));

      // Click Replay button
      const replayBtn = screen.getByRole('button', { name: /start playback/i });
      act(() => {
        fireEvent.click(replayBtn);
      });

      // Immediately restarts at step 0 and continues playing
      expect(screen.getByTestId('current-step').textContent).toBe('0');
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');
      expect(screen.getByTestId('is-completed').textContent).toBe('IN_PROGRESS');

      // Advances to step 1
      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('1');
    });

    it('scrubbing timeline updates step and pauses active playback', () => {
      render(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[5, 1, 4]} />
        </React.StrictMode>
      );

      // Start playback
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      // Scrub timeline to step 3
      const slider = screen.getByLabelText(/visualization step timeline/i);
      act(() => {
        fireEvent.change(slider, { target: { value: '3' } });
      });

      expect(screen.getByTestId('current-step').textContent).toBe('3');
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
    });

    it('keyboard shortcuts (Space, ArrowRight, ArrowLeft, R) control playback in StrictMode', () => {
      render(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[5, 1, 4]} />
        </React.StrictMode>
      );

      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');

      // Press Space: toggles to play
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      // Press Space again: pauses
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');

      // ArrowRight: advances 1 step
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      });
      expect(screen.getByTestId('current-step').textContent).toBe('1');

      // ArrowLeft: steps back 1 step
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      });
      expect(screen.getByTestId('current-step').textContent).toBe('0');

      // Advance 2 steps then press 'r' to restart
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      });
      expect(screen.getByTestId('current-step').textContent).toBe('2');

      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }));
      });
      expect(screen.getByTestId('current-step').textContent).toBe('0');
    });

    it('unmounting the workspace cleanly terminates active timers without errors', () => {
      const { unmount } = render(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[5, 1, 4]} />
        </React.StrictMode>
      );

      // Start playback
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });

      // Unmount while playback is active
      unmount();

      // Advancing timers should not throw any unhandled errors or invoke listeners
      expect(() => {
        act(() => {
          vi.advanceTimersByTime(2000);
        });
      }).not.toThrow();
    });

    it('ensures destroyed engine references cannot restart playback or be revived via play(), subscribe(), or loadAdapter()', () => {
      const engine = new VisualizationEngine({ baseInterval: 200 });
      engine.loadAdapter(bubbleSortAdapter, [5, 1, 4]);

      // Destroy the engine
      engine.destroy();
      expect(engine.isDestroyed).toBe(true);

      // 1. play() must not start playback
      engine.play();
      expect(engine.isPlaying).toBe(false);

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(engine.currentStepIndex).toBe(0);

      // 2. subscribe() must not attach listeners or revive engine
      const listener = vi.fn();
      engine.subscribe(listener);
      expect(engine.isDestroyed).toBe(true);
      expect(listener).not.toHaveBeenCalled();

      // Attempting play after subscribe must still be blocked
      engine.play();
      expect(engine.isPlaying).toBe(false);

      // 3. loadAdapter() must return failure and not revive engine
      const result = engine.loadAdapter(selectionSortAdapter, [3, 2, 1]);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/destroyed/i);
      expect(engine.isDestroyed).toBe(true);

      // togglePlay(), nextStep(), restart() must all be blocked
      engine.togglePlay();
      expect(engine.isPlaying).toBe(false);
      expect(engine.nextStep()).toBe(false);
      expect(engine.prevStep()).toBe(false);
    });

    it('switches algorithms cleanly during active playback without timer leakage', () => {
      const { rerender } = render(
        <TestWorkspace adapter={bubbleSortAdapter} initialInput={[5, 1, 4]} />
      );

      // Start active playback on Bubble Sort
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      // Advance timer 1 step (baseInterval = 800ms)
      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('1');

      // Now switch algorithm to Selection Sort while playing
      rerender(
        <TestWorkspace adapter={selectionSortAdapter} initialInput={[64, 25, 12]} />
      );

      // Playback must be paused immediately on switch
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');

      // Advancing time should not fire stale Bubble Sort step advancement
      act(() => {
        vi.advanceTimersByTime(1600);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('0');

      // Legitimate play on Selection Sort starts from step 0
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('1');
    });

    it('preserves full playback functionality under React StrictMode double-mounting', () => {
      render(
        <React.StrictMode>
          <TestWorkspace adapter={selectionSortAdapter} initialInput={[64, 25, 12, 22, 11]} />
        </React.StrictMode>
      );

      // Verify initialized at step 0
      expect(screen.getByTestId('current-step').textContent).toBe('0');
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');

      // Play under StrictMode
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('1');

      // Pause
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /pause playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('1');
    });

    it('supports Insertion Sort scrubbing, restart clearing temporary key, rapid navigation, and StrictMode playback', () => {
      const engine = new VisualizationEngine({ baseInterval: 200 });
      engine.loadAdapter(insertionSortAdapter, [12, 11, 13, 5, 6]);

      // Scrub directly to a shift frame (step 3: shift 12 -> [1], hole -> 0, key=11)
      engine.goToStep(3);
      let state = engine.getState();
      expect(state.currentFrame.operationType).toBe('shift');
      expect(state.currentFrame.metadata.insertion.keyValue).toBe(11);
      expect(state.currentFrame.metadata.insertion.holeIndex).toBe(0);

      // Step forward to insert, then backward to shift: restores key and logical hole
      engine.nextStep();
      expect(engine.getState().currentFrame.operationType).toBe('insert');
      expect(engine.getState().currentFrame.metadata.insertion.holeIndex).toBeNull();

      engine.prevStep();
      expect(engine.getState().currentFrame.operationType).toBe('shift');
      expect(engine.getState().currentFrame.metadata.insertion.keyValue).toBe(11);
      expect(engine.getState().currentFrame.metadata.insertion.holeIndex).toBe(0);

      // Rapid navigation burst
      engine.nextStep();
      engine.nextStep();
      engine.prevStep();
      engine.goToStep(state.totalSteps - 1);
      expect(engine.getState().isCompleted).toBe(true);
      expect(engine.getState().currentFrame.state).toEqual([5, 6, 11, 12, 13]);

      // Restart clears temporary key state and returns to step 0
      engine.restart();
      state = engine.getState();
      expect(state.stepIndex).toBe(0);
      expect(state.isCompleted).toBe(false);
      expect(state.currentFrame.metadata.insertion.keyValue).toBeNull();
      expect(state.currentFrame.metadata.insertion.holeIndex).toBeNull();
      engine.destroy();

      // StrictMode playback & algorithm switch cancellation
      const { rerender } = render(
        <React.StrictMode>
          <TestWorkspace adapter={insertionSortAdapter} initialInput={[12, 11, 13, 5, 6]} />
        </React.StrictMode>
      );
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByTestId('current-step').textContent).toBe('1');

      rerender(
        <React.StrictMode>
          <TestWorkspace adapter={bubbleSortAdapter} initialInput={[5, 1, 4]} />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');
    });

    it('supports Merge Sort StrictMode playback, direction switching, and cancellation on adapter switch', () => {
      const { rerender } = render(
        <React.StrictMode>
          <TestWorkspace adapter={mergeSortAdapter} initialInput={[38, 27, 43, 3]} />
        </React.StrictMode>
      );

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      act(() => {
        vi.advanceTimersByTime(1600);
      });
      expect(Number(screen.getByTestId('current-step').textContent)).toBeGreaterThanOrEqual(2);

      // Switch to descending order input: resets cleanly and pauses
      rerender(
        <React.StrictMode>
          <TestWorkspace adapter={mergeSortAdapter} initialInput={{ array: [38, 27, 43, 3], order: 'desc' }} />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');

      // Switch away to Insertion Sort: cancels pending playback cleanly
      rerender(
        <React.StrictMode>
          <TestWorkspace adapter={insertionSortAdapter} initialInput={[12, 11, 13, 5, 6]} />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');
    });

    it('supports Quick Sort (Lomuto) StrictMode playback, direction switching, and cancellation on adapter switch', () => {
      const { rerender } = render(
        <React.StrictMode>
          <TestWorkspace adapter={quickSortLomutoAdapter} initialInput={[38, 27, 43, 3]} />
        </React.StrictMode>
      );

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      act(() => {
        vi.advanceTimersByTime(1600);
      });
      expect(Number(screen.getByTestId('current-step').textContent)).toBeGreaterThanOrEqual(2);

      // Switch to descending order input: resets cleanly and pauses
      rerender(
        <React.StrictMode>
          <TestWorkspace
            adapter={quickSortLomutoAdapter}
            initialInput={{ array: [38, 27, 43, 3], order: 'desc' }}
          />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');

      // Switch away to Merge Sort: cancels pending playback cleanly
      rerender(
        <React.StrictMode>
          <TestWorkspace adapter={mergeSortAdapter} initialInput={[38, 27, 43, 3]} />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');
    });

    it('supports Quick Sort (Hoare) StrictMode playback, direction switching, and cancellation on adapter switch', () => {
      const { rerender } = render(
        <React.StrictMode>
          <TestWorkspace adapter={quickSortHoareAdapter} initialInput={[38, 27, 43, 3]} />
        </React.StrictMode>
      );

      act(() => {
        fireEvent.click(screen.getByRole('button', { name: /start playback/i }));
      });
      expect(screen.getByTestId('is-playing').textContent).toBe('PLAYING');

      act(() => {
        vi.advanceTimersByTime(1600);
      });
      expect(Number(screen.getByTestId('current-step').textContent)).toBeGreaterThanOrEqual(2);

      // Switch to descending order input: resets cleanly and pauses
      rerender(
        <React.StrictMode>
          <TestWorkspace
            adapter={quickSortHoareAdapter}
            initialInput={{ array: [38, 27, 43, 3], order: 'desc' }}
          />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');

      // Switch away to Lomuto Quick Sort: cancels pending playback cleanly
      rerender(
        <React.StrictMode>
          <TestWorkspace adapter={quickSortLomutoAdapter} initialInput={[38, 27, 43, 3]} />
        </React.StrictMode>
      );
      expect(screen.getByTestId('is-playing').textContent).toBe('PAUSED');
      expect(screen.getByTestId('current-step').textContent).toBe('0');
    });
  });
});
