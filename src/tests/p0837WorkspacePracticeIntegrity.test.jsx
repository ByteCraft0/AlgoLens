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

import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  load: vi.fn(),
  callbacks: new Map(),
}));

vi.mock('../learning/questionBankLoader.js', async importOriginal => ({
  ...await importOriginal(),
  loadChallengesForFilter: mocks.load,
}));

vi.mock('../components/learning/ChallengeCard.jsx', () => ({
  ChallengeCard: props => {
    mocks.callbacks.set(props.challenge.id, props);

    return (
      <div>
        <h3>{props.challenge.question}</h3>
        <button
          type="button"
          onClick={() => props.onAttemptRecorded?.({
            challenge: props.challenge,
            learnerAnswer: 'a',
            evaluation: {
              isCorrect: true,
              validSubmission: true,
              correctSummary: 'A',
            },
            hintsUsed: 0,
          })}
        >
          Record {props.challenge.id}
        </button>
      </div>
    );
  },
}));

import {
  WorkspacePracticeTab,
} from '../components/learning/WorkspacePracticeTab.jsx';

import {
  setActiveAccountScope,
} from '../services/storageService.js';

import {
  getLearningAttempts,
  getMistakeHistory,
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

function challenge(algorithmId, id = algorithmId) {
  return {
    id,
    algorithmId,
    categoryKey: 'sorting',
    type: 'concept',
    difficulty: 'beginner',
    learningObjective: 'Test workspace ownership',
    question: `Question ${id}`,
    answerFormat: 'single-choice',
    explanation: 'Answer A.',
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
    validationRule: {
      correctOptionId: 'a',
    },
    hints: [],
  };
}

const bubble = challenge('bubble-sort');
const insertion = challenge('insertion-sort');

function workspace(algorithmId = 'bubble-sort', predictionContext = null) {
  return (
    <MemoryRouter>
      <WorkspacePracticeTab
        algorithmId={algorithmId}
        categoryKey="sorting"
        predictionContext={predictionContext}
      />
    </MemoryRouter>
  );
}

async function mountWorkspace() {
  const view = render(workspace());

  await screen.findByRole('heading', {
    name: 'Question bubble-sort',
  });

  return view;
}

function invoke(props, overrides = {}) {
  props.onAttemptRecorded({
    challenge: props.challenge,
    learnerAnswer: 'a',
    evaluation: {
      validSubmission: true,
      isCorrect: true,
      correctSummary: 'A',
    },
    hintsUsed: 0,
    ...overrides,
  });
}

describe('Batch 4 - Workspace Practice integrity', () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveAccountScope('workspace-test-a');

    mocks.callbacks.clear();
    mocks.load.mockReset();

    mocks.load.mockImplementation(
      async ({ algorithmId }) =>
        algorithmId === 'insertion-sort'
          ? [insertion]
          : [bubble]
    );
  });

  afterEach(() => {
    cleanup();
    setActiveAccountScope(null);
    localStorage.clear();
  });

  it('loads challenges for the requested algorithm', async () => {
    await mountWorkspace();

    expect(mocks.load).toHaveBeenCalledWith({
      algorithmId: 'bubble-sort',
    });

    expect(
      screen.getByRole('heading', {
        name: 'Question bubble-sort',
      })
    ).toBeInTheDocument();
  });

  it('records an active valid answer', async () => {
    await mountWorkspace();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Record bubble-sort',
      })
    );

    expect(getLearningAttempts()).toHaveLength(1);
    expect(getLearningAttempts()[0].algorithmId)
      .toBe('bubble-sort');
  });

  it('rejects invalid submissions', async () => {
    await mountWorkspace();

    const props = mocks.callbacks.get('bubble-sort');

    act(() => {
      invoke(props, {
        evaluation: {
          validSubmission: false,
          isCorrect: false,
        },
      });
    });

    expect(getLearningAttempts()).toHaveLength(0);
    expect(getMistakeHistory()).toHaveLength(0);
  });

  it('records an incorrect answer as a mistake', async () => {
    await mountWorkspace();

    const props = mocks.callbacks.get('bubble-sort');

    act(() => {
      invoke(props, {
        learnerAnswer: 'b',
        evaluation: {
          validSubmission: true,
          isCorrect: false,
          correctSummary: 'A',
        },
      });
    });

    expect(getLearningAttempts()).toHaveLength(1);
    expect(getMistakeHistory()).toHaveLength(1);
    expect(getMistakeHistory()[0].challengeId)
      .toBe('bubble-sort');
  });

  it('rejects an answer for a different algorithm', async () => {
    await mountWorkspace();

    const props = mocks.callbacks.get('bubble-sort');

    act(() => {
      invoke(props, {
        challenge: insertion,
      });
    });

    expect(getLearningAttempts()).toHaveLength(0);
  });

  it('filters out unrelated challenge results', async () => {
    mocks.load.mockResolvedValueOnce([
      insertion,
      bubble,
    ]);

    await mountWorkspace();

    expect(
      screen.queryByRole('heading', {
        name: 'Question insertion-sort',
      })
    ).toBeNull();
  });

  it('hides previous challenges during algorithm changes', async () => {
    const view = await mountWorkspace();
    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    view.rerender(workspace('insertion-sort'));

    expect(
      screen.queryByRole('heading', {
        name: 'Question bubble-sort',
      })
    ).toBeNull();

    await act(async () => {
      gate.resolve([insertion]);
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Question insertion-sort',
      })
    ).toBeInTheDocument();
  });

  it('ignores obsolete algorithm loading results', async () => {
    const view = await mountWorkspace();
    const gate = deferred();

    mocks.load.mockReturnValueOnce(gate.promise);

    view.rerender(workspace('insertion-sort'));

    await waitFor(() => {
      expect(mocks.load).toHaveBeenCalledTimes(2);
    });

    view.rerender(workspace('bubble-sort'));

    await screen.findByRole('heading', {
      name: 'Question bubble-sort',
    });

    await act(async () => {
      gate.resolve([insertion]);
    });

    expect(
      screen.queryByRole('heading', {
        name: 'Question insertion-sort',
      })
    ).toBeNull();
  });

  it('rejects callbacks from the previous algorithm', async () => {
    const view = await mountWorkspace();
    const previous = mocks.callbacks.get('bubble-sort');

    view.rerender(workspace('insertion-sort'));

    await screen.findByRole('heading', {
      name: 'Question insertion-sort',
    });

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
  });

  it('does not revive old callbacks after switching back', async () => {
    const view = await mountWorkspace();
    const previous = mocks.callbacks.get('bubble-sort');

    view.rerender(workspace('insertion-sort'));

    await screen.findByRole('heading', {
      name: 'Question insertion-sort',
    });

    view.rerender(workspace('bubble-sort'));

    await screen.findByRole('heading', {
      name: 'Question bubble-sort',
    });

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);

    act(() => {
      invoke(mocks.callbacks.get('bubble-sort'));
    });

    expect(getLearningAttempts()).toHaveLength(1);
  });

  it('rejects callbacks belonging to another account', async () => {
    await mountWorkspace();

    const previous = mocks.callbacks.get('bubble-sort');

    act(() => {
      setActiveAccountScope('workspace-test-b');
    });

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);

    act(() => {
      invoke(mocks.callbacks.get('bubble-sort'));
    });

    expect(getLearningAttempts()).toHaveLength(1);

    act(() => {
      setActiveAccountScope('workspace-test-a');
    });

    expect(getLearningAttempts()).toHaveLength(0);
  });

  it('does not revive callbacks after switching accounts twice', async () => {
    await mountWorkspace();

    const previous = mocks.callbacks.get('bubble-sort');

    act(() => {
      setActiveAccountScope('workspace-test-b');
    });

    act(() => {
      setActiveAccountScope('workspace-test-a');
    });

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
  });

  it('rejects callbacks after unmount', async () => {
    const view = await mountWorkspace();
    const previous = mocks.callbacks.get('bubble-sort');

    view.unmount();

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
  });

  it('reports rejected challenge loading', async () => {
    mocks.load.mockRejectedValueOnce(
      new Error('Load failed')
    );

    render(workspace());

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent(
      'Unable to load practice challenges.'
    );
  });

  it('rejects malformed challenge collections', async () => {
    mocks.load.mockResolvedValueOnce({
      invalid: true,
    });

    render(workspace());

    expect(
      await screen.findByRole('alert')
    ).toBeInTheDocument();
  });

  it('recovers from a loading failure on algorithm change', async () => {
    mocks.load.mockRejectedValueOnce(
      new Error('Unavailable')
    );

    const view = render(workspace());

    await screen.findByRole('alert');

    view.rerender(workspace('insertion-sort'));

    await screen.findByRole('heading', {
      name: 'Question insertion-sort',
    });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  function predictionContext(
    frames = [
      { opType: 'compare', state: [5, 2] },
      { opType: 'swap', state: [2, 5] },
      { opType: 'compare', state: [2, 5] },
    ],
    stepIndex = 0
  ) {
    return {
      frames,
      stepIndex,
      onStepForward: vi.fn(),
    };
  }

  function predictionProps() {
    const props = [...mocks.callbacks.values()]
      .filter(item => item.compact);

    expect(props.length).toBeGreaterThan(0);

    return props[props.length - 1];
  }

  function revealButton() {
    return screen.queryByRole('button', {
      name: /Resume & Reveal Next Step/i,
    });
  }

  async function mountPrediction(context) {
    const view = render(workspace('bubble-sort', context));

    await screen.findByRole('heading', {
      name: 'Question bubble-sort',
    });

    return view;
  }

  it('records a current prediction and enables reveal', async () => {
    const context = predictionContext();

    await mountPrediction(context);

    act(() => invoke(predictionProps()));

    expect(getLearningAttempts()).toHaveLength(1);
    expect(revealButton()).toBeInTheDocument();

    fireEvent.click(revealButton());

    expect(context.onStepForward).toHaveBeenCalledTimes(1);
  });

  it('does not unlock reveal for an invalid prediction', async () => {
    await mountPrediction(predictionContext());

    act(() => invoke(predictionProps(), {
      evaluation: {
        validSubmission: false,
        isCorrect: true,
      },
    }));

    expect(getLearningAttempts()).toHaveLength(0);
    expect(revealButton()).toBeNull();
  });

  it('rejects a prediction from an earlier execution step', async () => {
    const context = predictionContext();
    const view = await mountPrediction(context);

    const previous = predictionProps();

    view.rerender(workspace('bubble-sort', {
      ...context,
      stepIndex: 1,
    }));

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
    expect(revealButton()).toBeNull();
  });

  it('rejects an obsolete trace even when its step and ID repeat', async () => {
    const context = predictionContext();
    const view = await mountPrediction(context);

    const previous = predictionProps();

    view.rerender(workspace(
      'bubble-sort',
      predictionContext([
        { opType: 'compare', state: [9, 1] },
        { opType: 'swap', state: [1, 9] },
      ])
    ));

    const current = predictionProps();

    expect(current.challenge.id).toBe(previous.challenge.id);

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
    expect(revealButton()).toBeNull();

    act(() => invoke(current));

    expect(getLearningAttempts()).toHaveLength(1);
    expect(revealButton()).toBeInTheDocument();
  });

  it('remounts the prediction card when the trace changes', async () => {
    const context = predictionContext();
    const view = await mountPrediction(context);

    const id = predictionProps().challenge.id;

    const previousButton = screen.getByRole('button', {
      name: `Record ${id}`,
    });

    view.rerender(workspace(
      'bubble-sort',
      predictionContext([...context.frames])
    ));

    const currentButton = screen.getByRole('button', {
      name: `Record ${id}`,
    });

    expect(currentButton).not.toBe(previousButton);
  });

  it('preserves solved state when only the context wrapper changes', async () => {
    const context = predictionContext();
    const view = await mountPrediction(context);

    act(() => invoke(predictionProps()));

    view.rerender(workspace('bubble-sort', {
      ...context,
    }));

    expect(revealButton()).toBeInTheDocument();
  });

  it('rejects live predictions from an obsolete account', async () => {
    await mountPrediction(predictionContext());

    const previous = predictionProps();

    act(() => setActiveAccountScope('workspace-test-b'));

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
    expect(revealButton()).toBeNull();
  });

  it('rejects live predictions after unmount', async () => {
    const view = await mountPrediction(predictionContext());

    const previous = predictionProps();

    view.unmount();

    act(() => invoke(previous));

    expect(getLearningAttempts()).toHaveLength(0);
  });
});
