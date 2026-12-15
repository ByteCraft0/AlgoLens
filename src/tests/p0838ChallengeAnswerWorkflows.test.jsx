import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  within,
} from '@testing-library/react';

import {
  ChallengeCard,
} from '../components/learning/ChallengeCard.jsx';

import {
  ANSWER_FORMATS,
} from '../learning/challengeContract.js';

function mountChallenge(answerFormat, validationRule, extra = {}) {
  const recorded = vi.fn();

  const challenge = {
    id: 'answer-workflow-test',
    algorithmId: 'bubble-sort',
    categoryKey: 'sorting',
    type: 'concept',
    difficulty: 'beginner',
    question: 'Complete the exercise.',
    learningObjective: 'Verify interactive answer workflow',
    explanation: 'Reference explanation.',
    answerFormat,
    validationRule,
    options: [
      { id: 'a', label: 'Option A' },
      { id: 'b', label: 'Option B' },
      { id: 'c', label: 'Option C' },
    ],
    hints: [],
    ...extra,
  };

  render(
    <ChallengeCard
      challenge={challenge}
      onAttemptRecorded={recorded}
    />
  );

  return recorded;
}

function submit() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Check Answer',
    })
  );
}

function retry() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Retry',
    })
  );
}

function latestAnswer(recorded, answer, correct) {
  expect(recorded).toHaveBeenLastCalledWith(
    expect.objectContaining({
      learnerAnswer: answer,
      evaluation: expect.objectContaining({
        validSubmission: true,
        isCorrect: correct,
      }),
    })
  );
}

function selectLine(number) {
  const group = screen.getByRole('radiogroup', {
    name: 'Select defective C source line',
  });

  fireEvent.click(
    within(group).getAllByRole('radio')[number - 1]
  );
}

describe('ChallengeCard complete answer workflows', () => {
  it('supports multiple selection, deselection, retry and locking', () => {
    const recorded = mountChallenge(
      ANSWER_FORMATS.MULTI_SELECT,
      { correctOptionIds: ['a', 'c'] }
    );

    const a = screen.getByRole('checkbox', {
      name: 'Option A',
    });

    const b = screen.getByRole('checkbox', {
      name: 'Option B',
    });

    const c = screen.getByRole('checkbox', {
      name: 'Option C',
    });

    submit();

    expect(recorded).not.toHaveBeenCalled();

    fireEvent.click(a);
    fireEvent.click(b);

    submit();

    latestAnswer(recorded, ['a', 'b'], false);

    expect(a).toBeDisabled();
    expect(b).toBeDisabled();
    expect(c).toBeDisabled();

    retry();

    fireEvent.click(b);
    fireEvent.click(c);

    submit();

    latestAnswer(recorded, ['a', 'c'], true);

    expect(recorded).toHaveBeenCalledTimes(2);
  });

  it('accepts false as an explicit boolean answer', () => {
    const recorded = mountChallenge(
      ANSWER_FORMATS.TRUE_FALSE,
      { correctBoolean: false }
    );

    submit();

    expect(recorded).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('radio', { name: 'True' })
    );

    submit();

    latestAnswer(recorded, true, false);

    retry();

    fireEvent.click(
      screen.getByRole('radio', { name: 'False' })
    );

    submit();

    latestAnswer(recorded, false, true);
  });

  it('supports numeric validation, tolerance and retry', () => {
    const recorded = mountChallenge(
      ANSWER_FORMATS.NUMERIC,
      {
        expectedNumber: 0,
        tolerance: 0.01,
      }
    );

    const input = screen.getByRole('spinbutton');

    submit();

    expect(recorded).not.toHaveBeenCalled();

    fireEvent.change(input, {
      target: { value: '2' },
    });

    submit();

    latestAnswer(recorded, '2', false);

    expect(input).toBeDisabled();

    retry();

    fireEvent.change(input, {
      target: { value: '0.005' },
    });

    submit();

    latestAnswer(recorded, '0.005', true);
  });

  it('supports both directions of ordering and boundary controls', () => {
    const recorded = mountChallenge(
      ANSWER_FORMATS.ORDERING,
      { correctOrder: ['c', 'b', 'a'] }
    );

    expect(
      screen.getByRole('button', {
        name: 'Move Option A up',
      })
    ).toBeDisabled();

    expect(
      screen.getByRole('button', {
        name: 'Move Option C down',
      })
    ).toBeDisabled();

    submit();

    latestAnswer(recorded, ['a', 'b', 'c'], false);

    retry();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Move Option C up',
      })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Move Option C up',
      })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Move Option A down',
      })
    );

    submit();

    latestAnswer(recorded, ['c', 'b', 'a'], true);
  });

  it('supports source-line selection and correction feedback', () => {
    const recorded = mountChallenge(
      ANSWER_FORMATS.LINE_SELECT,
      { buggyLine: 2 },
      {
        code: 'int a = 1;\nint b = 2;\nreturn a;',
        correctedLine: 'int b = 3;',
        expectedBehavior: 'Correct assignment.',
      }
    );

    submit();

    expect(recorded).not.toHaveBeenCalled();

    selectLine(1);
    submit();

    latestAnswer(recorded, 1, false);

    retry();

    selectLine(2);
    submit();

    latestAnswer(recorded, 2, true);

    expect(
      screen.getByText(/Corrected line 2:/)
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Expected behavior:/)
    ).toBeInTheDocument();
  });

  it('requires both a source line and a replacement fix', () => {
    const recorded = mountChallenge(
      ANSWER_FORMATS.LINE_AND_FIX,
      {
        buggyLine: 2,
        correctOptionId: 'b',
      },
      {
        code: 'int a = 1;\nint b = 2;\nreturn a;',
      }
    );

    selectLine(2);
    submit();

    expect(recorded).not.toHaveBeenCalled();

    const group = screen.getByRole('radiogroup', {
      name: 'Select replacement fix',
    });

    fireEvent.click(
      within(group).getByRole('radio', {
        name: 'Option A',
      })
    );

    submit();

    latestAnswer(
      recorded,
      { line: 2, fixOptionId: 'a' },
      false
    );

    retry();

    fireEvent.click(
      within(group).getByRole('radio', {
        name: 'Option B',
      })
    );

    submit();

    latestAnswer(
      recorded,
      { line: 2, fixOptionId: 'b' },
      true
    );
  });
});