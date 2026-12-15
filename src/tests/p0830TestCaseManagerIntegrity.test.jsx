import { describe, it, expect, afterEach, vi } from 'vitest';
import { useState } from 'react';

import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
  act,
} from '@testing-library/react';

import {
  TestCaseManager,
} from '../components/codestudio/TestCaseManager.jsx';

function makeCase(index = 1, overrides = {}) {
  return {
    id: `case-${index}`,
    name: `Case ${index}`,
    stdin: `${index}`,
    expectedOutput: `${index * 2}`,
    comparisonMode: 'trim-trailing',
    tolerance: 1e-6,
    selected: true,
    ...overrides,
  };
}

function Harness({ initialCases = [], onUpdate, ...props }) {
  const [cases, setCases] = useState(initialCases);

  return (
    <>
      <TestCaseManager
        testCases={cases}
        onUpdateTestCases={next => {
          setCases(next);
          onUpdate?.(next);
        }}
        onRunSingleTest={() => {}}
        onRunSelectedTests={() => {}}
        onCancelTests={() => {}}
        {...props}
      />
      <pre data-testid="test-case-state">
        {JSON.stringify(cases)}
      </pre>
    </>
  );
}

function readCases() {
  return JSON.parse(
    screen.getByTestId('test-case-state').textContent
  );
}

function importFile(value, raw = false) {
  const content = raw ? value : JSON.stringify(value);

  const file = new File(
    [content],
    'test-cases.json',
    { type: 'application/json' }
  );

  fireEvent.change(
    screen.getByLabelText('Import test cases'),
    { target: { files: [file] } }
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Batch 16.4.1 - Test case editing', () => {
  it('renders an empty collection with unavailable execution and export', () => {
    render(<Harness />);

    expect(screen.getByText(/No custom project test cases yet/))
      .toBeInTheDocument();

    expect(screen.getByRole('button', {
      name: 'Run Selected (0)',
    })).toBeDisabled();

    expect(screen.getByRole('button', {
      name: 'Export',
    })).toBeDisabled();
  });

  it('creates a test with the expected defaults', () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', {
      name: 'Add Test',
    }));

    expect(readCases()).toHaveLength(1);

    expect(readCases()[0]).toMatchObject({
      name: 'Test Case 1',
      stdin: '',
      expectedOutput: '',
      comparisonMode: 'trim-trailing',
      tolerance: 1e-6,
      selected: true,
    });

    expect(screen.getByLabelText('Test Name'))
      .toHaveValue('Test Case 1');
  });

  it('persists edited names, input and expected output', () => {
    render(<Harness initialCases={[makeCase()]} />);

    fireEvent.click(screen.getByRole('button', {
      name: 'Edit',
    }));

    fireEvent.change(screen.getByLabelText('Test Name'), {
      target: { value: 'Boundary Test' },
    });

    fireEvent.change(
      screen.getByLabelText('Standard Input (stdin)'),
      { target: { value: '0\n-1\n100' } }
    );

    fireEvent.change(screen.getByLabelText('Expected Output'), {
      target: { value: '200' },
    });

    fireEvent.click(screen.getByRole('button', {
      name: 'Done',
    }));

    expect(readCases()[0]).toMatchObject({
      name: 'Boundary Test',
      stdin: '0\n-1\n100',
      expectedOutput: '200',
    });

    expect(screen.getByText('Boundary Test'))
      .toBeInTheDocument();

    expect(screen.queryByLabelText('Test Name'))
      .not.toBeInTheDocument();
  });

  it.each([
    'exact',
    'trim-trailing',
    'normalize-whitespace',
    'numeric-tolerance',
  ])('preserves comparison mode %s', comparisonMode => {
    render(<Harness initialCases={[makeCase()]} />);

    fireEvent.click(screen.getByRole('button', {
      name: 'Edit',
    }));

    fireEvent.change(
      screen.getByLabelText('Comparison Mode'),
      { target: { value: comparisonMode } }
    );

    expect(readCases()[0].comparisonMode)
      .toBe(comparisonMode);
  });

  it('duplicates the entire test with a distinct identity', () => {
    const original = makeCase(1, {
      comparisonMode: 'numeric-tolerance',
      tolerance: 0.01,
      selected: false,
    });

    render(<Harness initialCases={[original]} />);

    fireEvent.click(screen.getByTitle('Duplicate test'));

    const cases = readCases();

    expect(cases).toHaveLength(2);
    expect(cases[0]).toEqual(original);
    expect(cases[1].id).not.toBe(original.id);

    expect(cases[1]).toMatchObject({
      name: 'Case 1 (Copy)',
      stdin: original.stdin,
      expectedOutput: original.expectedOutput,
      tolerance: 0.01,
      comparisonMode: 'numeric-tolerance',
      selected: false,
    });
  });

  it('deletes an edited test and closes its editor', () => {
    render(<Harness initialCases={[makeCase()]} />);

    fireEvent.click(screen.getByRole('button', {
      name: 'Edit',
    }));

    fireEvent.click(screen.getByTitle('Delete test'));

    expect(readCases()).toEqual([]);
    expect(screen.queryByLabelText('Test Name'))
      .not.toBeInTheDocument();
  });

  it('reorders tests without changing their contents', () => {
    const cases = [makeCase(1), makeCase(2), makeCase(3)];

    render(<Harness initialCases={cases} />);

    expect(screen.getAllByTitle('Move up')[0])
      .toBeDisabled();

    expect(screen.getAllByTitle('Move down')[2])
      .toBeDisabled();

    fireEvent.click(screen.getAllByTitle('Move down')[0]);

    expect(readCases()).toEqual([
      cases[1], cases[0], cases[2],
    ]);

    fireEvent.click(screen.getAllByTitle('Move up')[1]);

    expect(readCases()).toEqual(cases);
  });
});

describe('Batch 16.4.1 - Execution controls', () => {
  it('updates selected test count when selection changes', () => {
    render(
      <Harness initialCases={[
        makeCase(1),
        makeCase(2),
      ]} />
    );

    fireEvent.click(screen.getByLabelText('Select Case 1'));

    expect(readCases()[0].selected).toBe(false);

    expect(screen.getByRole('button', {
      name: 'Run Selected (1)',
    })).toBeEnabled();

    fireEvent.click(screen.getByLabelText('Select Case 2'));

    expect(screen.getByRole('button', {
      name: 'Run Selected (0)',
    })).toBeDisabled();
  });

  it('passes the exact selected test to individual execution', () => {
    const onRunSingleTest = vi.fn();
    const cases = [makeCase(1), makeCase(2)];

    render(
      <Harness
        initialCases={cases}
        onRunSingleTest={onRunSingleTest}
      />
    );

    fireEvent.click(
      screen.getAllByTitle('Run this test')[1]
    );

    expect(onRunSingleTest)
      .toHaveBeenCalledExactlyOnceWith(cases[1]);
  });

  it('invokes selected batch execution exactly once', () => {
    const onRunSelectedTests = vi.fn();

    render(
      <Harness
        initialCases={[makeCase()]}
        onRunSelectedTests={onRunSelectedTests}
      />
    );

    fireEvent.click(screen.getByRole('button', {
      name: 'Run Selected (1)',
    }));

    expect(onRunSelectedTests).toHaveBeenCalledTimes(1);
  });

  it('disables execution for unsupported runtimes', () => {
    const onRunSingleTest = vi.fn();
    const onRunSelectedTests = vi.fn();

    render(
      <Harness
        initialCases={[makeCase()]}
        executable={false}
        onRunSingleTest={onRunSingleTest}
        onRunSelectedTests={onRunSelectedTests}
      />
    );

    const single = screen.getByTitle('Run this test');

    const selected = screen.getByRole('button', {
      name: 'Run Selected (1)',
    });

    expect(single).toBeDisabled();
    expect(selected).toBeDisabled();

    fireEvent.click(single);
    fireEvent.click(selected);

    expect(onRunSingleTest).not.toHaveBeenCalled();
    expect(onRunSelectedTests).not.toHaveBeenCalled();
  });

  it('prevents mutations while running and permits cancellation', () => {
    const onUpdate = vi.fn();
    const onCancelTests = vi.fn();

    render(
      <Harness
        initialCases={[makeCase()]}
        running
        onUpdate={onUpdate}
        onCancelTests={onCancelTests}
      />
    );

    const controls = [
      screen.getByRole('button', { name: 'Add Test' }),
      screen.getByRole('button', { name: 'Edit' }),
      screen.getByTitle('Duplicate test'),
      screen.getByTitle('Delete test'),
      screen.getByTitle('Run this test'),
      screen.getByTitle('Move up'),
      screen.getByTitle('Move down'),
      screen.getByLabelText('Select Case 1'),
      screen.getByLabelText('Import test cases'),
    ];

    for (const control of controls) {
      expect(control).toBeDisabled();
      fireEvent.click(control);
    }

    expect(onUpdate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', {
      name: 'Cancel Batch',
    }));

    expect(onCancelTests).toHaveBeenCalledTimes(1);
  });
});

describe('Batch 16.4.1 - Capacity and import correctness', () => {
  it('enforces the 50-case creation and duplication limit', () => {
    const cases = Array.from(
      { length: 50 },
      (_, i) => makeCase(i + 1)
    );

    render(<Harness initialCases={cases} />);

    expect(screen.getByRole('button', {
      name: 'Add Test',
    })).toBeDisabled();

    for (const button of screen.getAllByTitle('Duplicate test')) {
      expect(button).toBeDisabled();
    }

    expect(screen.getByLabelText('Import test cases'))
      .toBeDisabled();

    expect(screen.getByRole('status'))
      .toHaveTextContent('Test case limit reached (50)');

    expect(readCases()).toEqual(cases);
  });

  it('restores creation capacity after deletion', () => {
    const cases = Array.from(
      { length: 50 },
      (_, i) => makeCase(i + 1)
    );

    render(<Harness initialCases={cases} />);

    fireEvent.click(screen.getAllByTitle('Delete test')[0]);

    expect(readCases()).toHaveLength(49);

    fireEvent.click(screen.getByRole('button', {
      name: 'Add Test',
    }));

    expect(readCases()).toHaveLength(50);
  });

  it('imports a valid test-case array without overwriting existing tests', async () => {
    const existing = makeCase();

    render(<Harness initialCases={[existing]} />);

    importFile([
      {
        name: 'Imported Case',
        rawInput: '10',
        expectedOutput: '20',
        comparisonMode: 'exact',
        tolerance: 0,
        selected: false,
      },
    ]);

    await waitFor(() => {
      expect(readCases()).toHaveLength(2);
    });

    expect(readCases()[0]).toEqual(existing);

    expect(readCases()[1]).toMatchObject({
      name: 'Imported Case',
      stdin: '10',
      expectedOutput: '20',
      comparisonMode: 'exact',
      tolerance: 0,
      selected: false,
    });
  });

  it('imports the wrapped export format', async () => {
    render(<Harness />);

    importFile({
      algolensTestCases: 1,
      testCases: [makeCase()],
    });

    await waitFor(() => {
      expect(readCases()).toHaveLength(1);
    });

    expect(readCases()[0].name).toBe('Case 1');
    expect(readCases()[0].id).not.toBe('case-1');
  });

  it('sanitizes invalid comparison modes and tolerances', async () => {
    render(<Harness />);

    importFile([
      {
        comparisonMode: 'constructor',
        tolerance: -10,
      },
      {
        comparisonMode: 'invalid-mode',
        tolerance: 'invalid',
      },
    ]);

    await waitFor(() => {
      expect(readCases()).toHaveLength(2);
    });

    for (const tc of readCases()) {
      expect(tc.comparisonMode).toBe('trim-trailing');
      expect(tc.tolerance).toBe(1e-6);
      expect(tc.selected).toBe(true);
      expect(tc.stdin).toBe('');
      expect(tc.expectedOutput).toBe('');
    }
  });

  it('rejects malformed JSON without changing the collection', async () => {
    const original = makeCase();

    render(<Harness initialCases={[original]} />);

    importFile('{invalid json', true);

    expect(await screen.findByRole('alert'))
      .toBeInTheDocument();

    expect(readCases()).toEqual([original]);
  });

  it.each([
    { unexpected: [] },
    { testCases: false },
    [null],
    [123],
    [[]],
  ])('rejects malformed import structure', async value => {
    // Vitest may expand array rows into separate arguments.
    const payload = value === null || typeof value === 'number'
      ? [value]
      : Array.isArray(value) ? [value] : value;

    render(<Harness />);

    importFile(payload);

    expect(await screen.findByRole('alert'))
      .toBeInTheDocument();

    expect(readCases()).toEqual([]);
  });

  it('rejects overflow imports instead of silently truncating', async () => {
    const cases = Array.from(
      { length: 49 },
      (_, i) => makeCase(i + 1)
    );

    render(<Harness initialCases={cases} />);

    importFile([makeCase(50), makeCase(51)]);

    expect(await screen.findByRole('alert'))
      .toHaveTextContent(/exceeds the 50-test limit/);

    expect(readCases()).toEqual(cases);
  });

  it('rejects files larger than the import byte limit', async () => {
    render(<Harness />);

    importFile(' '.repeat(1024 * 1024 + 1), true);

    expect(screen.getByRole('alert'))
      .toHaveTextContent(/1 MiB file limit/);

    expect(readCases()).toEqual([]);
  });
});

describe('Batch 16.4.1 - Asynchronous import lifecycle', () => {
  function installDelayedReader() {
    const readers = [];

    class DelayedReader {
      constructor() {
        readers.push(this);
      }

      readAsText() {}

      finish(value) {
        this.result = JSON.stringify(value);
        this.onload();
      }
    }

    vi.stubGlobal('FileReader', DelayedReader);

    return readers;
  }

  it('reports file reader failures', () => {
    const readers = installDelayedReader();

    render(<Harness />);

    importFile([makeCase()]);

    act(() => readers[0].onerror());

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Unable to read the test case file.');

    expect(readCases()).toEqual([]);
  });

  it('reports cancelled imports', () => {
    const readers = installDelayedReader();

    render(<Harness />);

    importFile([makeCase()]);

    act(() => readers[0].onabort());

    expect(screen.getByRole('alert'))
      .toHaveTextContent('Test case import was cancelled.');

    expect(readCases()).toEqual([]);
  });

  it('discards imports that finish after newer test-case edits', () => {
    const readers = installDelayedReader();

    render(<Harness initialCases={[makeCase()]} />);

    importFile([{ name: 'Delayed Import' }]);

    fireEvent.click(screen.getByRole('button', {
      name: 'Add Test',
    }));

    const newerCases = readCases();

    act(() => readers[0].finish([
      { name: 'Delayed Import' },
    ]));

    expect(readCases()).toEqual(newerCases);

    expect(screen.queryByText('Delayed Import'))
      .not.toBeInTheDocument();
  });

  it('allows the newest import to supersede an older one', () => {
    const readers = installDelayedReader();

    render(<Harness />);

    importFile([{ name: 'Old Import' }]);
    importFile([{ name: 'New Import' }]);

    act(() => readers[1].finish([
      { name: 'New Import' },
    ]));

    act(() => readers[0].finish([
      { name: 'Old Import' },
    ]));

    expect(readCases()).toHaveLength(1);
    expect(readCases()[0].name).toBe('New Import');
  });

  it('does not update test cases after unmount', () => {
    const readers = installDelayedReader();
    const onUpdate = vi.fn();

    const view = render(<Harness onUpdate={onUpdate} />);

    importFile([makeCase()]);

    view.unmount();

    act(() => readers[0].finish([makeCase()]));

    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('Batch 16.4.1 - Execution result rendering', () => {
  it('renders passing and failing results with expected and actual values', () => {
    render(
      <Harness
        initialCases={[makeCase(1), makeCase(2)]}
        testReport={{
          results: [
            { id: 'case-1', passed: true },
            {
              id: 'case-2',
              passed: false,
              expectedOutput: 'expected-result',
              actualOutput: 'incorrect-result',
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();

    expect(screen.getByText('expected-result'))
      .toBeInTheDocument();

    expect(screen.getByText('incorrect-result'))
      .toBeInTheDocument();
  });

  it('renders execution errors and empty expected output', () => {
    render(
      <Harness
        initialCases={[makeCase()]}
        testReport={{
          results: [{
            id: 'case-1',
            passed: false,
            status: 'Runtime Error',
            expectedOutput: '',
            error: 'Synthetic execution failure',
          }],
        }}
      />
    );

    expect(screen.getByText('Runtime Error'))
      .toBeInTheDocument();

    expect(screen.getByText('(empty)'))
      .toBeInTheDocument();

    expect(screen.getByText('Synthetic execution failure'))
      .toBeInTheDocument();
  });

  it('ignores malformed report records without crashing', () => {
    render(
      <Harness
        initialCases={[makeCase()]}
        testReport={{
          results: [
            null,
            false,
            {},
            { id: 'case-1', passed: true },
          ],
        }}
      />
    );

    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(readCases()).toHaveLength(1);
  });

  it('does not attach unrelated results to the active collection', () => {
    render(
      <Harness
        initialCases={[makeCase()]}
        testReport={{
          results: [{
            id: 'unrelated-test',
            passed: false,
            error: 'Unrelated execution error',
          }],
        }}
      />
    );

    expect(screen.queryByText('Unrelated execution error'))
      .not.toBeInTheDocument();
  });
});
