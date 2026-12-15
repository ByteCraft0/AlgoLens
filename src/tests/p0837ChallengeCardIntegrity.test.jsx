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
} from '@testing-library/react';

import {
  ChallengeCard,
} from '../components/learning/ChallengeCard.jsx';

import {
  ANSWER_FORMATS,
} from '../learning/challengeContract.js';

function challenge(overrides = {}) {
  return {
    id: 'integrity-choice',
    algorithmId: 'bubble-sort',
    categoryKey: 'sorting',
    type: 'concept',
    difficulty: 'beginner',
    question: 'Select the correct answer.',
    learningObjective: 'Verify answer integrity.',
    answerFormat: ANSWER_FORMATS.SINGLE_CHOICE,
    options: [
      { id: 'a', label: 'Correct answer' },
      { id: 'b', label: 'Incorrect answer' },
    ],
    validationRule: {
      correctOptionId: 'a',
    },
    explanation: 'Option A is correct.',
    hints: [],
    ...overrides,
  };
}

function submit() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Check Answer',
    })
  );
}

function select(name) {
  fireEvent.click(
    screen.getByRole('radio', { name })
  );
}

describe('Batch 4 - ChallengeCard integrity', () => {
  it('renders no card when challenge is absent', () => {
    const view = render(
      <ChallengeCard challenge={null} />
    );

    expect(view.container.firstChild).toBeNull();
  });

  it('does not record an incomplete answer', () => {
    const recorded = vi.fn();

    render(
      <ChallengeCard
        challenge={challenge()}
        onAttemptRecorded={recorded}
      />
    );

    submit();

    expect(recorded).not.toHaveBeenCalled();
    expect(screen.getByRole('status'))
      .toBeInTheDocument();
  });

  it('records a valid answer exactly once', () => {
    const recorded = vi.fn();

    render(
      <ChallengeCard
        challenge={challenge()}
        onAttemptRecorded={recorded}
      />
    );

    select('Correct answer');

    const form =
      screen.getByRole('button', {
        name: 'Check Answer',
      }).closest('form');

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(recorded).toHaveBeenCalledTimes(1);

    expect(
      recorded.mock.calls[0][0].learnerAnswer
    ).toBe('a');
  });

  it('locks answer controls after a valid submission', () => {
    render(
      <ChallengeCard challenge={challenge()} />
    );

    select('Correct answer');
    submit();

    expect(
      screen.getByRole('radio', {
        name: 'Correct answer',
      })
    ).toBeDisabled();

    expect(
      screen.getByRole('radio', {
        name: 'Incorrect answer',
      })
    ).toBeDisabled();

    expect(
      screen.getByRole('button', {
        name: 'Check Answer',
      })
    ).toBeDisabled();
  });

  it('permits a corrected incomplete submission', () => {
    const recorded = vi.fn();

    render(
      <ChallengeCard
        challenge={challenge()}
        onAttemptRecorded={recorded}
      />
    );

    submit();

    select('Correct answer');
    submit();

    expect(recorded).toHaveBeenCalledTimes(1);
  });

  it('resets answer ownership when the challenge changes', () => {
    const recorded = vi.fn();

    const view = render(
      <ChallengeCard
        challenge={challenge()}
        onAttemptRecorded={recorded}
      />
    );

    select('Correct answer');
    submit();

    view.rerender(
      <ChallengeCard
        challenge={challenge({
          id: 'replacement-challenge',
        })}
        onAttemptRecorded={recorded}
      />
    );

    expect(
      screen.getByRole('radio', {
        name: 'Correct answer',
      })
    ).not.toBeChecked();

    expect(
      screen.getByRole('button', {
        name: 'Check Answer',
      })
    ).not.toBeDisabled();

    select('Correct answer');
    submit();

    expect(recorded).toHaveBeenCalledTimes(2);
  });

  it('passes Skip and Next actions to the parent', () => {
    const skip = vi.fn();
    const next = vi.fn();

    render(
      <ChallengeCard
        challenge={challenge()}
        onSkip={skip}
        onNext={next}
        showNextButton
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Skip' })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Next Challenge',
      })
    );

    expect(skip).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(1);
  });
});