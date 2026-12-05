import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { SettingsProvider } from '../context/SettingsContext.jsx';
import SlidingWindowPage from '../pages/SlidingWindowPage.jsx';
import { SlidingWindowVisualizer } from '../components/visualizers/SlidingWindowVisualizer.jsx';

function renderExplorer() {
  return render(
    <ThemeProvider>
      <SettingsProvider>
        <MemoryRouter initialEntries={['/workspace/sliding-window/explorer']}>
          <Routes>
            <Route
              path="/workspace/sliding-window/:algorithmId"
              element={<SlidingWindowPage />}
            />
          </Routes>
        </MemoryRouter>
      </SettingsProvider>
    </ThemeProvider>
  );
}

describe('Sliding Window Explorer UI', () => {
  it('displays all fifteen curriculum algorithms', () => {
    renderExplorer();

    expect(screen.getByRole('heading', {
      name: 'Sliding Window Explorer',
      exact: true
    })).toBeInTheDocument();

    expect(screen.getByText('Showing 15 of 15 algorithms'))
      .toBeInTheDocument();

    expect(screen.getAllByText('Open workspace')).toHaveLength(15);
  });

  it('filters algorithms by search query', () => {
    renderExplorer();

    fireEvent.change(screen.getByLabelText('Search algorithms'), {
      target: { value: 'anagram' }
    });

    expect(screen.getByRole('link', {
      name: /Find All Anagrams/i
    })).toBeInTheDocument();

    expect(screen.queryByRole('heading', {
      name: 'Sliding Window Maximum'
    })).not.toBeInTheDocument();
  });

  it('filters numeric arrays and strings independently', () => {
    renderExplorer();

    fireEvent.change(screen.getByLabelText('Input category'), {
      target: { value: 'string' }
    });

    expect(screen.getByText('Showing 6 of 15 algorithms'))
      .toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Input category'), {
      target: { value: 'object' }
    });

    expect(screen.getByText('Showing 9 of 15 algorithms'))
      .toBeInTheDocument();
  });

  it('filters algorithms by technique', () => {
    renderExplorer();

    fireEvent.change(screen.getByLabelText('Technique'), {
      target: { value: 'Monotonic deque' }
    });

    expect(screen.getByText('Showing 2 of 15 algorithms'))
      .toBeInTheDocument();

    expect(screen.getByRole('heading', {
      name: 'Sliding Window Maximum'
    })).toBeInTheDocument();

    expect(screen.getByRole('heading', {
      name: 'Sliding Window Minimum'
    })).toBeInTheDocument();
  });

  it('displays an empty state and restores the complete curriculum', () => {
    renderExplorer();

    fireEvent.change(screen.getByLabelText('Search algorithms'), {
      target: { value: 'nonexistent-algorithm-123' }
    });

    expect(screen.getByText('No matching algorithms'))
      .toBeInTheDocument();

    expect(screen.queryAllByText('Open workspace')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', {
      name: 'Reset filters'
    }));

    expect(screen.getAllByText('Open workspace')).toHaveLength(15);
  });

  it('includes complexity information and light theme styles', () => {
    renderExplorer();

    const card = screen.getByRole('link', {
      name: /Sliding Window Maximum/
    });

    expect(within(card).getByText('Auxiliary space'))
      .toBeInTheDocument();

    expect(within(card).getByText('Output space'))
      .toBeInTheDocument();

    expect(card.className).toContain('light:bg-white');
    expect(card.className).toContain('light:border-[#D0D7DE]');
  });
});

// Synthetic presentation fixtures.
// These tests verify UI rendering, not algorithm correctness.
function makeFrame(panel, state = [3, 1, 4, 4, 2, 5]) {
  return {
    state,
    explanation: 'Queue insertion',
    metadata: {
      start: 0,
      end: 2,
      panel
    },
    stats: {
      custom: {
        queuePushes: 2
      }
    }
  };
}

describe('Sliding Window Visualizer UI', () => {
  it('renders half-open bounds and current window length', () => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({ valid: true, K: 2 })}
      />
    );

    expect(screen.getByText('Bounds: [0, 2)'))
      .toBeInTheDocument();

    expect(screen.getByText('Length: 2'))
      .toBeInTheDocument();

    expect(screen.getByText('Valid window'))
      .toBeInTheDocument();
  });

  it('renders candidate queue boundaries and indices', () => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({ indices: [0, 1] })}
      />
    );

    const queue = screen.getByRole('region', {
      name: 'Candidate queue'
    });

    expect(within(queue).getByText('FRONT')).toBeInTheDocument();
    expect(within(queue).getByText('BACK')).toBeInTheDocument();
    expect(within(queue).getByText('Index 0')).toBeInTheDocument();
    expect(within(queue).getByText('Index 1')).toBeInTheDocument();
  });

  it('handles an empty candidate queue', () => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({ indices: [] })}
      />
    );

    expect(screen.getByText('Queue is empty'))
      .toBeInTheDocument();
  });

  it('renders required and current character frequencies', () => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({
          required: { A: 2, B: 1 },
          current: { A: 1 }
        }, 'ABAC')}
      />
    );

    expect(screen.getByRole('heading', {
      name: 'Required frequencies'
    })).toBeInTheDocument();

    expect(screen.getByRole('heading', {
      name: 'Current frequencies'
    })).toBeInTheDocument();
  });

  it('displays zero as a valid final result', () => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({ result: 0 })}
      />
    );

    const heading = screen.getByRole('heading', {
      name: 'Final result'
    });

    expect(heading.parentElement).toHaveTextContent('0');
  });

  it('renders collapsible execution statistics', () => {
    render(
      <SlidingWindowVisualizer frame={makeFrame({})} />
    );

    const summary = screen.getByText('Execution statistics');
    const details = summary.closest('details');

    expect(details).not.toHaveAttribute('open');

    fireEvent.click(summary);

    expect(details).toHaveAttribute('open');
    expect(within(details).getByText('Queue Pushes'))
      .toBeInTheDocument();
  });
});

describe('Window status indicators', () => {
  it.each([
    ['building', 'Building window'],
    ['ready', 'Window ready'],
    ['valid', 'Valid window'],
    ['invalid', 'Constraint not satisfied'],
    ['matched', 'Pattern matched'],
    ['not-matched', 'Pattern not matched'],
    ['completed', 'Completed']
  ])('renders %s status correctly', (status, label) => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({ status, valid: false })}
      />
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('preserves the legacy Boolean validity fallback', () => {
    render(
      <SlidingWindowVisualizer
        frame={makeFrame({ valid: false })}
      />
    );

    expect(
      screen.getByText('Constraint not satisfied')
    ).toBeInTheDocument();
  });
});