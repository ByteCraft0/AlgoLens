import { STRING_CATALOGUE, STRING_MAP } from './catalogue.js';
import { sourceLines } from './sourceLines.js';
import { getAlgorithmSourceEntries } from '../sourceRegistry.js';
import { MAX_EXECUTION_FRAMES } from '../../engine/frameValidator.js';
import { OperationType } from '../../engine/types.js';
import { createBoundedCache } from '../../utils/boundedCache.js';

const sources = import.meta.glob([
  '../../../implementations/{c,cpp,python,javascript}/{naive_pattern_matching,knuth_morris_pratt,rabin_karp,z_algorithm,boyer_moore,horspool,finite_automaton_pattern_matching,manachers_algorithm,longest_common_prefix,longest_palindromic_substring,string_rotation,string_periodicity,run_length_encoding,string_anagram_checking,isomorphic_strings}.*',
  '../../../implementations/java/{NaivePatternMatching,KnuthMorrisPratt,RabinKarp,ZAlgorithm,BoyerMoore,Horspool,FiniteAutomatonPatternMatching,ManachersAlgorithm,LongestCommonPrefix,LongestPalindromicSubstring,StringRotation,StringPeriodicity,RunLengthEncoding,StringAnagramChecking,IsomorphicStrings}.java',
], { query: '?raw', import: 'default' });

const modules = import.meta.glob(
  '../../../implementations/javascript/{naive_pattern_matching,knuth_morris_pratt,rabin_karp,z_algorithm,boyer_moore,horspool,finite_automaton_pattern_matching,manachers_algorithm,longest_common_prefix,longest_palindromic_substring,string_rotation,string_periodicity,run_length_encoding,string_anagram_checking,isomorphic_strings}.js'
);

const OP_TYPE_MAP = {
  init: OperationType.INIT,
  complete: OperationType.COMPLETE,
  compare: OperationType.COMPARE,
  'verify-compare': OperationType.COMPARE,
  'z-compare': OperationType.COMPARE,
  mismatch: OperationType.COMPARE,
  shift: OperationType.SHIFT,
  'prefix-fallback': OperationType.SHIFT,
  'lps-fallback': OperationType.SHIFT,
  'lps-write': OperationType.WRITE,
  'bc-table': OperationType.WRITE,
  'gs-table': OperationType.WRITE,
  'shift-table': OperationType.WRITE,
  'dfa-table': OperationType.WRITE,
  'output-write': OperationType.WRITE,
  'map-assign': OperationType.WRITE,
  'freq-update': OperationType.WRITE,
  match: OperationType.MATCH_RECORD,
  'rotation-match': OperationType.MATCH_RECORD,
  'best-palindrome': OperationType.MATCH_RECORD,
  'hash-init': OperationType.STAGE_TRANSITION,
  'hash-match': OperationType.STAGE_TRANSITION,
  'hash-roll': OperationType.STAGE_TRANSITION,
  'collision-reject': OperationType.STAGE_TRANSITION,
  'state-transition': OperationType.STAGE_TRANSITION,
  'mirror-reuse': OperationType.STAGE_TRANSITION,
  'center-update': OperationType.STAGE_TRANSITION,
  'center-select': OperationType.STAGE_TRANSITION,
  transform: OperationType.STAGE_TRANSITION,
  'z-init': OperationType.STAGE_TRANSITION,
  'z-box-reuse': OperationType.STAGE_TRANSITION,
  'z-box-update': OperationType.STAGE_TRANSITION,
  'lcp-init': OperationType.STAGE_TRANSITION,
  'length-check': OperationType.COMPARE,
  'period-check': OperationType.STAGE_TRANSITION,
  'freq-verify': OperationType.COMPARE,
  'map-verify': OperationType.COMPARE,
  'map-conflict': OperationType.COMPARE,
  'run-start': OperationType.BOUNDARY_UPDATE,
  'run-extend': OperationType.BOUNDARY_UPDATE,
  expand: OperationType.BOUNDARY_UPDATE,
  'prefix-shrink': OperationType.BOUNDARY_UPDATE,
};

const COMPARE_OPS = new Set([
  'compare',
  'verify-compare',
  'z-compare',
  'mismatch',
  'length-check',
  'freq-verify',
  'map-verify',
  'map-conflict',
]);

const WRITE_OPS = new Set([
  'lps-write',
  'bc-table',
  'gs-table',
  'shift-table',
  'dfa-table',
  'output-write',
  'map-assign',
  'freq-update',
]);

const adapterCache = createBoundedCache(16);

function isPrintableAscii(value) {
  return typeof value === 'string' && !/[^\x20-\x7e]/.test(value);
}

export function validateStringArgs(descriptor, args) {
  if (!Array.isArray(args) || args.length !== descriptor.defaultInput.length) {
    return { isValid: false, error: 'Provide the expected number of inputs.' };
  }
  if (descriptor.inputSchema === 'collection') {
    const list = args[0];
    if (!Array.isArray(list)) {
      return { isValid: false, error: 'Collection input must be an array of strings.' };
    }
    if (list.length > 10) {
      return { isValid: false, error: 'Browser limit: use at most 10 strings in the collection.' };
    }
    for (let i = 0; i < list.length; i++) {
      if (!isPrintableAscii(list[i])) {
        return { isValid: false, error: `String #${i + 1} must contain printable ASCII characters only.` };
      }
      if (list[i].length > 50) {
        return { isValid: false, error: `Browser limit: string #${i + 1} exceeds 50 characters.` };
      }
    }
    return { isValid: true };
  }

  if (descriptor.inputSchema === 'single') {
    if (!isPrintableAscii(args[0])) {
      return { isValid: false, error: 'Input must contain printable ASCII characters only.' };
    }
    if (args[0].length > 100) {
      return { isValid: false, error: 'Browser limit: input text must be at most 100 characters.' };
    }
    return { isValid: true };
  }

  // Pair schema
  const [first, second] = args;
  if (!isPrintableAscii(first) || !isPrintableAscii(second)) {
    return { isValid: false, error: 'Both inputs must contain printable ASCII characters only.' };
  }
  if (first.length > 100) {
    return { isValid: false, error: 'Browser limit: primary string must be at most 100 characters.' };
  }
  const secondLimit = descriptor.category === 'Pattern Matching' ? 50 : 100;
  if (second.length > secondLimit) {
    return {
      isValid: false,
      error: `Browser limit: secondary string must be at most ${secondLimit} characters.`,
    };
  }
  return { isValid: true };
}

function buildInitialPanel(descriptor, args) {
  if (descriptor.inputSchema === 'collection') {
    return {
      text: args[0][0] ?? '',
      strings: [...args[0]],
      visualMode: descriptor.visualMode,
    };
  }
  if (descriptor.inputSchema === 'pair') {
    return {
      text: args[0],
      pattern: args[1],
      visualMode: descriptor.visualMode,
    };
  }
  return {
    text: args[0],
    visualMode: descriptor.visualMode,
  };
}

export function getCachedStringAdapter(id) {
  return adapterCache.get(id) || null;
}

export async function loadStringAdapter(id) {
  if (adapterCache.has(id)) return adapterCache.get(id);
  const descriptor = STRING_MAP[id];
  if (!descriptor) return null;

  const entries = Object.entries(getAlgorithmSourceEntries(id).languages);
  const code = Object.fromEntries(
    await Promise.all(
      entries.map(async ([language, entry]) => [
        language,
        await sources['../../../' + entry.relativePath](),
      ])
    )
  );

  const mod = await modules['../../../implementations/javascript/' + descriptor.stem + '.js']();
  const execute = mod[descriptor.symbol];
  const jsLines = code.javascript.split(/\r?\n/);
  const jsLocations = new Map();
  jsLines.forEach((line, idx) => {
    const match = line.match(/observe\?\.\('([^']+)'/);
    if (match && !jsLocations.has(match[1])) {
      jsLocations.set(match[1], idx + 1);
    }
  });

  const adapter = {
    ...descriptor,
    code,
    validateInput: (args) => validateStringArgs(descriptor, args),
    generateFrames(args) {
      const validation = validateStringArgs(descriptor, args);
      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      const frames = [];
      const counters = {};
      let comparisons = 0;
      let writes = 0;
      let statePanel = buildInitialPanel(descriptor, args);
      const langLineMap = sourceLines[id] || {};
      const stateSequence =
        descriptor.inputSchema === 'collection'
          ? [...args[0]]
          : args[0].split('');

      function resolveCodeLines(op) {
        const out = {};
        for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
          const mapped = langLineMap[lang]?.[op];
          if (lang === 'javascript') {
            out[lang] = jsLocations.get(op) ?? mapped ?? null;
          } else {
            out[lang] = mapped ?? null;
          }
        }
        return out;
      }

      function record(op, details = {}) {
        if (frames.length >= MAX_EXECUTION_FRAMES) {
          throw new Error(`Frame budget exceeded (${MAX_EXECUTION_FRAMES} frames).`);
        }
        const isLifecycle = op === 'init' || op === 'complete';
        if (!isLifecycle) {
          counters[op] = (counters[op] || 0) + 1;
          if (COMPARE_OPS.has(op)) comparisons += 1;
          if (WRITE_OPS.has(op)) writes += 1;
        }
        statePanel = { ...statePanel, ...details, lastOperation: op };

        const activeIds = [];
        if (typeof statePanel.textIdx === 'number') activeIds.push(statePanel.textIdx);
        if (typeof statePanel.currentCenter === 'number') activeIds.push(statePanel.currentCenter);
        if (typeof statePanel.index === 'number') activeIds.push(statePanel.index);

        const comparisonIds = [];
        if (op === 'compare' || op === 'verify-compare') {
          if (typeof statePanel.textIdx === 'number') comparisonIds.push(statePanel.textIdx);
        }

        const codeLines = resolveCodeLines(op);
        frames.push({
          stepIndex: frames.length,
          operationType: OP_TYPE_MAP[op] || OperationType.STAGE_TRANSITION,
          state: stateSequence,
          activeIds,
          comparisonIds,
          modifiedIds: [],
          finalizedIds: op === 'complete' && Array.isArray(statePanel.matches) ? [...statePanel.matches] : [],
          candidateIds: [],
          explanation: details.explanation || `${descriptor.name}: ${op.replace(/-/g, ' ')}`,
          codeLine: codeLines.javascript,
          stats: {
            comparisons,
            swaps: 0,
            reads: 0,
            writes,
            custom: { ...counters },
          },
          metadata: {
            algorithmId: id,
            visualMode: descriptor.visualMode,
            operation: op,
            panel: { ...statePanel },
            codeLines,
          },
        });
      }

      record('init', {
        explanation: `Initialized ${descriptor.name}.`,
      });

      const clonedArgs = descriptor.inputSchema === 'collection' ? [[...args[0]]] : [...args];
      const result = execute(...clonedArgs, record);

      record('complete', {
        result,
        ...(Array.isArray(result) && descriptor.category === 'Pattern Matching' ? { matches: result } : {}),
        explanation: `Completed ${descriptor.name}.`,
      });

      return frames;
    },
  };

  adapterCache.set(id, adapter);
  return adapter;
}

export { STRING_CATALOGUE };
