import { sourceLines } from './sourceLines.js';
import { slidingWindows } from './catalogue.js';
import { getAlgorithmSourceEntries } from '../sourceRegistry.js';
import { MAX_EXECUTION_FRAMES } from '../../engine/frameValidator.js';

const sources = import.meta.glob([
  '../../../implementations/{c,cpp,python,javascript}/{maximum_sum_subarray_k,maximum_average_subarray,first_negative_in_window,count_distinct_in_window,sliding_window_maximum,sliding_window_minimum,minimum_size_subarray_sum,maximum_consecutive_ones_iii,fruit_into_baskets,longest_substring_without_repeating,longest_substring_k_distinct,minimum_window_substring,longest_repeating_character_replacement,permutation_in_string,find_all_anagrams}.*',
  '../../../implementations/java/{MaximumSumSubarrayK,MaximumAverageSubarray,FirstNegativeInWindow,CountDistinctInWindow,SlidingWindowMaximum,SlidingWindowMinimum,MinimumSizeSubarraySum,MaximumConsecutiveOnesIii,FruitIntoBaskets,LongestSubstringWithoutRepeating,LongestSubstringKDistinct,MinimumWindowSubstring,LongestRepeatingCharacterReplacement,PermutationInString,FindAllAnagrams}.java',
], { query: '?raw', import: 'default' });
const modules = import.meta.glob('../../../implementations/javascript/{maximum_sum_subarray_k,maximum_average_subarray,first_negative_in_window,count_distinct_in_window,sliding_window_maximum,sliding_window_minimum,minimum_size_subarray_sum,maximum_consecutive_ones_iii,fruit_into_baskets,longest_substring_without_repeating,longest_substring_k_distinct,minimum_window_substring,longest_repeating_character_replacement,permutation_in_string,find_all_anagrams}.js');

export async function loadWindowAdapter(id) {
  const descriptor = slidingWindows.find(entry => entry.id === id);
  if (!descriptor) return null;
  const entries = Object.entries(getAlgorithmSourceEntries(id).languages);
  const code = Object.fromEntries(await Promise.all(entries.map(async ([language, entry]) =>
    [language, await sources['../../../' + entry.relativePath]()])));
  const execute = (await modules['../../../implementations/javascript/' + descriptor.stem + '.js']())[descriptor.symbol];
  const lines = code.javascript.split('\n');
  const locations = new Map();
  lines.forEach((line, index) => {
    const label = line.match(/observe\?\.\('([^']+)'/);
    if (label) locations.set(label[1], index + 1);
  });
  const [sequence, parameter] = descriptor.defaultInput;
  const alternatives = typeof sequence === 'string'
    ? [['Repeated characters', ['aaaaabaaa', parameter]], ['Alternating characters', ['ababab', parameter]]]
    : id === 'maximum-consecutive-ones-iii'
      ? [['Alternating bits', [[0, 1, 0, 1, 0, 1], parameter]]]
      : [['All equal', [[2, 2, 2, 2, 2, 2], parameter]], ['Increasing', [[1, 2, 3, 4, 5, 6], parameter]]];
  if (id === 'maximum-average-subarray' || id === 'maximum-sum-subarray-k') alternatives.push(['All negative', [[-9, -2, -4, -8], 2]]);
  if (typeof parameter === 'string') alternatives.push(['No match', ['aaaa', 'b']], ['Repeated target', ['ababaa', 'aa']]);
  const presets = [{ label: 'Default input', args: descriptor.defaultInput },
    ...alternatives.map(([label, args]) => ({ label, args: args.slice(0, descriptor.defaultInput.length) }))];
  return {
    presets, ...descriptor, category: 'sliding-window', code, complexity: { time: 'O(n) for a fixed alphabet' },
    validateInput(args) {
      try {
        if (!Array.isArray(args) || args.length !== descriptor.defaultInput.length) throw new Error('Enter the arguments shown in the preset.');
        if (args[0]?.length > (typeof args[0] === 'string' ? 100 : 50) || (typeof args[1] === 'string' && args[1].length > 50)) {
          throw new Error('Use at most 50 array elements, 100 source characters and 50 pattern characters.');
        }
        execute(...args);
        return { isValid: true };
      } catch (error) {
        return { isValid: false, error: error.message };
      }
    },
    generateFrames(args) {
      const frames = [];
      const counters = {};
      const input = Array.isArray(args[0]) ? [...args[0]] : args[0];
      let panel = {};
      const frequencies = text => {
        const counts = Object.create(null);
        for (const item of text) counts[item] = (counts[item] || 0) + 1;
        return counts;
      };
      if (typeof args[1] === 'string') panel = { pattern: args[1], required: frequencies(args[1]) };
      else if (args.length > 1) panel = { [id === 'minimum-size-subarray-sum' ? 'target sum' : 'K']: args[1] };
      function record(operation, start, end, details = {}) {
        if (frames.length >= MAX_EXECUTION_FRAMES) throw new Error('Input exceeds the frame limit.');
        if (start < 0 || end < start || end > args[0].length) throw new Error('Window outside input.');
        const presentation = operation === 'init' || operation === 'complete';
        if (!presentation) counters[operation] = (counters[operation] || 0) + 1;
        panel = { ...panel, ...details, length: end - start };
        if (operation === 'enter') panel.entering = input[end - 1];
        if (descriptor.technique === 'Rolling sum' && operation === 'sum update') panel.outgoing = input[start - 1];
        if (operation === 'contract window') panel.outgoing = input[start];
        if (operation === 'pattern entry' || operation === 'pattern removal') panel.valid = details.missing === 0;
        if (operation === 'best window' || (operation === 'initial sum' && end === args[1])) panel.best = { start, end };
        if (operation === 'match') panel.matches = [...(panel.matches || []), start];
        const active = input.slice(start, end);
        if (typeof args[1] === 'string') {
          panel.current = frequencies(active);
          const covered = Object.entries(panel.required).every(([char, count]) => (panel.current[char] || 0) >= count);
          panel.valid = covered && (id === 'minimum-window-substring' || active.length === args[1].length);
        } else if (id === 'maximum-consecutive-ones-iii') {
          panel.zeros = active.filter(value => value === 0).length;
          panel.valid = panel.zeros <= args[1];
        } else if (id === 'minimum-size-subarray-sum') {
          panel.valid = active.reduce((sum, value) => sum + value, 0) >= args[1];
        } else if (id === 'longest-repeating-character-replacement') {
          panel.replacements = active.length - Math.max(0, ...Object.values(frequencies(active)));
          panel.valid = panel.replacements <= args[1];
        } else if (id === 'fruit-into-baskets') {
          panel.valid = new Set(active).size <= 2;
        } else if (id === 'longest-substring-k-distinct') {
          panel.valid = new Set(active).size === args[1];
        } else if (id === 'longest-substring-without-repeating') {
          panel.valid = new Set(active).size === active.length;
        } else {
          panel.valid = active.length === args[1];
        }
        const fixedSizeAlgorithms = [
          'maximum-sum-subarray-k',
          'maximum-average-subarray',
          'first-negative-in-window',
          'count-distinct-in-window',
          'sliding-window-maximum',
          'sliding-window-minimum'
        ];

        const fixedPatternAlgorithms = [
          'permutation-in-string',
          'find-all-anagrams'
        ];

        if (operation === 'complete') {
          panel.status = 'completed';
        } else if (fixedSizeAlgorithms.includes(id)) {
          panel.status = active.length < args[1]
            ? 'building'
            : active.length === args[1]
              ? 'ready'
              : 'invalid';
        } else if (fixedPatternAlgorithms.includes(id)) {
          panel.status = active.length < args[1].length
            ? 'building'
            : panel.valid ? 'matched' : 'not-matched';
        } else if (id === 'minimum-window-substring') {
          panel.status = panel.valid ? 'matched' : 'invalid';
        } else {
          panel.status = panel.valid ? 'valid' : 'invalid';
        }

        if (operation === 'queue expiration') panel.indices = (panel.indices || []).slice(1);
        if (operation === 'dominated candidate') panel.indices = (panel.indices || []).slice(0, -1);
        if (panel.indices) panel.candidates = panel.indices.map(index => index + ' → ' + args[0][index]);
        frames.push({
          stepIndex: frames.length, operationType: presentation ? operation : 'window-update',
          state: input, explanation: operation, codeLine: locations.get(operation) ?? null,
          metadata: { start, end, panel, codeLines: Object.fromEntries(Object.entries(sourceLines[id]).map(([lang, mapping]) => [lang, mapping[operation] ?? null])), ...details }, stats: { custom: { ...counters } },
        });
      }
      record('init', 0, 0);
      const result = execute(...args, record);
      record('complete', result?.start ?? 0, result?.end ?? 0, { result });
      return frames;
    },
  };
}
