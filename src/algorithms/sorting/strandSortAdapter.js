/**
 * @file strandSortAdapter.js
 * Stable Strand Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Extracts greedy monotonic subsequences ("strands") and merges them stably
 * into the accumulated sorted output displayed via generic AuxiliaryArraysPanel.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/strand_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <cstddef>
#include <utility>
#include <vector>

void strandSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    std::vector<int> remaining = arr, result;

    while (!remaining.empty()) {
        std::vector<int> strand, nextRemaining;
        strand.push_back(remaining[0]);
        for (std::size_t i = 1; i < remaining.size(); i++) {
            if (remaining[i] >= strand.back()) strand.push_back(remaining[i]);
            else nextRemaining.push_back(remaining[i]);
        }
        remaining = std::move(nextRemaining);

        std::vector<int> merged;
        std::size_t i = 0, j = 0;
        while (i < result.size() && j < strand.size()) {
            if (result[i] <= strand[j]) merged.push_back(result[i++]);
            else merged.push_back(strand[j++]);
        }
        while (i < result.size()) merged.push_back(result[i++]);
        while (j < strand.size()) merged.push_back(strand[j++]);
        result = std::move(merged);
    }
    arr = std::move(result);
}`;

const JS_SOURCE = `function strandSort(arr) {
    let remaining = [...arr];
    let result = [];
    while (remaining.length > 0) {
        const strand = [remaining[0]];
        const nextRem = [];
        for (let i = 1; i < remaining.length; i++) {
            if (remaining[i] >= strand[strand.length - 1]) strand.push(remaining[i]);
            else nextRem.push(remaining[i]);
        }
        remaining = nextRem;
        const merged = [];
        let i = 0, j = 0;
        while (i < result.length && j < strand.length) {
            merged.push(result[i] <= strand[j] ? result[i++] : strand[j++]);
        }
        while (i < result.length) merged.push(result[i++]);
        while (j < strand.length) merged.push(strand[j++]);
        result = merged;
    }
    for (let k = 0; k < arr.length; k++) arr[k] = result[k];
    return arr;
}`;

const PYTHON_SOURCE = `def strand_sort(arr):
    remaining = list(arr)
    result = []
    while remaining:
        strand = [remaining[0]]
        next_rem = []
        for x in remaining[1:]:
            if x >= strand[-1]:
                strand.append(x)
            else:
                next_rem.append(x)
        remaining = next_rem
        merged, i, j = [], 0, 0
        while i < len(result) and j < len(strand):
            if result[i] <= strand[j]:
                merged.append(result[i]); i += 1
            else:
                merged.append(strand[j]); j += 1
        merged.extend(result[i:])
        merged.extend(strand[j:])
        result = merged
    arr[:] = result
    return arr`;

const JAVA_SOURCE = `import java.util.ArrayList;
import java.util.List;

public class StrandSort {
    public static void strandSort(int[] arr) {
        List<Integer> remaining = new ArrayList<>();
        for (int v : arr) remaining.add(v);
        List<Integer> result = new ArrayList<>();
        while (!remaining.isEmpty()) {
            List<Integer> strand = new ArrayList<>();
            List<Integer> nextRem = new ArrayList<>();
            strand.add(remaining.get(0));
            for (int i = 1; i < remaining.size(); i++) {
                int v = remaining.get(i);
                if (v >= strand.get(strand.size() - 1)) strand.add(v);
                else nextRem.add(v);
            }
            remaining = nextRem;
            List<Integer> merged = new ArrayList<>();
            int i = 0, j = 0;
            while (i < result.size() && j < strand.size()) {
                merged.add(result.get(i) <= strand.get(j) ? result.get(i++) : strand.get(j++));
            }
            while (i < result.size()) merged.add(result.get(i++));
            while (j < strand.size()) merged.add(strand.get(j++));
            result = merged;
        }
        for (int k = 0; k < arr.length; k++) arr[k] = result.get(k);
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 5, cpp: 3, javascript: 1, python: 1, java: 5 },
  extract: { c: 30, cpp: 11, javascript: 7, python: 7, java: 13 },
  merge: { c: 44, cpp: 19, javascript: 14, python: 14, java: 21 },
  complete: { c: 63, cpp: 27, javascript: 21, python: 22, java: 28 },
});

export const strandSortAdapter = {
  id: 'strand-sort',
  name: 'Strand Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.ADAPTIVE,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Extracts maximal monotonic subsequences ("strands") greedily from remaining unsorted items and merges each strand stably into the accumulated result.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    auxiliaryArrays: true,
  },

  inputConstraints: { minSize: 0, uiMinSize: 2, maxSize: 50, minValue: -999, maxValue: 999, allowNegative: true, integersOnly: true },

  validateInput(input) { return validateConfiguredSortingInput(input, this.inputConstraints); },
  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const isDesc = order === 'desc';
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let mergeOperations = 0;

    const pushFrame = ({ opType, activeIds = [], modifiedIds = [], finalizedIds = [], explanation, codeLines, auxiliary = null }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalizedIds],
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            mergeOperations,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          auxiliary,
          array: { displayMode: 'bars' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Strand Sort (${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Strand Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    let remaining = arr.map((v, idx) => ({ value: v, tag: tags[idx], idx }));
    let result = [];
    let passNum = 0;

    const makeAux = (phaseLabel, strand = [], remItems = remaining, mergedItems = result, pointers = {}) => ({
      title: 'Strand Sort Buffers',
      phaseLabel,
      buffers: [
        {
          id: 'remaining',
          label: `remaining[${remItems.length}]`,
          role: 'buffer',
          readIndices: pointers.remRead !== undefined ? [pointers.remRead] : [],
          pointers: pointers.remRead !== undefined ? { r: pointers.remRead } : {},
          items: remItems.map((it, idx) => ({
            index: idx,
            value: it.value,
            tag: it.tag,
            status: pointers.remRead === idx ? 'read' : 'idle',
          })),
        },
        {
          id: 'strand',
          label: `strand[${strand.length}]`,
          role: 'merge-run',
          readIndices: pointers.strandRead !== undefined && pointers.strandRead < strand.length ? [pointers.strandRead] : [],
          writeIndices: pointers.strandWrite !== undefined ? [pointers.strandWrite] : [],
          pointers: pointers.strandRead !== undefined ? { j: pointers.strandRead } : {},
          items: strand.map((it, idx) => ({
            index: idx,
            value: it.value,
            tag: it.tag,
            status: pointers.strandWrite === idx ? 'write' : pointers.strandRead === idx ? 'read' : 'idle',
          })),
        },
        {
          id: 'result',
          label: `sorted result[${mergedItems.length}]`,
          role: 'output',
          readIndices: pointers.resRead !== undefined && pointers.resRead < result.length ? [pointers.resRead] : [],
          pointers: pointers.resRead !== undefined ? { i: pointers.resRead } : {},
          items: mergedItems.map((it, idx) => ({
            index: idx,
            value: it.value,
            tag: it.tag,
            status: pointers.resRead === idx ? 'read' : 'idle',
          })),
        },
      ],
    });

    while (remaining.length > 0) {
      passNum += 1;
      const scanPool = [...remaining];
      const strand = [scanPool[0]];
      const nextRem = [];
      reads += 1;

      pushFrame({
        opType: OperationType.EXTRACT,
        activeIds: [0],
        explanation: `Pass #${passNum}: seed strand with first remaining item ${scanPool[0].value}${scanPool[0].tag}.`,
        codeLines: CODE_LINES.extract,
        auxiliary: makeAux(`Pass #${passNum}: Seed Strand`, strand, scanPool.slice(1), result, { strandWrite: 0 }),
      });

      for (let i = 1; i < scanPool.length; i++) {
        comparisons += 1;
        reads += 1;
        const candidate = scanPool[i];
        const tail = strand[strand.length - 1];
        const ok = isDesc ? candidate.value <= tail.value : candidate.value >= tail.value;
        if (ok) {
          strand.push(candidate);
          pushFrame({
            opType: OperationType.EXTRACT,
            explanation: `Pass #${passNum}: ${candidate.value}${candidate.tag} fits monotonic tail ${tail.value}${tail.tag} → append to strand.`,
            codeLines: CODE_LINES.extract,
            auxiliary: makeAux(`Pass #${passNum}: Append to Strand`, strand, scanPool.slice(i + 1), result, {
              remRead: 0,
              strandWrite: strand.length - 1,
            }),
          });
        } else {
          nextRem.push(candidate);
          pushFrame({
            opType: OperationType.COMPARE,
            explanation: `Pass #${passNum}: ${candidate.value}${candidate.tag} breaks tail ${tail.value}${tail.tag} → keep in remaining.`,
            codeLines: CODE_LINES.extract,
            auxiliary: makeAux(`Pass #${passNum}: Skip Item`, strand, nextRem.concat(scanPool.slice(i + 1)), result, {
              remRead: nextRem.length - 1,
            }),
          });
        }
      }
      remaining = nextRem;

      const prevResult = [...result];
      const merged = [];
      let i = 0;
      let j = 0;
      while (i < prevResult.length && j < strand.length) {
        comparisons += 1;
        const takeRes = isDesc
          ? prevResult[i].value >= strand[j].value
          : prevResult[i].value <= strand[j].value;
        const chosen = takeRes ? prevResult[i] : strand[j];
        merged.push(chosen);
        writes += 1;

        const preview = [...merged, ...prevResult.slice(i + (takeRes ? 1 : 0)), ...strand.slice(j + (takeRes ? 0 : 1)), ...remaining];
        for (let k = 0; k < n; k++) {
          arr[k] = preview[k].value;
          tags[k] = preview[k].tag;
        }
        const writePos = merged.length - 1;
        if (takeRes) i += 1;
        else j += 1;

        pushFrame({
          opType: OperationType.MERGE,
          modifiedIds: [writePos],
          explanation: `Merge compare: take ${chosen.value}${chosen.tag} from ${takeRes ? 'result[i]' : 'strand[j]'} → result[${writePos}].`,
          codeLines: CODE_LINES.merge,
          auxiliary: makeAux(`Pass #${passNum}: Merging`, strand, remaining, merged, { resRead: i, strandRead: j }),
        });
      }
      while (i < prevResult.length) {
        const item = prevResult[i++];
        merged.push(item);
        writes += 1;
        const preview = [...merged, ...prevResult.slice(i), ...remaining];
        for (let k = 0; k < n; k++) {
          arr[k] = preview[k].value;
          tags[k] = preview[k].tag;
        }
        pushFrame({
          opType: OperationType.COPY,
          modifiedIds: [merged.length - 1],
          explanation: `Flush remaining result item ${item.value}${item.tag} → merged[${merged.length - 1}].`,
          codeLines: CODE_LINES.merge,
          auxiliary: makeAux(`Pass #${passNum}: Flush Result`, strand, remaining, merged, { resRead: i }),
        });
      }
      while (j < strand.length) {
        const item = strand[j++];
        merged.push(item);
        writes += 1;
        const preview = [...merged, ...strand.slice(j), ...remaining];
        for (let k = 0; k < n; k++) {
          arr[k] = preview[k].value;
          tags[k] = preview[k].tag;
        }
        pushFrame({
          opType: OperationType.COPY,
          modifiedIds: [merged.length - 1],
          explanation: `Flush remaining strand item ${item.value}${item.tag} → merged[${merged.length - 1}].`,
          codeLines: CODE_LINES.merge,
          auxiliary: makeAux(`Pass #${passNum}: Flush Strand`, strand, remaining, merged, { strandRead: j }),
        });
      }

      result = merged;
      mergeOperations += 1;

      pushFrame({
        opType: OperationType.MERGE,
        finalizedIds: remaining.length === 0 ? makeRange(0, n - 1) : [],
        explanation: `Merged strand #${passNum} into sorted result[${result.length}].`,
        codeLines: CODE_LINES.merge,
        auxiliary: makeAux(`Pass #${passNum}: Merged`, [], remaining, result),
      });
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Strand Sort Complete (${mergeOperations} strands merged): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      auxiliary: makeAux('Complete', []),
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n^2)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(n)' },
    explanation: 'Already sorted lists form 1 strand and finish in O(n); reversed lists form n singleton strands totaling O(n²) merges.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Subsequence extraction sort pulling monotonic ordered strands and merging each into the sorted accumulator.',
    howItWorks: ['Pick first remaining item to seed current strand.', 'Scan remaining left-to-right appending elements ordered after strand tail.', 'Stably merge strand into sorted result until remaining is empty.'],
    invariant: 'Both current strand and accumulated result remain sorted and mutually order-preserving at every merge.',
    stability: {
      isStable: true,
      explanation: 'Elements in earlier strands preserve earlier arrival order via <= (asc) / >= (desc) during two-way merging.',
    },
    pseudocode: `STRAND-SORT(A)\n  while remaining not empty:\n    strand = [remaining.pop(0)]\n    for x in remaining: if x >= strand.last: move x to strand\n    result = STABLE-MERGE(result, strand)`,
    useCases: ['Linked-list datasets exhibiting partial sorted runs.'],
    advantages: ['Adaptive O(n) on ordered inputs, strictly stable.'],
    limitations: ['Quadratic O(n²) worst case on descending inputs and O(n) buffer space.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
