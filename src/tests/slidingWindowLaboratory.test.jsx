import { describe, it, expect, vi } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within
} from '@testing-library/react';

import { WindowLaboratory } from '../pages/WindowLaboratory.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

function Trace({ frame }) {
  return (
    <div data-testid="laboratory-trace">
      {frame.explanation}
    </div>
  );
}

function renderLab() {
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <WindowLaboratory Trace={Trace} />
      </SettingsProvider>
    </ThemeProvider>
  );
}

async function waitForTraces(count) {
  await waitFor(() => {
    expect(
      screen.getAllByTestId('laboratory-trace')
    ).toHaveLength(count);
  });
}

describe('Sliding Window Laboratory', () => {
  it('loads two default algorithm traces', async () => {
    renderLab();

    await waitForTraces(2);

    expect(screen.getByRole('heading', {
      name: 'Sliding Window Maximum'
    })).toBeInTheDocument();

    expect(screen.getByRole('heading', {
      name: 'Sliding Window Minimum'
    })).toBeInTheDocument();
  });

  it('supports adding a third algorithm', async () => {
    renderLab();
    await waitForTraces(2);

    fireEvent.click(screen.getByRole('button', {
      name: 'Add algorithm'
    }));

    await waitForTraces(3);

    expect(screen.getByLabelText('Algorithm 3'))
      .toBeInTheDocument();

    expect(screen.queryByRole('button', {
      name: 'Add algorithm'
    })).not.toBeInTheDocument();
  });

  it('maintains at least one algorithm', async () => {
    renderLab();
    await waitForTraces(2);

    fireEvent.click(screen.getByRole('button', {
      name: 'Remove last'
    }));

    await waitForTraces(1);

    expect(screen.queryByRole('button', {
      name: 'Remove last'
    })).not.toBeInTheDocument();
  });

  it('disables duplicate algorithm choices', async () => {
    renderLab();
    await waitForTraces(2);

    const selector = screen.getByLabelText('Algorithm 2');

    expect(within(selector).getByRole('option', {
      name: 'Sliding Window Maximum'
    })).toBeDisabled();
  });

  it('replaces the selected algorithm and rebuilds traces', async () => {
    renderLab();
    await waitForTraces(2);

    fireEvent.change(screen.getByLabelText('Algorithm 1'), {
      target: { value: 'maximum-sum-subarray-k' }
    });

    await screen.findByRole('heading', {
      name: 'Maximum Sum Subarray of Size K'
    });

    await waitForTraces(2);

    expect(screen.queryByRole('heading', {
      name: 'Sliding Window Maximum'
    })).not.toBeInTheDocument();
  });

  it('clears traces when switching to cohort mode', async () => {
    renderLab();
    await waitForTraces(2);

    fireEvent.change(screen.getByLabelText('Laboratory mode'), {
      target: { value: 'cohort' }
    });

    expect(screen.getByRole('heading', {
      name: 'Comparable cohorts'
    })).toBeInTheDocument();

    expect(screen.queryAllByTestId('laboratory-trace'))
      .toHaveLength(0);

    expect(screen.queryByLabelText('Next step'))
      .not.toBeInTheDocument();
  });

  it('restores exploration after leaving cohort mode', async () => {
    renderLab();
    await waitForTraces(2);

    fireEvent.change(screen.getByLabelText('Laboratory mode'), {
      target: { value: 'cohort' }
    });

    fireEvent.click(screen.getByRole('button', {
      name: 'Return to exploration'
    }));

    await waitForTraces(2);

    expect(screen.getByLabelText('Laboratory mode'))
      .toHaveValue('explore');
  });

  it('provides synchronized playback controls', async () => {
    renderLab();
    await waitForTraces(2);

    const next = screen.getByLabelText('Next step');
    expect(next).toBeEnabled();

    fireEvent.click(next);

    const previous = screen.getByLabelText('Previous step');
    expect(previous).toBeEnabled();

    fireEvent.click(previous);

    expect(previous).toBeDisabled();
  });

  it('destroys its engine when unmounted', async () => {
    const destroy = vi.spyOn(
      VisualizationEngine.prototype,
      'destroy'
    );

    try {
      const view = renderLab();
      await waitForTraces(2);

      view.unmount();

      expect(destroy).toHaveBeenCalled();
    } finally {
      destroy.mockRestore();
    }
  });

  it('does not represent visualization timing as native performance', async () => {
    renderLab();
    await waitForTraces(2);

    expect(screen.getByText(
      /not native algorithm execution speed/i
    )).toBeInTheDocument();
  });
});