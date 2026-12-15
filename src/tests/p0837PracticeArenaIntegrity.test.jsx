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
  waitFor,
  act,
  cleanup,
} from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  load: vi.fn(),
  save: vi.fn(),
}));

vi.mock('../learning/questionBankLoader.js', async importOriginal => {
  const actual = await importOriginal();

  return {
    ...actual,
    loadChallengesForFilter: mocks.load,
  };
});

vi.mock('../learning/learningStorage.js', async importOriginal => {
  const actual = await importOriginal();

  return {
    ...actual,
    savePracticeSessionSnapshot: (...args) => {
      mocks.save(...args);
      return actual.savePracticeSessionSnapshot(...args);
    },
  };
});

import PracticeArenaPage from '../pages/PracticeArenaPage.jsx';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

import {
  getSavedPracticeSessions,
} from '../learning/learningStorage.js';

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });

  return { promise, resolve, reject };
}

function challenge(id, categoryKey = 'sorting') {
  return {
    id,
    algorithmId: categoryKey === 'sorting'
      ? 'bubble-sort'
      : 'linear-search',
    categoryKey,
    type: 'concept',
    difficulty: 'beginner',
    question: `Question ${id}`,
    learningObjective: 'Independent verification',
    tags: ['integrity'],
    answerFormat: 'single-choice',
    options: [
      { id: 'a', label: 'Answer A', text: 'Answer A' },
      { id: 'b', label: 'Answer B', text: 'Answer B' },
    ],
    correctAnswer: 'a',
    explanation: 'Answer A is correct.',
    hints: [],
  };
}

const sorting = [
  challenge('sorting-one'),
  challenge('sorting-two'),
];

const searching = [
  challenge('searching-one', 'searching'),
];

async function loadArena() {
  const view = render(<PracticeArenaPage />);

  await waitFor(() => {
    expect(
      screen.getByRole('button', {
        name: /Start Session/i,
      }).disabled
    ).toBe(false);
  });

  return view;
}

function guidedTab() {
  fireEvent.click(
    screen.getByRole('tab', {
      name: 'Guided Practice',
    })
  );
}

function startRevision() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Start Revision Session',
    })
  );
}

function startFiltered() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Start Filtered Session',
    })
  );
}

describe('Batch 4 - Practice Arena integrity', () => {
  beforeEach(() => {
    localStorage.clear();

    setActiveAccountScope('arena-test-a');

    mocks.load.mockReset();
    mocks.save.mockReset();

    mocks.load.mockResolvedValue(sorting);
  });

  afterEach(() => {
    cleanup();
    setActiveAccountScope(null);
    localStorage.clear();
  });

  it('does not expose stale challenges during a filter request', async () => {
    await loadArena();

    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    fireEvent.change(
      screen.getByLabelText('Category filter'),
      { target: { value: 'searching' } }
    );

    expect(
      screen.getByRole('button', {
        name: /Start Session/i,
      }).disabled
    ).toBe(true);

    expect(
      screen.queryAllByText('Question sorting-one')
    ).toHaveLength(0);

    await act(async () => {
      gate.resolve(searching);
    });

    expect(
      screen.getByRole('button', {
        name: /Start Session/i,
      }).disabled
    ).toBe(false);

    expect(
      screen.getAllByText('Question searching-one')
        .length
    ).toBeGreaterThan(0);
  });

  it('ignores an obsolete filter result', async () => {
    await loadArena();

    const oldGate = deferred();
    const newGate = deferred();

    mocks.load
      .mockReturnValueOnce(oldGate.promise)
      .mockReturnValueOnce(newGate.promise);

    fireEvent.change(
      screen.getByLabelText('Category filter'),
      { target: { value: 'sorting' } }
    );

    await waitFor(() => {
      expect(mocks.load).toHaveBeenCalledTimes(2);
    });

    fireEvent.change(
      screen.getByLabelText('Category filter'),
      { target: { value: 'searching' } }
    );

    await waitFor(() => {
      expect(mocks.load).toHaveBeenCalledTimes(3);
    });

    await act(async () => {
      newGate.resolve(searching);
    });

    await act(async () => {
      oldGate.resolve(sorting);
    });

    expect(
      screen.queryAllByText('Question sorting-one')
    ).toHaveLength(0);

    expect(
      screen.getAllByText('Question searching-one')
        .length
    ).toBeGreaterThan(0);
  });

  it('reports a failed challenge request', async () => {
    mocks.load.mockRejectedValueOnce(
      new Error('Loading failed')
    );

    render(<PracticeArenaPage />);

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain('Unable to load challenges');

    expect(
      screen.getByRole('button', {
        name: /Start Session/i,
      }).disabled
    ).toBe(true);
  });

  it('rejects malformed challenge collections', async () => {
    mocks.load.mockResolvedValueOnce({
      invalid: true,
    });

    render(<PracticeArenaPage />);

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain('Unable to load challenges');
  });

  it('recovers after a failed filter request', async () => {
    mocks.load
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce(searching);

    render(<PracticeArenaPage />);

    await screen.findByRole('alert');

    fireEvent.change(
      screen.getByLabelText('Category filter'),
      { target: { value: 'searching' } }
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: /Start Session/i,
        }).disabled
      ).toBe(false);
    });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('creates a filtered session and saves it', async () => {
    await loadArena();

    guidedTab();
    startFiltered();

    expect(
      await screen.findByText(/Question 1 of 2/)
    ).toBeInTheDocument();

    expect(mocks.save).toHaveBeenCalledTimes(1);

    expect(getSavedPracticeSessions()).toHaveLength(1);
  });

  it('pauses and resumes an active session', async () => {
    await loadArena();

    guidedTab();
    startFiltered();

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Pause',
      })
    );

    expect(
      screen.getByText('Practice Session Paused')
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Resume',
      })
    );

    expect(
      screen.queryByText('Practice Session Paused')
    ).toBeNull();

    expect(
      screen.getByRole('button', {
        name: 'Pause',
      })
    ).toBeInTheDocument();

    expect(mocks.save).toHaveBeenCalledTimes(3);
  });

  it('clears the active session after account change', async () => {
    await loadArena();

    guidedTab();
    startFiltered();

    expect(
      await screen.findByText(/Question 1 of 2/)
    ).toBeInTheDocument();

    act(() => {
      setActiveAccountScope('arena-test-b');
    });

    expect(
      screen.queryByText(/Question 1 of 2/)
    ).toBeNull();

    expect(getSavedPracticeSessions()).toHaveLength(0);

    expect(
      screen.getByRole('tab', {
        name: 'Challenge Browser',
      }).getAttribute('aria-selected')
    ).toBe('true');

    act(() => {
      setActiveAccountScope('arena-test-a');
    });

    expect(getSavedPracticeSessions()).toHaveLength(1);
  });

  it('rejects a revision session with no matching recommendations', async () => {
    await loadArena();

    guidedTab();
    startRevision();

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain('No matching revision challenges');

    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('reports a rejected revision request', async () => {
    await loadArena();

    mocks.load.mockRejectedValueOnce(
      new Error('Revision loading failed')
    );

    guidedTab();
    startRevision();

    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain('Revision loading failed');

    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('ignores pending revision results after account change', async () => {
    await loadArena();

    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    guidedTab();
    startRevision();

    act(() => {
      setActiveAccountScope('arena-test-b');
    });

    await act(async () => {
      gate.resolve(sorting);
    });

    expect(mocks.save).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(getSavedPracticeSessions()).toHaveLength(0);
  });

  it('ignores obsolete revision rejection after account change', async () => {
    await loadArena();

    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    guidedTab();
    startRevision();

    act(() => {
      setActiveAccountScope('arena-test-b');
    });

    await act(async () => {
      gate.reject(new Error('Obsolete failure'));
    });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('invalidates a revision request when navigating away', async () => {
    await loadArena();

    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    guidedTab();
    startRevision();

    fireEvent.click(
      screen.getByRole('tab', {
        name: 'Challenge Browser',
      })
    );

    await act(async () => {
      gate.resolve(sorting);
    });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it('preserves a newer session when an old request settles', async () => {
    await loadArena();

    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    guidedTab();
    startRevision();
    startFiltered();

    const saved = getSavedPracticeSessions();

    expect(saved).toHaveLength(1);

    await act(async () => {
      gate.resolve(sorting);
    });

    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect(getSavedPracticeSessions()[0].id)
      .toBe(saved[0].id);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not persist pending revision work after unmount', async () => {
    const view = await loadArena();

    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    guidedTab();
    startRevision();

    view.unmount();

    await act(async () => {
      gate.resolve(sorting);
    });

    expect(mocks.save).not.toHaveBeenCalled();
  });
});