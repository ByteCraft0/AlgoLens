/**
 * @file timSortAdapter.js
 * Educational TimSort Variant Adapter for AlgoLens (Phase 01.COMPLETE).
 * Implements natural run detection, strictly-descending run reversal, minRun insertion extension,
 * run-stack invariants (A > B + C, B > C), and stable buffered merging.
 * Note: Explicitly documented as an educational TimSort variant without production galloping mode.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/tim_sort.c?raw';

const TIM_MIN_MERGE = 6;
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <algorithm>
#include <vector>

struct TimRun { int start; int len; };

int computeMinRun(int n) {
    int r = 0;
    while (n >= 6) { r |= (n & 1); n >>= 1; }
    return n + r;
}

void insertionSortRange(std::vector<int>& arr, int lo, int start, int hi) {
    for (int i = start; i <= hi; i++) {
        int key = arr[i], j = i - 1;
        while (j >= lo && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
        arr[j + 1] = key;
    }
}

void mergeRuns(std::vector<int>& arr, int s1, int l1, int l2) {
    std::vector<int> left(arr.begin() + s1, arr.begin() + s1 + l1);
    int i = 0, j = s1 + l1, end2 = j + l2, k = s1;
    while (i < l1 && j < end2) arr[k++] = (left[i] <= arr[j]) ? left[i++] : arr[j++];
    while (i < l1) arr[k++] = left[i++];
}

void timSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minRun = computeMinRun(n);
    std::vector<TimRun> stack;
    for (int lo = 0; lo < n; ) {
        int hi = lo + 1;
        if (hi < n && arr[hi] < arr[lo]) {
            while (hi < n && arr[hi] < arr[hi - 1]) hi++;
            std::reverse(arr.begin() + lo, arr.begin() + hi);
        } else {
            while (hi < n && arr[hi] >= arr[hi - 1]) hi++;
        }
        int runLen = hi - lo;
        int targetLen = std::min(minRun, n - lo);
        if (runLen < targetLen) {
            insertionSortRange(arr, lo, lo + runLen, lo + targetLen - 1);
            runLen = targetLen;
        }
        stack.push_back({lo, runLen});
        lo += runLen;
        while (stack.size() > 1) {
            int k = static_cast<int>(stack.size()) - 2;
            if ((k > 0 && stack[k - 1].len <= stack[k].len + stack[k + 1].len) ||
                stack[k].len <= stack[k + 1].len) {
                if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
                mergeRuns(arr, stack[k].start, stack[k].len, stack[k + 1].len);
                stack[k].len += stack[k + 1].len;
                stack.erase(stack.begin() + k + 1);
            } else break;
        }
    }
    while (stack.size() > 1) {
        int k = static_cast<int>(stack.size()) - 2;
        if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
        mergeRuns(arr, stack[k].start, stack[k].len, stack[k + 1].len);
        stack[k].len += stack[k + 1].len;
        stack.erase(stack.begin() + k + 1);
    }
}`;

const JS_SOURCE = `function timSort(arr) {
    const n = arr.length;
    if (n <= 1) return arr;
    let r = 0, m = n;
    while (m >= 6) { r |= (m & 1); m >>= 1; }
    const minRun = m + r;
    const stack = [];
    const mergeRuns = (s1, l1, l2) => {
        const left = arr.slice(s1, s1 + l1);
        let i = 0, j = s1 + l1, end2 = j + l2, k = s1;
        while (i < l1 && j < end2) arr[k++] = left[i] <= arr[j] ? left[i++] : arr[j++];
        while (i < l1) arr[k++] = left[i++];
    };
    for (let lo = 0; lo < n; ) {
        let hi = lo + 1;
        if (hi < n && arr[hi] < arr[lo]) {
            while (hi < n && arr[hi] < arr[hi - 1]) hi++;
            for (let a = lo, b = hi - 1; a < b; a++, b--) [arr[a], arr[b]] = [arr[b], arr[a]];
        } else {
            while (hi < n && arr[hi] >= arr[hi - 1]) hi++;
        }
        const target = Math.min(minRun, n - lo);
        if (hi - lo < target) {
            for (let i = hi; i < lo + target; i++) {
                const key = arr[i]; let j = i - 1;
                while (j >= lo && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
                arr[j + 1] = key;
            }
            hi = lo + target;
        }
        stack.push({ start: lo, len: hi - lo });
        lo = hi;
        while (stack.length > 1) {
            let k = stack.length - 2;
            if ((k > 0 && stack[k - 1].len <= stack[k].len + stack[k + 1].len) ||
                stack[k].len <= stack[k + 1].len) {
                if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
                mergeRuns(stack[k].start, stack[k].len, stack[k + 1].len);
                stack[k].len += stack[k + 1].len;
                stack.splice(k + 1, 1);
            } else break;
        }
    }
    while (stack.length > 1) {
        let k = stack.length - 2;
        if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
        mergeRuns(stack[k].start, stack[k].len, stack[k + 1].len);
        stack[k].len += stack[k + 1].len;
        stack.splice(k + 1, 1);
    }
    return arr;
}`;

const PYTHON_SOURCE = `def tim_sort_edu(arr):
    n = len(arr)
    if n <= 1:
        return arr
    r, m = 0, n
    while m >= 6:
        r |= (m & 1)
        m >>= 1
    min_run = m + r
    stack = []
    def merge_runs(s1, l1, l2):
        left = arr[s1:s1 + l1]
        i, j, end2, k = 0, s1 + l1, s1 + l1 + l2, s1
        while i < l1 and j < end2:
            if left[i] <= arr[j]:
                arr[k] = left[i]; i += 1
            else:
                arr[k] = arr[j]; j += 1
            k += 1
        while i < l1:
            arr[k] = left[i]; i += 1; k += 1
    lo = 0
    while lo < n:
        hi = lo + 1
        if hi < n and arr[hi] < arr[lo]:
            while hi < n and arr[hi] < arr[hi - 1]: hi += 1
            arr[lo:hi] = arr[lo:hi][::-1]
        else:
            while hi < n and arr[hi] >= arr[hi - 1]: hi += 1
        target = min(min_run, n - lo)
        if hi - lo < target:
            for i in range(hi, lo + target):
                key = arr[i]; j = i - 1
                while j >= lo and arr[j] > key:
                    arr[j + 1] = arr[j]; j -= 1
                arr[j + 1] = key
            hi = lo + target
        stack.append([lo, hi - lo])
        lo = hi
        while len(stack) > 1:
            k = len(stack) - 2
            if (k > 0 and stack[k - 1][1] <= stack[k][1] + stack[k + 1][1]) or stack[k][1] <= stack[k + 1][1]:
                if k > 0 and stack[k - 1][1] < stack[k + 1][1]: k -= 1
                merge_runs(stack[k][0], stack[k][1], stack[k + 1][1])
                stack[k][1] += stack[k + 1][1]
                stack.pop(k + 1)
            else:
                break
    while len(stack) > 1:
        k = len(stack) - 2
        if k > 0 and stack[k - 1][1] < stack[k + 1][1]: k -= 1
        merge_runs(stack[k][0], stack[k][1], stack[k + 1][1])
        stack[k][1] += stack[k + 1][1]
        stack.pop(k + 1)
    return arr`;

const JAVA_SOURCE = `public class EducationalTimSort {
    static int computeMinRun(int n) {
        int r = 0;
        while (n >= 6) { r |= (n & 1); n >>= 1; }
        return n + r;
    }

    static void mergeRuns(int[] arr, int s1, int l1, int l2) {
        int[] left = new int[l1];
        System.arraycopy(arr, s1, left, 0, l1);
        int i = 0, j = s1 + l1, end2 = j + l2, k = s1;
        while (i < l1 && j < end2) arr[k++] = (left[i] <= arr[j]) ? left[i++] : arr[j++];
        while (i < l1) arr[k++] = left[i++];
    }

    public static void timSort(int[] arr) {
        int n = arr.length;
        if (n <= 1) return;
        int minRun = computeMinRun(n);
        int[][] stack = new int[n][2];
        int top = 0;
        for (int lo = 0; lo < n; ) {
            int hi = lo + 1;
            if (hi < n && arr[hi] < arr[lo]) {
                while (hi < n && arr[hi] < arr[hi - 1]) hi++;
                for (int a = lo, b = hi - 1; a < b; a++, b--) {
                    int t = arr[a]; arr[a] = arr[b]; arr[b] = t;
                }
            } else {
                while (hi < n && arr[hi] >= arr[hi - 1]) hi++;
            }
            int target = Math.min(minRun, n - lo);
            if (hi - lo < target) {
                for (int i = hi; i < lo + target; i++) {
                    int key = arr[i], j = i - 1;
                    while (j >= lo && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
                    arr[j + 1] = key;
                }
                hi = lo + target;
            }
            stack[top][0] = lo; stack[top][1] = hi - lo; top++; lo = hi;
            while (top > 1) {
                int k = top - 2;
                if ((k > 0 && stack[k - 1][1] <= stack[k][1] + stack[k + 1][1]) || stack[k][1] <= stack[k + 1][1]) {
                    if (k > 0 && stack[k - 1][1] < stack[k + 1][1]) k--;
                    mergeRuns(arr, stack[k][0], stack[k][1], stack[k + 1][1]);
                    stack[k][1] += stack[k + 1][1];
                    if (k + 1 < top - 1) stack[k + 1] = stack[k + 2];
                    top--;
                } else break;
            }
        }
        while (top > 1) {
            int k = top - 2;
            if (k > 0 && stack[k - 1][1] < stack[k + 1][1]) k--;
            mergeRuns(arr, stack[k][0], stack[k][1], stack[k + 1][1]);
            stack[k][1] += stack[k + 1][1];
            if (k + 1 < top - 1) stack[k + 1] = stack[k + 2];
            top--;
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 92, cpp: 27, javascript: 1, python: 1, java: 15 },
  detectRun: { c: 44, cpp: 33, javascript: 15, python: 23, java: 22 },
  reverseRun: { c: 54, cpp: 36, javascript: 18, python: 26, java: 25 },
  extendRun: { c: 108, cpp: 42, javascript: 22, python: 31, java: 31 },
  mergeRun: { c: 63, cpp: 51, javascript: 37, python: 43, java: 43 },
  complete: { c: 162, cpp: 65, javascript: 49, python: 54, java: 57 },
});

export const timSortAdapter = {
  id: 'tim-sort',
  name: 'TimSort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.HYBRID,
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.ADAPTIVE,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Educational TimSort hybrid detecting natural ascending/descending runs, reversing descending runs, extending short runs to minRun via Insertion Sort, and merging via run-stack invariants.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: false,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: false,
    auxiliaryArrays: true,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: 'Educational TimSort variant (natural runs, TIM_MIN_MERGE=6 yields minRun 3–5, invariant merges; omits galloping mode).',
  },

  presets: [
    { label: 'Default (C Ref)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Natural Runs (n=14)', values: [10, 20, 30, 50, 40, 25, 15, 5, 12, 18, 24, 9, 7, 3] },
    { label: 'Duplicate Stability', values: [4, 2, 4, 1, 2, 4, 2] },
  ],

  validateInput(input) { return validateConfiguredSortingInput(input, this.inputConstraints); },
  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let naturalRuns = 0;
    let mergeOperations = 0;

    let minRun = n;
    if (Number.isInteger(options?.minRunOverride) && options.minRunOverride >= 2) {
      minRun = options.minRunOverride;
    } else if (n >= TIM_MIN_MERGE) {
      let r = 0;
      let m = n;
      while (m >= TIM_MIN_MERGE) {
        r |= m & 1;
        m >>= 1;
      }
      minRun = m + r;
    }

    const runStack = [];

    const buildAux = (phaseLabel, leftBuf = [], leftTags = [], leftRead = null) => ({
      title: `Educational TimSort (minRun=${minRun})`,
      phaseLabel,
      buffers: [
        {
          id: 'runStack',
          label: `Run Stack (${runStack.length})`,
          role: 'buffer',
          items: runStack.map((run, idx) => ({
            index: idx,
            key: `R${idx}`,
            value: `[${run.start}..${run.start + run.len - 1}]`,
          })),
        },
        ...(leftBuf.length > 0
          ? [
              {
                id: 'leftRun',
                label: `Left Run Temp[${leftBuf.length}]`,
                role: 'merge-run',
                pointers: leftRead !== null ? { i: leftRead } : {},
                readIndices: leftRead !== null && leftRead < leftBuf.length ? [leftRead] : [],
                items: leftBuf.map((v, idx) => ({
                  index: idx,
                  value: v,
                  tag: leftTags[idx] || '',
                  status: leftRead === idx ? 'read' : 'idle',
                })),
              },
            ]
          : []),
      ],
    });

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      auxLabel = 'Idle',
      leftBuf = [],
      leftTags = [],
      leftRead = null,
      reversalRange = null,
      pointers = [],
    }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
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
            naturalRuns,
            mergeOperations,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          auxiliary: buildAux(auxLabel, leftBuf, leftTags, leftRead),
          array: {
            displayMode: 'bars',
            reversalRange,
            pointers,
            regions: runStack.map((run, idx) => ({
              label: `Run ${idx}`,
              start: run.start,
              end: run.start + run.len - 1,
            })),
          },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Educational TimSort (minRun = ${minRun}) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
      auxLabel: 'Initialized',
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `TimSort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const mergeRunsAt = (nIdx, triggerReason = 'Invariant collapse') => {
      const s1 = runStack[nIdx].start;
      const l1 = runStack[nIdx].len;
      const l2 = runStack[nIdx + 1].len;
      const leftBuf = arr.slice(s1, s1 + l1);
      const leftTags = tags.slice(s1, s1 + l1);
      reads += l1;

      mergeOperations += 1;
      pushFrame({
        opType: OperationType.ALLOCATE,
        activeIds: makeRange(s1, s1 + l1 + l2 - 1),
        explanation: `${triggerReason}: merging Run[${nIdx}] [${s1}..${s1 + l1 - 1}] (len=${l1}) + Run[${nIdx + 1}] [${s1 + l1}..${s1 + l1 + l2 - 1}] (len=${l2}).`,
        codeLines: CODE_LINES.mergeRun,
        auxLabel: `Prepare Merge [${s1}..${s1 + l1 + l2 - 1}]`,
        leftBuf,
        leftTags,
        leftRead: 0,
      });

      let i = 0;
      let j = s1 + l1;
      const end2 = j + l2;
      let k = s1;

      while (i < l1 && j < end2) {
        comparisons += 1;
        reads += 2;
        const takeLeft = leftBuf[i] <= arr[j];
        if (takeLeft) {
          arr[k] = leftBuf[i];
          tags[k] = leftTags[i];
          i += 1;
        } else {
          arr[k] = arr[j];
          tags[k] = tags[j];
          j += 1;
        }
        writes += 1;
        pushFrame({
          opType: OperationType.MERGE,
          comparisonIds: j < end2 ? [j] : [],
          modifiedIds: [k],
          explanation: `Merge compare: ${takeLeft ? `take Left[${i - 1}] (${arr[k]}${tags[k]})` : `take Right[${j - 1}] (${arr[k]}${tags[k]})`} → arr[${k}].`,
          codeLines: CODE_LINES.mergeRun,
          auxLabel: 'Merging Runs',
          leftBuf,
          leftTags,
          leftRead: i,
          pointers: [{ name: 'k', index: k }, ...(j < end2 ? [{ name: 'j', index: j }] : [])],
        });
        k += 1;
      }
      while (i < l1) {
        arr[k] = leftBuf[i];
        tags[k] = leftTags[i];
        writes += 1;
        i += 1;
        pushFrame({
          opType: OperationType.COPY,
          modifiedIds: [k],
          explanation: `Copy remaining Left[${i - 1}] (${arr[k]}${tags[k]}) → arr[${k}].`,
          codeLines: CODE_LINES.mergeRun,
          auxLabel: 'Flush Left Buffer',
          leftBuf,
          leftTags,
          leftRead: i,
          pointers: [{ name: 'k', index: k }],
        });
        k += 1;
      }

      runStack[nIdx].len = l1 + l2;
      runStack.splice(nIdx + 1, 1);

      pushFrame({
        opType: OperationType.MERGE,
        modifiedIds: makeRange(s1, s1 + l1 + l2 - 1),
        explanation: `Merged stack run → [${s1}..${s1 + l1 + l2 - 1}]; Run Stack size is now ${runStack.length}.`,
        codeLines: CODE_LINES.mergeRun,
        auxLabel: 'Stack Updated After Merge',
      });
    };

    let lo = 0;
    while (lo < n) {
      naturalRuns += 1;
      let runHi = lo + 1;
      let runLen = 1;
      if (runHi < n) {
        comparisons += 1;
        reads += 2;
        const isDescendingRun = arr[runHi] < arr[lo];
        pushFrame({
          opType: OperationType.COMPARE,
          comparisonIds: [lo, runHi],
          explanation: `Probe natural run start [${lo}..${runHi}]: ${arr[runHi]}${tags[runHi]} ${isDescendingRun ? '<' : '>='} ${arr[lo]}${tags[lo]} (${isDescendingRun ? 'descending' : 'ascending'}).`,
          codeLines: CODE_LINES.detectRun,
          auxLabel: `Scan Run #${naturalRuns}`,
        });
        if (isDescendingRun) {
          while (runHi + 1 < n) {
            comparisons += 1;
            reads += 2;
            const continues = arr[runHi + 1] < arr[runHi];
            pushFrame({
              opType: OperationType.COMPARE,
              activeIds: makeRange(lo, runHi),
              comparisonIds: [runHi, runHi + 1],
              explanation: `Descending run check [${runHi}] vs [${runHi + 1}]: ${arr[runHi + 1]}${tags[runHi + 1]} ${continues ? '<' : '>='} ${arr[runHi]}${tags[runHi]} → ${continues ? 'extend' : 'end run'}.`,
              codeLines: CODE_LINES.detectRun,
              auxLabel: `Scanning Descending Run [${lo}..${runHi}]`,
            });
            if (continues) runHi += 1;
            else break;
          }
          runLen = runHi - lo + 1;
          pushFrame({
            opType: OperationType.HIGHLIGHT,
            activeIds: makeRange(lo, runHi),
            explanation: `Detected strictly descending natural run #${naturalRuns} [${lo}..${runHi}] (len=${runLen}).`,
            codeLines: CODE_LINES.detectRun,
            auxLabel: `Descending Run [${lo}..${runHi}]`,
          });

          // Reverse strictly descending run safely step-by-step
          let l = lo;
          let r = runHi;
          while (l < r) {
            [arr[l], arr[r]] = [arr[r], arr[l]];
            [tags[l], tags[r]] = [tags[r], tags[l]];
            swaps += 1;
            reads += 2;
            writes += 2;
            pushFrame({
              opType: OperationType.REVERSE,
              modifiedIds: [l, r],
              explanation: `Reverse descending run: swapped arr[${l}] ⇄ arr[${r}].`,
              codeLines: CODE_LINES.reverseRun,
              auxLabel: 'Reversing Descending Run',
              reversalRange: { start: lo, end: runHi, label: `flip(${lo}..${runHi})` },
            });
            l += 1;
            r -= 1;
          }
        } else {
          while (runHi + 1 < n) {
            comparisons += 1;
            reads += 2;
            const continues = arr[runHi + 1] >= arr[runHi];
            pushFrame({
              opType: OperationType.COMPARE,
              activeIds: makeRange(lo, runHi),
              comparisonIds: [runHi, runHi + 1],
              explanation: `Ascending run check [${runHi}] vs [${runHi + 1}]: ${arr[runHi + 1]}${tags[runHi + 1]} ${continues ? '>=' : '<'} ${arr[runHi]}${tags[runHi]} → ${continues ? 'extend' : 'end run'}.`,
              codeLines: CODE_LINES.detectRun,
              auxLabel: `Scanning Natural Run [${lo}..${runHi}]`,
            });
            if (continues) runHi += 1;
            else break;
          }
          runLen = runHi - lo + 1;
          pushFrame({
            opType: OperationType.HIGHLIGHT,
            activeIds: makeRange(lo, runHi),
            explanation: `Detected ascending natural run #${naturalRuns} [${lo}..${runHi}] (len=${runLen}).`,
            codeLines: CODE_LINES.detectRun,
            auxLabel: `Natural Run [${lo}..${runHi}]`,
          });
        }
      }

      const targetLen = Math.min(n - lo, minRun);
      if (runLen < targetLen) {
        const rightEnd = lo + targetLen - 1;
        for (let idx = lo + runLen; idx <= rightEnd; idx++) {
          const key = arr[idx];
          const keyTag = tags[idx];
          reads += 1;
          pushFrame({
            opType: OperationType.READ,
            activeIds: [idx],
            explanation: `Insertion extend [${lo}..${rightEnd}]: extract key arr[${idx}] = ${key}${keyTag}.`,
            codeLines: CODE_LINES.extendRun,
            auxLabel: `Extend Run to minRun=${targetLen}`,
            pointers: [{ name: 'key', index: idx }],
          });

          let j = idx - 1;
          while (j >= lo) {
            comparisons += 1;
            reads += 1;
            const shouldShift = arr[j] > key;
            if (shouldShift) {
              arr[j + 1] = arr[j];
              tags[j + 1] = tags[j];
              writes += 1;
              pushFrame({
                opType: OperationType.SHIFT,
                comparisonIds: [j],
                modifiedIds: [j + 1],
                explanation: `Shift ${arr[j + 1]}${tags[j + 1]} > ${key}${keyTag} rightward to [${j + 1}].`,
                codeLines: CODE_LINES.extendRun,
                auxLabel: 'Insertion Shift',
                pointers: [{ name: 'j', index: j }],
              });
              j -= 1;
            } else {
              break;
            }
          }
          arr[j + 1] = key;
          tags[j + 1] = keyTag;
          writes += 1;
          pushFrame({
            opType: OperationType.INSERT,
            modifiedIds: [j + 1],
            explanation: `Insert held key ${key}${keyTag} at [${j + 1}].`,
            codeLines: CODE_LINES.extendRun,
            auxLabel: 'Insertion Place',
            pointers: [{ name: 'ins', index: j + 1 }],
          });
        }
        runLen = targetLen;
      }

      runStack.push({ start: lo, len: runLen });
      pushFrame({
        opType: OperationType.STAGE_TRANSITION,
        activeIds: makeRange(lo, lo + runLen - 1),
        explanation: `Push Run[${runStack.length - 1}] = [${lo}..${lo + runLen - 1}] (len=${runLen}) onto Run Stack.`,
        codeLines: CODE_LINES.detectRun,
        auxLabel: `Pushed Run [${lo}..${lo + runLen - 1}]`,
      });
      lo += runLen;

      // Collapse runs violating TimSort stack invariants
      while (runStack.length > 1) {
        let nIdx = runStack.length - 2;
        const cond1 =
          nIdx > 0 && runStack[nIdx - 1].len <= runStack[nIdx].len + runStack[nIdx + 1].len;
        const cond2 = runStack[nIdx].len <= runStack[nIdx + 1].len;
        if (!cond1 && !cond2) break;
        if (nIdx > 0 && runStack[nIdx - 1].len < runStack[nIdx + 1].len) nIdx -= 1;
        mergeRunsAt(nIdx, cond1 ? 'Invariant 1 (A <= B + C)' : 'Invariant 2 (B <= C)');
      }
    }

    while (runStack.length > 1) {
      let nIdx = runStack.length - 2;
      if (nIdx > 0 && runStack[nIdx - 1].len < runStack[nIdx + 1].len) nIdx -= 1;
      mergeRunsAt(nIdx, 'Final stack collapse');
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Educational TimSort Complete (${naturalRuns} natural runs, ${mergeOperations} merges): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      auxLabel: 'Complete',
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n log n)', worst: 'O(n log n)' },
    space: { auxiliary: 'O(n)' },
    explanation: 'Exploits pre-existing ascending/descending natural runs in O(n) while enforcing balanced stack invariants for guaranteed O(n log n) worst-case merging.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Adaptive, stable hybrid of Insertion Sort and Merge Sort detecting natural ascending/descending runs and merging via logarithmic stack invariants.',
    howItWorks: ['Scan natural ascending (>=) or strictly descending (<, reversed) runs.', 'Extend runs shorter than minRun via Insertion Sort.', 'Maintain stack invariants A > B + C and B > C before collapsing remaining runs.'],
    invariant: 'Run Stack Invariants guarantee stack height stays O(log n) and consecutive merge pairs stay nearly balanced.',
    stability: {
      isStable: true,
      explanation: 'Strict inequality reversal of descending runs avoids flipping duplicates, Insertion extension uses >, and run merges prefer left buffer on <=.',
    },
    pseudocode: `TIMSORT-EDU(A, n)\n  minRun = computeMinRun(n)\n  while lo < n:\n    run = countAndReverseNaturalRun(A, lo)\n    extendWithInsertion(run, minRun)\n    push run & merge while stack invariants fail\n  merge remaining stack runs`,
    useCases: ['Real-world structured data containing pre-sorted segments or reversed runs (modeled after Python/Java TimSort without galloping).'],
    advantages: ['Adaptive O(n) on sorted/reverse-sorted runs while keeping worst-case O(n log n) stability.'],
    limitations: ['Educational variant omits binary-search insertion and galloping mode used in production CPython/OpenJDK.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
