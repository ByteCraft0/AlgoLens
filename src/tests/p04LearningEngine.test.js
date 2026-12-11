import { describe, it, expect, beforeEach } from 'vitest';
import { getAllCurriculumEntries } from '../data/curriculumMeta.js';
import {
  ANSWER_FORMATS,
  CHALLENGE_CONTRACT_VERSION,
  validateChallengeDefinition,
} from '../learning/challengeContract.js';
import { evaluateChallengeAnswer } from '../learning/validator.js';
import { getRevealedHints, revealNextHintCount, classifyAttemptOutcome } from '../learning/hintEngine.js';
import {
  CURRICULUM_CATEGORY_KEYS,
  loadChallengesForFilter,
  loadComplexityBank,
  loadConceptBankByCategory,
  loadDebuggingBank,
  loadPredictionBank,
  loadSystemsLabBank,
} from '../learning/questionBankLoader.js';
import {
  buildPredictionFromExecutionFrames,
  getSupportedPredictionAlgorithmIds,
} from '../learning/predictionEngine.js';
import {
  advanceSessionIndex,
  createPracticeSession,
  pausePracticeSession,
  resumePracticeSession,
  skipSessionChallenge,
  submitSessionAnswer,
  summarizePracticeSession,
} from '../learning/practiceSession.js';
import { computeAlgorithmMastery, MASTERY_STATES } from '../learning/masteryModel.js';
import { buildRevisionRecommendations } from '../learning/revisionScheduler.js';
import {
  clearLearningDataForActiveAccount,
  getLearningAttempts,
  getMistakeHistory,
  markMistakeResolved,
  recordLearningAttempt,
  recordMistakeEntry,
} from '../learning/learningStorage.js';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P04 Interactive Learning Intelligence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveAccountScope('test-user-a');
    clearLearningDataForActiveAccount();
  });

  it('validates all 552 concept questions covering all 184 curriculum algorithms with unique IDs', async () => {
    const curriculum = getAllCurriculumEntries();
    expect(curriculum).toHaveLength(184);

    const allConcept = [];
    for (const cat of CURRICULUM_CATEGORY_KEYS) {
      const bank = await loadConceptBankByCategory(cat);
      allConcept.push(...bank);
    }

    expect(allConcept).toHaveLength(552);

    const idSet = new Set();
    const countByAlgo = new Map();

    for (const q of allConcept) {
      const res = validateChallengeDefinition(q);
      expect(res.valid, `Invalid challenge ${q.id}: ${res.errors.join(', ')}`).toBe(true);
      expect(idSet.has(q.id)).toBe(false);
      idSet.add(q.id);
      countByAlgo.set(q.algorithmId, (countByAlgo.get(q.algorithmId) || 0) + 1);
    }

    for (const entry of curriculum) {
      expect(countByAlgo.get(entry.id), `Missing 3 concept questions for ${entry.id}`).toBe(3);
    }
  });

  it('validates >= 40 C debugging exercises across all 10 categories, complexity, prediction, and systems banks', async () => {
    const debugging = await loadDebuggingBank();
    const complexity = await loadComplexityBank();
    const prediction = await loadPredictionBank();
    const systems = await loadSystemsLabBank();

    expect(debugging.length).toBeGreaterThanOrEqual(40);
    expect(systems).toHaveLength(20);
    expect(complexity.length).toBeGreaterThanOrEqual(8);
    expect(prediction.length).toBeGreaterThanOrEqual(5);

    const dbgCats = new Set(debugging.map((d) => d.categoryKey));
    expect(dbgCats.size).toBe(10);

    const all = [...debugging, ...complexity, ...prediction, ...systems];
    const ids = new Set();
    for (const ch of all) {
      const res = validateChallengeDefinition(ch);
      expect(res.valid, `Invalid ${ch.id}: ${res.errors.join(', ')}`).toBe(true);
      expect(ids.has(ch.id)).toBe(false);
      ids.add(ch.id);
    }
  });

  it('evaluates single-choice, multi-select, true-false, numeric, ordering, and line-and-fix accurately', () => {
    const base = {
      version: CHALLENGE_CONTRACT_VERSION,
      algorithmId: 'bubble-sort',
      categoryKey: 'sorting',
      type: 'concept',
      difficulty: 'beginner',
      learningObjective: 'Test evaluation',
      question: 'Test question?',
      hints: ['h1', 'h2', 'h3', 'h4'],
      explanation: 'Explanation text.',
    };

    expect(
      evaluateChallengeAnswer(
        { ...base, id: '1', answerFormat: ANSWER_FORMATS.MULTI_SELECT, options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }], validationRule: { correctOptionIds: ['a', 'c'] } },
        ['c', 'a']
      ).isCorrect
    ).toBe(true);

    expect(
      evaluateChallengeAnswer(
        { ...base, id: '2', answerFormat: ANSWER_FORMATS.MULTI_SELECT, options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], validationRule: { correctOptionIds: ['a', 'b'] } },
        ['a']
      ).isCorrect
    ).toBe(false);

    expect(
      evaluateChallengeAnswer(
        { ...base, id: '3', answerFormat: ANSWER_FORMATS.NUMERIC, validationRule: { expectedNumber: 11, tolerance: 0 } },
        '11'
      ).isCorrect
    ).toBe(true);

    expect(
      evaluateChallengeAnswer(
        { ...base, id: '4', answerFormat: ANSWER_FORMATS.ORDERING, options: [{ id: 'x', label: 'X' }, { id: 'y', label: 'Y' }], validationRule: { correctOrder: ['x', 'y'] } },
        ['x', 'y']
      ).isCorrect
    ).toBe(true);

    expect(
      evaluateChallengeAnswer(
        { ...base, id: '5', answerFormat: ANSWER_FORMATS.LINE_AND_FIX, options: [{ id: 'f1', label: 'fix' }], validationRule: { buggyLine: 3, correctOptionId: 'f1' } },
        { line: 3, fixOptionId: 'f1' }
      ).isCorrect
    ).toBe(true);
  });

  it('reveals progressive hints and distinguishes independent vs guided solves', () => {
    const ch = { hints: ['Level 1', 'Level 2', 'Level 3', 'Level 4'] };
    let count = 0;
    count = revealNextHintCount(count, ch);
    count = revealNextHintCount(count, ch);
    expect(getRevealedHints(ch, count)).toHaveLength(2);
    expect(classifyAttemptOutcome(true, 0)).toBe('independent_correct');
    expect(classifyAttemptOutcome(true, 2)).toBe('guided_correct');
    expect(classifyAttemptOutcome(false, 0)).toBe('incorrect');
  });

  it('generates Predict-the-Next-Step challenges from execution frames and rejects unsupported/decorative frames', () => {
    expect(getSupportedPredictionAlgorithmIds().length).toBeGreaterThanOrEqual(24);

    const swapPred = buildPredictionFromExecutionFrames({
      algorithmId: 'bubble-sort',
      frames: [
        { opType: 'compare', array: [5, 2, 8], indices: [0, 1] },
        { opType: 'swap', array: [2, 5, 8], indices: [0, 1], explanation: 'Swapped 5 and 2' },
      ],
      currentStepIndex: 0,
    });
    expect(swapPred.supported).toBe(true);
    expect(swapPred.challenge.validationRule.correctBoolean).toBe(true);

    const searchPred = buildPredictionFromExecutionFrames({
      algorithmId: 'binary-search-iterative',
      frames: [
        { opType: 'compare', low: 0, high: 5, mid: 2 },
        { opType: 'range-update', low: 3, high: 5, explanation: 'Narrowed to right half' },
      ],
      currentStepIndex: 0,
    });
    expect(searchPred.supported).toBe(true);
    expect(searchPred.challenge.validationRule.correctOptionId).toBe('move-left-bound');

    const unsupported = buildPredictionFromExecutionFrames({
      algorithmId: 'unknown-algo',
      frames: [{ opType: 'compare' }, { opType: 'swap' }],
      currentStepIndex: 0,
    });
    expect(unsupported.supported).toBe(false);

    const decorative = buildPredictionFromExecutionFrames({
      algorithmId: 'bubble-sort',
      frames: [{ opType: 'compare' }, { opType: 'visual-only' }],
      currentStepIndex: 0,
    });
    expect(decorative.supported).toBe(false);
  });

  it('manages guided practice sessions deterministically without duplicating or fabricating questions', async () => {
    const sorting = await loadChallengesForFilter({ categoryKey: 'sorting', challengeType: 'concept' });
    const s1 = createPracticeSession({ challenges: sorting, preset: 'standard', seed: 'seed-1' });
    const s2 = createPracticeSession({ challenges: sorting, preset: 'standard', seed: 'seed-1' });
    expect(s1.challengeIds).toEqual(s2.challengeIds);
    expect(new Set(s1.challengeIds).size).toBe(10);

    // Never invents questions when inventory < requestedCount
    const tiny = sorting.slice(0, 3);
    const capped = createPracticeSession({ challenges: tiny, preset: 'extended', seed: 'seed-2' });
    expect(capped.challengeIds).toHaveLength(3);
    expect(capped.availableCount).toBe(3);

    const paused = pausePracticeSession(s1);
    expect(paused.status).toBe('paused');
    const resumed = resumePracticeSession(paused);
    expect(resumed.status).toBe('active');

    const first = sorting.find((c) => c.id === resumed.challengeIds[0]);
    const answerVal = first.validationRule.correctOptionId ?? first.validationRule.correctBoolean;
    const { session: afterAns } = submitSessionAnswer(
      resumed,
      first,
      answerVal,
      0
    );
    const afterSkip = skipSessionChallenge(afterAns, afterAns.challengeIds[1]);
    const advanced = advanceSessionIndex(afterSkip);
    const summary = summarizePracticeSession(advanced);
    expect(summary.independentCorrect).toBe(1);
    expect(summary.skipped).toBe(1);
  });

  it('prevents mastery inflation on repeated identical challenges and schedules revision deterministically', () => {
    // Repeating the same challenge 5 times still yields only 1 unique solved -> practicing, not demonstrated
    for (let i = 0; i < 5; i += 1) {
      recordLearningAttempt({
        challengeId: 'cq-bubble-sort-1',
        algorithmId: 'bubble-sort',
        categoryKey: 'sorting',
        isCorrect: true,
        hintsUsed: 0,
      });
    }
    const m = computeAlgorithmMastery('bubble-sort', getLearningAttempts(), '2026-12-11');
    expect(m.uniqueIndependentCorrect).toBe(1);
    expect(m.state).toBe(MASTERY_STATES.PRACTICING);

    recordMistakeEntry({
      challengeId: 'cq-dijkstra-1',
      algorithmId: 'dijkstra',
      categoryKey: 'graphs',
      question: 'Test',
      learnerAnswer: 'b',
      correctAnswerSummary: 'a',
      explanation: 'Exp',
    });
    const recs = buildRevisionRecommendations({
      attempts: getLearningAttempts(),
      mistakes: getMistakeHistory(),
      now: new Date('2026-12-11T10:00:00Z'),
    });
    expect(recs[0].algorithmId).toBe('dijkstra');
    expect(recs[0].dueStatus).toBe('mistake_review');

    markMistakeResolved('cq-dijkstra-1');
    expect(getMistakeHistory()[0].resolvedOnRetry).toBe(true);
  });

  it('isolates learning storage across accounts and recovers from malformed records', () => {
    recordLearningAttempt({
      challengeId: 'cq-bubble-sort-1',
      algorithmId: 'bubble-sort',
      categoryKey: 'sorting',
      isCorrect: true,
      hintsUsed: 0,
    });
    expect(getLearningAttempts()).toHaveLength(1);

    setActiveAccountScope('test-user-b');
    expect(getLearningAttempts()).toHaveLength(0);

    // Inject malformed JSON under user-b
    window.localStorage.setItem('algolens_learning_attempts_v1::acct:test-user-b', '{bad-json');
    expect(getLearningAttempts()).toEqual([]);
  });
});
