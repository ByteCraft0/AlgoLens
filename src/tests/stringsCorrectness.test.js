import { describe, expect, it } from 'vitest';
import { STRING_CATALOGUE } from '../algorithms/strings/catalogue.js';
import { loadStringAdapter, validateStringArgs } from '../algorithms/strings/adapter.js';
import { loadAdapterById, searchRegistry } from '../algorithms/registry.js';
import { validateAdapter, validateFrames, validateFrameSemantics } from '../engine/frameValidator.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

// Independent reference oracles (not derived from implementations under test)
function oracleMatch(text, pattern) {
  if (pattern === '') {
    const all = [];
    for (let i = 0; i <= text.length; i++) all.push(i);
    return all;
  }
  const out = [];
  for (let i = 0; i <= text.length - pattern.length; i++) {
    let ok = true;
    for (let j = 0; j < pattern.length; j++) {
      if (text[i + j] !== pattern[j]) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(i);
  }
  return out;
}

function oraclePalindrome(text) {
  if (text.length === 0) return { start: 0, end: 0, length: 0, substring: '' };
  let bestStart = 0;
  let bestLen = 1;
  for (let i = 0; i < text.length; i++) {
    for (let j = i + 1; j <= text.length; j++) {
      const sub = text.slice(i, j);
      const rev = sub.split('').reverse().join('');
      if (sub === rev && sub.length > bestLen) {
        bestStart = i;
        bestLen = sub.length;
      }
    }
  }
  return {
    start: bestStart,
    end: bestStart + bestLen,
    length: bestLen,
    substring: text.slice(bestStart, bestStart + bestLen),
  };
}

function oracleLcp(arr) {
  if (arr.length === 0) return '';
  let prefix = arr[0];
  for (let i = 1; i < arr.length; i++) {
    let k = 0;
    while (k < prefix.length && k < arr[i].length && prefix[k] === arr[i][k]) k++;
    prefix = prefix.slice(0, k);
  }
  return prefix;
}

function oracleRotation(a, b) {
  if (a.length !== b.length) return false;
  if (a.length === 0) return true;
  for (let shift = 0; shift < a.length; shift++) {
    if (a.slice(shift) + a.slice(0, shift) === b) return true;
  }
  return false;
}

function oraclePeriodicity(s) {
  if (s.length === 0) return { isPeriodic: false, period: 0, repetitions: 0, unit: '' };
  for (let p = 1; p < s.length; p++) {
    if (s.length % p === 0 && s.slice(0, p).repeat(s.length / p) === s) {
      return { isPeriodic: true, period: p, repetitions: s.length / p, unit: s.slice(0, p) };
    }
  }
  return { isPeriodic: false, period: s.length, repetitions: 1, unit: s };
}

function oracleRle(s) {
  const runs = [];
  for (const ch of s) {
    if (runs.length && runs[runs.length - 1].char === ch) runs[runs.length - 1].count++;
    else runs.push({ char: ch, count: 1 });
  }
  return runs;
}

function oracleAnagram(a, b) {
  if (a.length !== b.length) return false;
  return a.split('').sort().join('') === b.split('').sort().join('');
}

function oracleIsomorphic(a, b) {
  if (a.length !== b.length) return false;
  const fwd = new Map();
  const rev = new Map();
  for (let i = 0; i < a.length; i++) {
    if (!fwd.has(a[i]) && !rev.has(b[i])) {
      fwd.set(a[i], b[i]);
      rev.set(b[i], a[i]);
    } else if (fwd.get(a[i]) !== b[i] || rev.get(b[i]) !== a[i]) {
      return false;
    }
  }
  return true;
}

const PATTERN_IDS = [
  'naive-pattern-matching',
  'knuth-morris-pratt',
  'rabin-karp',
  'z-algorithm',
  'boyer-moore',
  'horspool',
  'finite-automaton-pattern-matching',
];

describe('Phase 02.4 String Algorithms Correctness & Visualization Frames', () => {
  it('registers all 15 string adapters cleanly and resolves via loadAdapterById and searchRegistry', async () => {
    expect(STRING_CATALOGUE).toHaveLength(15);
    for (const entry of STRING_CATALOGUE) {
      const adapter = await loadAdapterById(entry.id);
      expect(adapter).toBeDefined();
      const validation = validateAdapter(adapter);
      expect(validation.valid, `${entry.id}: ${validation.errors.join('; ')}`).toBe(true);
      expect(adapter.presets.length).toBeGreaterThanOrEqual(3);
      expect(searchRegistry(entry.name).some((r) => r.id === entry.id)).toBe(true);
    }
  });

  it.each(PATTERN_IDS)('verifies %s against independent pattern-matching oracle (edge + randomized)', async (id) => {
    const adapter = await loadStringAdapter(id);
    const cases = [
      ['', ''],
      ['abc', ''],
      ['', 'a'],
      ['ab', 'abc'],
      ['aaaaa', 'aaa'],
      ['abcdef', 'gh'],
      ['exact', 'exact'],
      ['AbCabc', 'abc'],
      ['a! b? a! b!', 'a! b'],
      ['b,ab,ab', 'ab'], // deliberate Rabin-Karp mod-101 collision
      ['ababcabcabababd', 'ababd'], // KMP prefix fallback
      ['a$ba$b', 'a$b'], // Z separator safety
      ['a'.repeat(100), 'a'.repeat(50)], // max browser limit
    ];

    const rng = createRng(1337);
    const alphabet = 'ab$! ';
    for (let k = 0; k < 20; k++) {
      const n = Math.floor(rng() * 25);
      const m = Math.floor(rng() * 6);
      const text = Array.from({ length: n }, () => alphabet[Math.floor(rng() * alphabet.length)]).join('');
      const pat = Array.from({ length: m }, () => alphabet[Math.floor(rng() * alphabet.length)]).join('');
      cases.push([text, pat]);
    }

    for (const [text, pattern] of cases) {
      const frames = validateFrames(adapter.generateFrames([text, pattern]));
      const sem = validateFrameSemantics(frames);
      expect(sem.valid, `${id} (${text}, ${pattern}): ${sem.errors.join('; ')}`).toBe(true);
      const result = frames[frames.length - 1].metadata.panel.result;
      expect(result).toEqual(oracleMatch(text, pattern));
    }
  });

  it.each(['manachers-algorithm', 'longest-palindromic-substring'])(
    'verifies %s against exhaustive palindrome oracle including odd/even and earliest-start ties',
    async (id) => {
      const adapter = await loadStringAdapter(id);
      const cases = ['', 'x', 'babad', 'cbbd', 'abcd', 'aabbcc', '!a!b!', 'aaaaaa', 'AaBbA'];
      const rng = createRng(4242);
      const alphabet = 'abc';
      for (let k = 0; k < 20; k++) {
        const n = 1 + Math.floor(rng() * 14);
        cases.push(Array.from({ length: n }, () => alphabet[Math.floor(rng() * alphabet.length)]).join(''));
      }

      for (const text of cases) {
        const frames = validateFrames(adapter.generateFrames([text]));
        expect(validateFrameSemantics(frames).valid).toBe(true);
        const result = frames[frames.length - 1].metadata.panel.result;
        expect(result).toEqual(oraclePalindrome(text));
      }
    }
  );

  it('verifies Group B (LCP) and Group C (Rotation, Periodicity, RLE, Anagram, Isomorphic) against oracles', async () => {
    const lcpAdapter = await loadStringAdapter('longest-common-prefix');
    for (const arr of [[], ['alone'], ['flower', 'flow', 'flight'], ['dog', 'car'], ['ab', '', 'abc'], ['Ab', 'ab']]) {
      const frames = validateFrames(lcpAdapter.generateFrames([arr]));
      expect(validateFrameSemantics(frames).valid).toBe(true);
      expect(frames[frames.length - 1].metadata.panel.result).toBe(oracleLcp(arr));
    }

    const rotAdapter = await loadStringAdapter('string-rotation');
    for (const pair of [['', ''], ['a', 'a'], ['a', 'b'], ['ab', 'aba'], ['waterbottle', 'erbottlewat'], ['abacd', 'cdaba'], ['Abc', 'bcA']]) {
      const frames = validateFrames(rotAdapter.generateFrames(pair));
      expect(validateFrameSemantics(frames).valid).toBe(true);
      expect(frames[frames.length - 1].metadata.panel.result).toBe(oracleRotation(...pair));
    }

    const perAdapter = await loadStringAdapter('string-periodicity');
    for (const s of ['', 'a', 'aaaa', 'ababab', 'abaababaab', 'aba', 'ababa', 'a! a! ']) {
      const frames = validateFrames(perAdapter.generateFrames([s]));
      expect(validateFrameSemantics(frames).valid).toBe(true);
      expect(frames[frames.length - 1].metadata.panel.result).toEqual(oraclePeriodicity(s));
    }

    const rleAdapter = await loadStringAdapter('run-length-encoding');
    for (const s of ['', 'z', 'aa111bbb2', '   !!?? ', 'aaaaaaaaaaaa', 'ababab']) {
      const frames = validateFrames(rleAdapter.generateFrames([s]));
      expect(validateFrameSemantics(frames).valid).toBe(true);
      expect(frames[frames.length - 1].metadata.panel.result).toEqual(oracleRle(s));
    }

    const anaAdapter = await loadStringAdapter('string-anagram-checking');
    for (const pair of [['', ''], ['ab', 'abc'], ['listen', 'silent'], ['Listen', 'Silent'], ['a b', 'ab'], ['a b!', '!b a'], ['aabb', 'abbb']]) {
      const frames = validateFrames(anaAdapter.generateFrames(pair));
      expect(validateFrameSemantics(frames).valid).toBe(true);
      expect(frames[frames.length - 1].metadata.panel.result).toBe(oracleAnagram(...pair));
    }

    const isoAdapter = await loadStringAdapter('isomorphic-strings');
    for (const pair of [['', ''], ['ab', 'abc'], ['paper', 'title'], ['foo', 'bar'], ['bar', 'foo'], ['Aa', 'Bb'], ['!?!', 'aba']]) {
      const frames = validateFrames(isoAdapter.generateFrames(pair));
      expect(validateFrameSemantics(frames).valid).toBe(true);
      expect(frames[frames.length - 1].metadata.panel.result).toBe(oracleIsomorphic(...pair));
    }
  });

  it('enforces browser input limits, printable ASCII validation, immutability, and deterministic playback', async () => {
    const kmp = await loadStringAdapter('knuth-morris-pratt');
    expect(validateStringArgs(kmp, ['a'.repeat(101), 'a']).isValid).toBe(false);
    expect(validateStringArgs(kmp, ['abc', 'a'.repeat(51)]).isValid).toBe(false);
    expect(validateStringArgs(kmp, ['ab\tc', 'a']).isValid).toBe(false);

    const lcp = await loadStringAdapter('longest-common-prefix');
    expect(validateStringArgs(lcp, [new Array(11).fill('a')]).isValid).toBe(false);
    expect(validateStringArgs(lcp, [['a'.repeat(51)]]).isValid).toBe(false);
    expect(validateStringArgs(lcp, [['ok', 'bad\n']]).isValid).toBe(false);

    const framesA = validateFrames(kmp.generateFrames(kmp.defaultInput));
    const framesB = validateFrames(kmp.generateFrames(kmp.defaultInput));
    expect(framesA).toEqual(framesB);
    expect(Object.isFrozen(framesA[0])).toBe(true);

    // Deterministic forward/backward playback via VisualizationEngine
    const engine = new VisualizationEngine();
    const loaded = engine.loadAdapter(kmp);
    expect(loaded.success).toBe(true);
    const step0 = engine.getState().currentFrame;
    engine.nextStep();
    const step1 = engine.getState().currentFrame;
    expect(step1.stepIndex).toBe(1);
    engine.prevStep();
    expect(engine.getState().currentFrame).toEqual(step0);
    engine.destroy();
  });

  it('enforces frame budget and verifies Rabin-Karp collision rejection frames', async () => {
    const rk = await loadStringAdapter('rabin-karp');
    const frames = validateFrames(rk.generateFrames(['b,ab', 'ab']));
    expect(frames.some((f) => f.metadata.operation === 'collision-reject')).toBe(true);
    expect(frames[frames.length - 1].metadata.panel.result).toEqual([2]);

    const naive = await loadStringAdapter('naive-pattern-matching');
    // 100 chars * 50 pattern = ~2550 comparisons < 5000, succeeds cleanly
    const maxValid = naive.generateFrames(['a'.repeat(100), 'a'.repeat(50)]);
    expect(maxValid.length).toBeLessThanOrEqual(5000);
  });
});
