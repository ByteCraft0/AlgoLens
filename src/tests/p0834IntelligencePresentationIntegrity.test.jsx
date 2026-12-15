import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react';

import { MemoryRouter } from 'react-router-dom';

import {
  IntelligenceCenterPanel,
} from '../components/codestudio/IntelligenceCenterPanel.jsx';

import {
  analyzeComplexity,
} from '../intelligence/complexityAnalyzer.js';

import {
  detectEducationalBugs,
} from '../intelligence/bugDetector.js';

import {
  buildVisualizationFromTrace,
} from '../intelligence/sourceVisualizer.js';

vi.mock('../intelligence/complexityAnalyzer.js', () => ({
  analyzeComplexity: vi.fn(),
}));

vi.mock('../intelligence/bugDetector.js', () => ({
  detectEducationalBugs: vi.fn(),
}));

vi.mock('../intelligence/sourceVisualizer.js', () => ({
  buildVisualizationFromTrace: vi.fn(),
}));

const SOURCE = 'let value = 1;\nconsole.log(value);';

function complexity(overrides = {}) {
  return {
    supported: true,
    timeComplexity: {
      worst: 'O(n)',
      best: 'O(1)',
      average: 'O(n)',
    },
    auxiliarySpace: 'O(1)',
    recursionDepth: 'None',
    confidence: 'Medium',
    facts: ['Detected loop pattern'],
    assumptions: ['Input-dependent bound'],
    warnings: [],
    evidenceLines: [{
      line: 1,
      role: 'loop',
      snippet: 'example loop',
    }],
    rules: [],
    disclaimer: 'Heuristic estimate only.',
    ...overrides,
  };
}

function diagnostic(overrides = {}) {
  return {
    id: 'fix-example',
    category: 'Example',
    certainty: 'Heuristic',
    line: 1,
    message: 'Example diagnostic',
    suggestion: 'Review source',
    quickFix: {
      title: 'Replace initial value',
      apply: vi.fn(
        value => value.replace('1', '2')
      ),
    },
    ...overrides,
  };
}

function setup(overrides = {}) {
  let props = {
    isOpen: true,
    source: SOURCE,
    filename: 'main.js',
    languageId: 'js-subset',
    contextId: 'account-a/project-a/file-a',
    trace: null,
    traceStale: false,
    projectFiles: [],
    onClose: vi.fn(),
    onJumpToLine: vi.fn(),
    onApplyQuickFix: vi.fn(),
    ...overrides,
  };

  const element = () => (
    <MemoryRouter>
      <IntelligenceCenterPanel {...props} />
    </MemoryRouter>
  );

  const view = render(element());

  function update(changes) {
    props = { ...props, ...changes };
    view.rerender(element());
  }

  return { props, view, update };
}

function tab(name) {
  fireEvent.click(
    screen.getByRole('button', { name })
  );
}

function preview() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Preview Quick Fix',
    })
  );
}

function apply() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Apply Fix',
    })
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  analyzeComplexity.mockReturnValue(
    complexity()
  );

  detectEducationalBugs.mockReturnValue([]);

  buildVisualizationFromTrace.mockReturnValue({
    supported: false,
    reason: 'No execution trace available.',
  });
});

afterEach(() => {
  cleanup();
});

describe('Batch 16.4.4C2 - Contextual analysis', () => {
  it('does not analyze while the panel is closed', () => {
    setup({ isOpen: false });

    expect(analyzeComplexity)
      .not.toHaveBeenCalled();

    expect(detectEducationalBugs)
      .not.toHaveBeenCalled();

    expect(buildVisualizationFromTrace)
      .not.toHaveBeenCalled();
  });

  it('analyzes only complexity on initial open', () => {
    setup();

    expect(analyzeComplexity)
      .toHaveBeenCalledWith(SOURCE, 'js-subset');

    expect(detectEducationalBugs)
      .not.toHaveBeenCalled();

    expect(buildVisualizationFromTrace)
      .not.toHaveBeenCalled();
  });

  it('computes diagnostics only when selected', () => {
    setup();

    tab('Diagnostics');

    expect(detectEducationalBugs)
      .toHaveBeenCalledWith(
        SOURCE,
        'js-subset',
        'main.js'
      );
  });

  it('computes visualization only when selected', () => {
    setup();

    tab('Visualize');

    expect(buildVisualizationFromTrace)
      .toHaveBeenCalledWith(null, 'js-subset');
  });

  it('does not recompute inactive complexity after source changes', () => {
    const { update } = setup();

    tab('Test Gen');

    analyzeComplexity.mockClear();

    update({
      source: 'let changed = 42;',
    });

    expect(analyzeComplexity)
      .not.toHaveBeenCalled();
  });

  it('renders complexity assumptions and structural patterns', () => {
    setup();

    expect(screen.getByText(
      'Detected Structural Patterns'
    )).toBeInTheDocument();

    expect(screen.getByText(
      'Input-dependent bound'
    )).toBeInTheDocument();

    expect(screen.getByText(
      'Heuristic estimate only.'
    )).toBeInTheDocument();
  });

  it('shows unsupported analysis feedback and warnings', () => {
    analyzeComplexity.mockReturnValue(
      complexity({
        supported: false,
        warnings: [
          'No source code provided to analyze.',
        ],
      })
    );

    setup({ source: '' });

    expect(screen.getByText(
      'Complexity analysis is unavailable for the current source.'
    )).toBeInTheDocument();

    expect(screen.getByText(
      'No source code provided to analyze.'
    )).toBeInTheDocument();
  });

  it('displays warnings from supported analysis', () => {
    analyzeComplexity.mockReturnValue(
      complexity({
        warnings: ['Loop termination is uncertain.'],
      })
    );

    setup();

    expect(screen.getByText(
      'Loop termination is uncertain.'
    )).toBeInTheDocument();
  });

  it('supplies a disclaimer when the analyzer omits one', () => {
    analyzeComplexity.mockReturnValue(
      complexity({ disclaimer: undefined })
    );

    setup();

    expect(screen.getByText(
      'Static heuristic estimate; not a formal proof.'
    )).toBeInTheDocument();
  });

  it('forwards valid source evidence navigation', () => {
    const { props } = setup();

    fireEvent.click(
      screen.getByRole('button', {
        name: /L1.*example loop/,
      })
    );

    expect(props.onJumpToLine)
      .toHaveBeenCalledExactlyOnceWith(1);
  });

  it('rejects source evidence outside the current source', () => {
    analyzeComplexity.mockReturnValue(
      complexity({
        evidenceLines: [{
          line: 99,
          role: 'loop',
          snippet: 'Invalid location',
        }],
      })
    );

    const { props } = setup();

    fireEvent.click(
      screen.getByRole('button', {
        name: /L99.*Invalid location/,
      })
    );

    expect(props.onJumpToLine)
      .not.toHaveBeenCalled();
  });

  it('forwards valid diagnostic navigation', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    const { props } = setup();

    tab('Diagnostics');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Line 1',
      })
    );

    expect(props.onJumpToLine)
      .toHaveBeenCalledExactlyOnceWith(1);
  });

  it('rejects invalid diagnostic navigation', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic({ line: 99 }),
    ]);

    const { props } = setup();

    tab('Diagnostics');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Line 99',
      })
    );

    expect(props.onJumpToLine)
      .not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.4C2 - Quick-fix ownership', () => {
  it('previews proposed source without applying it', () => {
    const issue = diagnostic();

    detectEducationalBugs.mockReturnValue([issue]);

    const { props } = setup();

    tab('Diagnostics');
    preview();

    expect(screen.getByLabelText(
      'Proposed Source Preview'
    )).toHaveTextContent('let value = 2;');

    expect(issue.quickFix.apply)
      .toHaveBeenCalledExactlyOnceWith(SOURCE);

    expect(props.onApplyQuickFix)
      .not.toHaveBeenCalled();
  });

  it('applies the exact previously previewed source', () => {
    const issue = diagnostic();

    detectEducationalBugs.mockReturnValue([issue]);

    const { props } = setup();

    tab('Diagnostics');
    preview();
    apply();

    expect(props.onApplyQuickFix)
      .toHaveBeenCalledExactlyOnceWith(
        SOURCE.replace('1', '2')
      );

    expect(issue.quickFix.apply)
      .toHaveBeenCalledTimes(1);

    expect(screen.queryByLabelText(
      'Proposed Source Preview'
    )).not.toBeInTheDocument();
  });

  it('cancels a preview without modifying source', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    const { props } = setup();

    tab('Diagnostics');
    preview();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Cancel',
      })
    );

    expect(props.onApplyQuickFix)
      .not.toHaveBeenCalled();

    expect(screen.queryByRole('button', {
      name: 'Apply Fix',
    })).not.toBeInTheDocument();
  });

  it.each([
    { source: 'let replacement = 7;' },
    { languageId: 'python' },
    { filename: 'other.js' },
    { contextId: 'account-b/project-a/file-a' },
  ])('invalidates a preview after context changes', changes => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    const { props, update } = setup();

    tab('Diagnostics');
    preview();

    update(changes);

    expect(screen.queryByRole('button', {
      name: 'Apply Fix',
    })).not.toBeInTheDocument();

    expect(props.onApplyQuickFix)
      .not.toHaveBeenCalled();
  });

  it('invalidates a preview when closing and reopening', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    const { update } = setup();

    tab('Diagnostics');
    preview();

    update({ isOpen: false });
    update({ isOpen: true });

    expect(screen.queryByRole('button', {
      name: 'Apply Fix',
    })).not.toBeInTheDocument();
  });

  it('reports preview-generation failure', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic({
        quickFix: {
          title: 'Broken fix',
          apply() {
            throw new Error('Preview failed');
          },
        },
      }),
    ]);

    setup();

    tab('Diagnostics');
    preview();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Preview failed');
  });

  it('rejects non-string quick-fix results', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic({
        quickFix: {
          title: 'Invalid fix',
          apply: () => null,
        },
      }),
    ]);

    setup();

    tab('Diagnostics');
    preview();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Quick fix did not produce valid source code.'
      );
  });

  it('rejects fixes that do not modify the source', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic({
        quickFix: {
          title: 'No-op fix',
          apply: value => value,
        },
      }),
    ]);

    setup();

    tab('Diagnostics');
    preview();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Quick fix did not change the source.'
      );
  });

  it('reports failed application and retains the preview', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    setup({
      onApplyQuickFix: () => ({
        ok: false,
        error: 'Application rejected',
      }),
    });

    tab('Diagnostics');
    preview();
    apply();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Application rejected');

    expect(screen.getByLabelText(
      'Proposed Source Preview'
    )).toBeInTheDocument();
  });

  it('handles thrown quick-fix application errors', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    setup({
      onApplyQuickFix() {
        throw new Error('Application failed');
      },
    });

    tab('Diagnostics');
    preview();
    apply();

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Application failed');
  });

  it('reports unavailable quick-fix application', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    setup({ onApplyQuickFix: undefined });

    tab('Diagnostics');
    preview();
    apply();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(
        'Quick-fix application is unavailable.'
      );
  });
});

describe('Batch 16.4.4C2 - Visualization integrity', () => {
  it('displays unsupported visualization feedback', () => {
    setup();

    tab('Visualize');

    expect(screen.getByText(
      'No execution trace available.'
    )).toBeInTheDocument();
  });

  it('displays a supported frame inventory', () => {
    buildVisualizationFromTrace.mockReturnValue({
      supported: true,
      totalFrames: 12,
    });

    setup({
      trace: { events: [] },
    });

    tab('Visualize');

    expect(screen.getByText(
      '12 execution frames captured'
    )).toBeInTheDocument();
  });

  it('does not visualize a stale trace', () => {
    setup({
      trace: { events: [{}] },
      traceStale: true,
    });

    tab('Visualize');

    expect(buildVisualizationFromTrace)
      .not.toHaveBeenCalled();

    expect(screen.getByText(
      /execution trace is stale/i
    )).toBeInTheDocument();
  });

  it('invalidates a previously supported visualization', () => {
    buildVisualizationFromTrace.mockReturnValue({
      supported: true,
      totalFrames: 5,
    });

    const { update } = setup();

    tab('Visualize');

    expect(screen.getByText(
      '5 execution frames captured'
    )).toBeInTheDocument();

    update({ traceStale: true });

    expect(screen.queryByText(
      '5 execution frames captured'
    )).not.toBeInTheDocument();

    expect(screen.getByText(
      /execution trace is stale/i
    )).toBeInTheDocument();
  });

  it('provides the custom visualizer lab destination', () => {
    setup();

    tab('Visualize');

    expect(screen.getByRole('link', {
      name: 'Open Custom Visualizer Lab',
    })).toHaveAttribute(
      'href',
      '/labs/custom-visualizer'
    );
  });
});

describe('Accelerated B1 - Presentation resilience', () => {
  it('handles a thrown complexity analysis', () => {
    analyzeComplexity.mockImplementation(() => {
      throw new Error('Analyzer failure');
    });

    setup();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/Complexity analysis failed/);
  });

  it.each([
    null,
    {},
    { supported: true },
  ])('rejects malformed complexity results', result => {
    analyzeComplexity.mockReturnValue(result);
    setup();

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/invalid data/);
  });

  it('recovers when source analysis becomes valid', () => {
    analyzeComplexity.mockReturnValueOnce(null);

    const { update } = setup();

    expect(screen.getByRole('alert'))
      .toBeInTheDocument();

    update({ source: 'let recovered = 2;' });

    expect(screen.queryByRole('alert'))
      .not.toBeInTheDocument();
  });

  it('handles a thrown diagnostic analyzer', () => {
    detectEducationalBugs.mockImplementation(() => {
      throw new Error('Diagnostic failure');
    });

    setup();
    tab('Diagnostics');

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/Diagnostics failed/);

    expect(screen.queryByText(
      /No static educational bug patterns/
    )).not.toBeInTheDocument();
  });

  it.each([
    null,
    {},
    [null],
    [{ id: 'bad' }],
  ])('rejects malformed diagnostics', result => {
    detectEducationalBugs.mockReturnValue(result);

    setup();
    tab('Diagnostics');

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/invalid data/);
  });

  it('rejects duplicate diagnostic identifiers', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
      diagnostic(),
    ]);

    setup();
    tab('Diagnostics');

    expect(screen.getByRole('alert'))
      .toBeInTheDocument();
  });

  it('handles visualization exceptions', () => {
    buildVisualizationFromTrace.mockImplementation(
      () => {
        throw new Error('Visualization failure');
      }
    );

    setup();
    tab('Visualize');

    expect(screen.getByText(
      /Visualization failed/
    )).toBeInTheDocument();
  });

  it.each([
    null,
    {},
    { supported: true, totalFrames: -1 },
  ])('rejects malformed visualization results', result => {
    buildVisualizationFromTrace.mockReturnValue(result);

    setup();
    tab('Visualize');

    expect(screen.getByText(
      /invalid data/
    )).toBeInTheDocument();
  });

  it('discloses snapshot value limits', () => {
    buildVisualizationFromTrace.mockReturnValue({
      supported: true,
      totalFrames: 3,
      snapshotLimited: true,
    });

    setup();
    tab('Visualize');

    expect(screen.getByText(
      /Some snapshot values were shortened/
    )).toBeInTheDocument();
  });

  it('distinguishes budget truncation from frame limits', () => {
    buildVisualizationFromTrace.mockReturnValue({
      supported: true,
      totalFrames: 3,
      sourceEventCount: 100,
      truncated: true,
      budgetTruncated: true,
      snapshotLimited: true,
    });

    setup();
    tab('Visualize');

    expect(screen.getByText(
      /The snapshot budget was reached/
    )).toBeInTheDocument();
  });

  it('discloses skipped events in the panel', () => {
    buildVisualizationFromTrace.mockReturnValue({
      supported: true,
      totalFrames: 3,
      skippedEvents: 2,
    });

    setup();
    tab('Visualize');

    expect(screen.getByText(
      /2 invalid trace events were omitted/
    )).toBeInTheDocument();
  });

  it('discloses unsuccessful execution traces', () => {
    buildVisualizationFromTrace.mockReturnValue({
      supported: true,
      totalFrames: 3,
    });

    setup({ trace: { ok: false } });
    tab('Visualize');

    expect(screen.getByText(
      /Partial execution trace/
    )).toBeInTheDocument();
  });

  it('prevents applying the same preview twice', () => {
    detectEducationalBugs.mockReturnValue([
      diagnostic(),
    ]);

    const { props } = setup();

    tab('Diagnostics');
    preview();

    const button = screen.getByRole(
      'button',
      { name: 'Apply Fix' }
    );

    fireEvent.click(button);
    fireEvent.click(button);

    expect(props.onApplyQuickFix)
      .toHaveBeenCalledTimes(1);
  });
});
