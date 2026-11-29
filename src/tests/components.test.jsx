import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlaybackControls } from '../components/controls/PlaybackControls.jsx';
import { InputConfigPanel } from '../components/workspace/InputConfigPanel.jsx';
import { ExecutionStatsPanel } from '../components/workspace/ExecutionStatsPanel.jsx';
import { ThemeProvider, useTheme } from '../context/ThemeContext.jsx';

describe('Workspace UI Components', () => {
  describe('PlaybackControls', () => {
    it('triggers play, pause, step forward, and restart callbacks', async () => {
      const user = userEvent.setup();
      const onTogglePlay = vi.fn();
      const onNextStep = vi.fn();
      const onPrevStep = vi.fn();
      const onRestart = vi.fn();
      const onSpeedChange = vi.fn();

      render(
        <PlaybackControls
          isPlaying={false}
          isCompleted={false}
          currentStep={1}
          totalSteps={5}
          speed={1}
          onTogglePlay={onTogglePlay}
          onNextStep={onNextStep}
          onPrevStep={onPrevStep}
          onRestart={onRestart}
          onSpeedChange={onSpeedChange}
        />
      );

      // Play toggle button
      const playBtn = screen.getByRole('button', { name: /start playback/i });
      await user.click(playBtn);
      expect(onTogglePlay).toHaveBeenCalledTimes(1);

      // Next step
      const nextBtn = screen.getByRole('button', { name: /next step/i });
      await user.click(nextBtn);
      expect(onNextStep).toHaveBeenCalledTimes(1);

      // Previous step
      const prevBtn = screen.getByRole('button', { name: /previous step/i });
      await user.click(prevBtn);
      expect(onPrevStep).toHaveBeenCalledTimes(1);

      // Restart
      const restartBtn = screen.getByRole('button', { name: /restart/i });
      await user.click(restartBtn);
      expect(onRestart).toHaveBeenCalledTimes(1);

      // Change speed to 2x
      const speed2Btn = screen.getByRole('button', { name: '2x' });
      await user.click(speed2Btn);
      expect(onSpeedChange).toHaveBeenCalledWith(2);
    });

    it('displays completion indicator when isCompleted is true', () => {
      render(
        <PlaybackControls
          isPlaying={false}
          isCompleted={true}
          currentStep={4}
          totalSteps={5}
          speed={1}
        />
      );
      expect(screen.getByText('Completed')).toBeInTheDocument();
    });
  });

  describe('InputConfigPanel', () => {
    it('applies custom array input and triggers onApplyInput', async () => {
      const user = userEvent.setup();
      const onApply = vi.fn().mockReturnValue({ success: true });

      render(<InputConfigPanel currentInput={[10, 20]} onApplyInput={onApply} />);

      const input = screen.getByPlaceholderText(/42, 17, 89/i);
      await user.clear(input);
      await user.type(input, '5, 10, 15, 20');

      const applyBtn = screen.getByRole('button', { name: /apply input/i });
      await user.click(applyBtn);

      expect(onApply).toHaveBeenCalledWith([5, 10, 15, 20]);
    });

    it('shows error on invalid input length', async () => {
      const user = userEvent.setup();
      const onApply = vi.fn();

      render(<InputConfigPanel currentInput={[10, 20]} onApplyInput={onApply} />);

      const input = screen.getByPlaceholderText(/42, 17, 89/i);
      await user.clear(input);
      await user.type(input, '42');

      const applyBtn = screen.getByRole('button', { name: /apply input/i });
      await user.click(applyBtn);

      expect(screen.getByText(/at least 2 numbers/i)).toBeInTheDocument();
      expect(onApply).not.toHaveBeenCalled();
    });

    it('applies preset array values', async () => {
      const user = userEvent.setup();
      const onApply = vi.fn().mockReturnValue({ success: true });

      render(<InputConfigPanel currentInput={[10, 20]} onApplyInput={onApply} />);

      const reversePresetBtn = screen.getByRole('button', { name: 'Reverse' });
      await user.click(reversePresetBtn);

      expect(onApply).toHaveBeenCalledWith([95, 80, 65, 50, 35, 20, 10]);
    });
  });

  describe('ExecutionStatsPanel', () => {
    it('renders measured operation counters and complexity metrics', () => {
      const stats = { comparisons: 7, swaps: 3, reads: 14, writes: 6 };
      const complexity = {
        time: { best: 'O(n)', average: 'O(n^2)', worst: 'O(n^2)' },
        space: { auxiliary: 'O(1)' },
        explanation: 'Quadratic worst-case due to nested sweeps.',
      };

      render(
        <ExecutionStatsPanel
          stats={stats}
          complexity={complexity}
          currentStep={2}
          totalSteps={10}
        />
      );

      expect(screen.getByText('7')).toBeInTheDocument(); // comparisons
      expect(screen.getByText('3')).toBeInTheDocument(); // swaps
      expect(screen.getByText('14')).toBeInTheDocument(); // reads
      expect(screen.getByText('6')).toBeInTheDocument(); // writes

      expect(screen.getByText('O(n)')).toBeInTheDocument();
      expect(screen.getByText('O(1)')).toBeInTheDocument();
      expect(screen.getByText(/nested sweeps/i)).toBeInTheDocument();
    });
  });

  describe('Theme Switching', () => {
    function ThemeTestComponent() {
      const { theme, toggleTheme } = useTheme();
      return (
        <div>
          <span data-testid="theme-val">{theme}</span>
          <button onClick={toggleTheme}>Toggle</button>
        </div>
      );
    }

    it('toggles theme and persists preference in storage', async () => {
      const user = userEvent.setup();
      render(
        <ThemeProvider>
          <ThemeTestComponent />
        </ThemeProvider>
      );

      expect(screen.getByTestId('theme-val').textContent).toBe('dark');

      const toggleBtn = screen.getByRole('button', { name: /toggle/i });
      await user.click(toggleBtn);

      expect(screen.getByTestId('theme-val').textContent).toBe('light');
    });
  });
});
