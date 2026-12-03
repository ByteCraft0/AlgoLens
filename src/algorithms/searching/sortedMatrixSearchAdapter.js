/**
 * @file sortedMatrixSearchAdapter.js
 * Search in Sorted 2D Matrix (Staircase Search) Adapter for AlgoLens Phase 02.1 (Batch E).
 */

import { OperationType, SearchingCategoryTag } from '../../engine/types.js';
import {
  buildSearchResult,
  MAX_SEARCH_MATRIX_COLS,
  MAX_SEARCH_MATRIX_ROWS,
  SearchResultType,
  validateSearchingInput,
} from '../../engine/searchingContract.js';
import { createSearchFrame } from './searchingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/sorted_matrix_search.c?raw';

const CPP_SOURCE = `#include <utility>
#include <vector>

std::pair<int, int> sortedMatrixSearch(const std::vector<std::vector<int>>& matrix, int target) {
    if (matrix.empty() || matrix[0].empty()) return {-1, -1};
    int rows = static_cast<int>(matrix.size());
    int cols = static_cast<int>(matrix[0].size());

    int row = 0;
    int col = cols - 1;
    while (row < rows && col >= 0) {
        if (matrix[row][col] == target) {
            return {row, col};
        }
        if (matrix[row][col] > target) {
            col--;
        } else {
            row++;
        }
    }
    return {-1, -1};
}`;

const JS_SOURCE = `function sortedMatrixSearch(matrix, target) {
    if (!matrix.length || !matrix[0].length) return [-1, -1];
    const rows = matrix.length;
    const cols = matrix[0].length;

    let row = 0;
    let col = cols - 1;
    while (row < rows && col >= 0) {
        if (matrix[row][col] === target) {
            return [row, col];
        }
        if (matrix[row][col] > target) {
            col--;
        } else {
            row++;
        }
    }
    return [-1, -1];
}`;

const PYTHON_SOURCE = `def sorted_matrix_search(matrix, target):
    if not matrix or not matrix[0]:
        return (-1, -1)
    rows = len(matrix)
    cols = len(matrix[0])

    row, col = 0, cols - 1
    while row < rows and col >= 0:
        if matrix[row][col] == target:
            return (row, col)
        if matrix[row][col] > target:
            col -= 1
        else:
            row += 1
    return (-1, -1)`;

const JAVA_SOURCE = `public class SortedMatrixSearch {
    public static int[] sortedMatrixSearch(int[][] matrix, int target) {
        if (matrix == null || matrix.length == 0 || matrix[0].length == 0) {
            return new int[]{-1, -1};
        }
        int rows = matrix.length;
        int cols = matrix[0].length;

        int row = 0;
        int col = cols - 1;
        while (row < rows && col >= 0) {
            if (matrix[row][col] == target) {
                return new int[]{row, col};
            }
            if (matrix[row][col] > target) {
                col--;
            } else {
                row++;
            }
        }
        return new int[]{-1, -1};
    }
}`;

const CODE_LINES = {
  init: { c: 22, cpp: 9, javascript: 6, python: 7, java: 9 },
  probe: { c: 25, cpp: 12, javascript: 9, python: 9, java: 12 },
  found: { c: 27, cpp: 13, javascript: 10, python: 10, java: 13 },
  moveLeft: { c: 31, cpp: 16, javascript: 13, python: 12, java: 16 },
  moveDown: { c: 33, cpp: 18, javascript: 15, python: 14, java: 18 },
  notFound: { c: 36, cpp: 21, javascript: 18, python: 15, java: 21 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxRows: MAX_SEARCH_MATRIX_ROWS,
  maxCols: MAX_SEARCH_MATRIX_COLS,
  requiresMatrix: true,
  restrictionNote: `Requires rectangular 2D matrix (up to ${MAX_SEARCH_MATRIX_ROWS}×${MAX_SEARCH_MATRIX_COLS}) with every row and every column sorted ascending.`,
};

export const sortedMatrixSearchAdapter = {
  id: 'sorted-matrix-search',
  name: 'Search in Sorted 2D Matrix',
  category: 'Searching',
  subCategory: '2D Matrix Search',
  categoryTags: [
    SearchingCategoryTag.MATRIX_2D,
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
  ],
  dataStructureType: 'matrix',
  resultType: SearchResultType.MATRIX_COORDINATE,
  description:
    'Staircase search on a row-wise and column-wise ascending sorted 2D matrix starting from top-right (0, cols - 1), eliminating one full row or column per comparison.',
  defaultInput: {
    matrix: [
      [10, 20, 30, 40],
      [15, 25, 35, 45],
      [27, 29, 37, 48],
      [32, 33, 39, 50],
    ],
    target: 29,
  },
  presets: [
    {
      label: '4×4 Default',
      value: {
        matrix: [
          [10, 20, 30, 40],
          [15, 25, 35, 45],
          [27, 29, 37, 48],
          [32, 33, 39, 50],
        ],
        target: 29,
      },
    },
    {
      label: '3×5 Rectangular',
      value: {
        matrix: [
          [2, 6, 11, 18, 25],
          [5, 9, 14, 21, 30],
          [12, 16, 22, 28, 36],
        ],
        target: 22,
      },
    },
    {
      label: 'Bottom-Left Hit',
      value: {
        matrix: [
          [1, 4, 7],
          [2, 5, 8],
          [3, 6, 9],
        ],
        target: 3,
      },
    },
    {
      label: 'Absent',
      value: {
        matrix: [
          [10, 20, 30, 40],
          [15, 25, 35, 45],
          [27, 29, 37, 48],
          [32, 33, 39, 50],
        ],
        target: 26,
      },
    },
    {
      label: 'Negatives',
      value: {
        matrix: [
          [-20, -10, 0],
          [-15, -5, 5],
          [-8, 2, 12],
        ],
        target: -5,
      },
    },
    {
      label: 'Empty',
      value: { matrix: [], target: 10 },
    },
  ],
  capabilities: {
    arrayView: false,
    cellViewToggle: false,
    matrixView: true,
    searchRange: false,
    searchResult: true,
    searchBlocks: false,
    searchFormula: false,
    recursionTree: false,
    callStack: false,
  },
  inputConstraints: INPUT_CONSTRAINTS,

  validateInput(input) {
    return validateSearchingInput(input, INPUT_CONSTRAINTS);
  },

  generateInitialState(input) {
    return Array.isArray(input?.matrix) ? input.matrix.map((r) => [...r]) : [];
  },

  generateFrames(input) {
    const matrix = Array.isArray(input?.matrix) ? input.matrix.map((r) => [...r]) : [];
    const target = Number(input?.target ?? 0);
    const rows = matrix.length;
    const cols = rows > 0 && Array.isArray(matrix[0]) ? matrix[0].length : 0;

    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let matrixRowMoves = 0;
    let matrixColMoves = 0;
    let eliminatedRows = [];
    let eliminatedCols = [];

    const totalCells = rows * cols;
    const buildStats = () => {
      const remaining = Math.max(0, (rows - eliminatedRows.length) * (cols - eliminatedCols.length));
      return {
        comparisons,
        swaps: 0,
        reads,
        writes: 0,
        custom: {
          targetComparisons: comparisons,
          probes,
          iterations,
          rangeReductions: eliminatedRows.length + eliminatedCols.length,
          eliminatedElements: totalCells - remaining,
          matrixRowMoves,
          matrixColMoves,
        },
      };
    };

    if (rows === 0 || cols === 0) {
      return [
        createSearchFrame({
          stepIndex: 0,
          operationType: OperationType.INIT,
          state: matrix,
          explanation: `Initialize Staircase Search for target ${target} on empty matrix (${rows}×${cols}).`,
          codeLines: CODE_LINES.init,
          stats: buildStats(),
          matrix: {
            rows,
            cols,
            activeRow: null,
            activeCol: null,
            eliminatedRows: [],
            eliminatedCols: [],
            direction: null,
            foundCoord: null,
            target,
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            row: null,
            column: null,
            resultType: SearchResultType.MATRIX_COORDINATE,
            target,
            matchedValue: null,
          }),
        }),
        createSearchFrame({
          stepIndex: 1,
          operationType: OperationType.NOT_FOUND,
          state: matrix,
          explanation: `Empty matrix (${rows}×${cols}): target ${target} cannot be present.`,
          codeLines: CODE_LINES.notFound,
          stats: buildStats(),
          matrix: {
            rows,
            cols,
            activeRow: null,
            activeCol: null,
            eliminatedRows: [],
            eliminatedCols: [],
            direction: null,
            foundCoord: null,
            target,
          },
          searchResult: buildSearchResult({
            status: 'not-found',
            found: false,
            row: null,
            column: null,
            resultType: SearchResultType.NOT_FOUND,
            target,
            matchedValue: null,
          }),
        }),
      ];
    }

    const frames = [];
    let row = 0;
    let col = cols - 1;

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: matrix,
        explanation: `Initialize Staircase Search on ${rows}×${cols} sorted matrix for target ${target} at top-right corner (0, ${col}).`,
        codeLines: CODE_LINES.init,
        stats: buildStats(),
        matrix: {
          rows,
          cols,
          activeRow: row,
          activeCol: col,
          eliminatedRows: [],
          eliminatedCols: [],
          direction: 'start',
          foundCoord: null,
          target,
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          row: null,
          column: null,
          resultType: SearchResultType.MATRIX_COORDINATE,
          target,
          matchedValue: null,
        }),
      })
    );

    while (row < rows && col >= 0) {
      iterations += 1;
      probes += 1;
      reads += 1;
      const val = matrix[row][col];

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: matrix,
          explanation: `Probe matrix[${row}][${col}] = ${val} (comparing against target ${target}).`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(),
          matrix: {
            rows,
            cols,
            activeRow: row,
            activeCol: col,
            eliminatedRows: [...eliminatedRows],
            eliminatedCols: [...eliminatedCols],
            direction: null,
            foundCoord: null,
            target,
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            row: null,
            column: null,
            resultType: SearchResultType.MATRIX_COORDINATE,
            target,
            matchedValue: null,
          }),
        })
      );

      comparisons += 1;
      if (val === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: matrix,
            explanation: `Compare matrix[${row}][${col}] (${val}) == target (${target}): match located!`,
            codeLines: CODE_LINES.found,
            stats: buildStats(),
            matrix: {
              rows,
              cols,
              activeRow: row,
              activeCol: col,
              eliminatedRows: [...eliminatedRows],
              eliminatedCols: [...eliminatedCols],
              direction: 'match',
              foundCoord: null,
              target,
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              row: null,
              column: null,
              resultType: SearchResultType.MATRIX_COORDINATE,
              target,
              matchedValue: null,
            }),
          })
        );
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: matrix,
            explanation: `Target ${target} found at matrix coordinate (row=${row}, col=${col}).`,
            codeLines: CODE_LINES.found,
            stats: buildStats(),
            matrix: {
              rows,
              cols,
              activeRow: row,
              activeCol: col,
              eliminatedRows: [...eliminatedRows],
              eliminatedCols: [...eliminatedCols],
              direction: 'found',
              foundCoord: { row, col },
              target,
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              row,
              column: col,
              resultType: SearchResultType.MATRIX_COORDINATE,
              target,
              matchedValue: val,
            }),
          })
        );
        return frames;
      }

      if (val > target) {
        eliminatedCols = [...eliminatedCols, col];
        const prevCol = col;
        col -= 1;
        matrixColMoves += 1;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.MATRIX_MOVE,
            state: matrix,
            explanation: `matrix[${row}][${prevCol}] (${val}) > ${target}: column ${prevCol} eliminated (all values below are >= ${val}); moving left to col=${col}.`,
            codeLines: CODE_LINES.moveLeft,
            stats: buildStats(),
            matrix: {
              rows,
              cols,
              activeRow: col >= 0 ? row : null,
              activeCol: col >= 0 ? col : null,
              eliminatedRows: [...eliminatedRows],
              eliminatedCols: [...eliminatedCols],
              direction: 'left',
              foundCoord: null,
              target,
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              row: null,
              column: null,
              resultType: SearchResultType.MATRIX_COORDINATE,
              target,
              matchedValue: null,
            }),
          })
        );
      } else {
        eliminatedRows = [...eliminatedRows, row];
        const prevRow = row;
        row += 1;
        matrixRowMoves += 1;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.MATRIX_MOVE,
            state: matrix,
            explanation: `matrix[${prevRow}][${col}] (${val}) < ${target}: row ${prevRow} eliminated (all values left are <= ${val}); moving down to row=${row}.`,
            codeLines: CODE_LINES.moveDown,
            stats: buildStats(),
            matrix: {
              rows,
              cols,
              activeRow: row < rows ? row : null,
              activeCol: row < rows ? col : null,
              eliminatedRows: [...eliminatedRows],
              eliminatedCols: [...eliminatedCols],
              direction: 'down',
              foundCoord: null,
              target,
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              row: null,
              column: null,
              resultType: SearchResultType.MATRIX_COORDINATE,
              target,
              matchedValue: null,
            }),
          })
        );
      }
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: matrix,
        explanation: `Staircase cursor exited matrix bounds (${row}, ${col}). Target ${target} is absent.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(),
        matrix: {
          rows,
          cols,
          activeRow: null,
          activeCol: null,
          eliminatedRows: [...eliminatedRows],
          eliminatedCols: [...eliminatedCols],
          direction: 'done',
          foundCoord: null,
          target,
        },
        searchResult: buildSearchResult({
          status: 'not-found',
          found: false,
          row: null,
          column: null,
          resultType: SearchResultType.NOT_FOUND,
          target,
          matchedValue: null,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(rows + cols)',
      worst: 'O(rows + cols)',
      bestNote: 'Target matches at top-right corner (0, cols - 1)',
      averageNote: 'Each step permanently discards one row or one column',
      worstNote: 'At most rows + cols - 1 steps across the staircase path',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Two cursor coordinates (row, col)',
    },
    explanation:
      'Because rows are sorted left-to-right and columns top-to-bottom, starting at top-right makes left-moves strictly smaller and down-moves strictly larger, eliminating a full row or column every step in O(rows + cols) time.',
  },

  educationalDetails: {
    definition:
      'Staircase Search locates a target in a rectangular 2D matrix whose rows and columns are individually sorted in ascending order.',
    coreIntuition:
      'At the top-right cell (0, cols - 1), every cell to the left is <= current and every cell below is >= current—creating an exact decision fork just like a binary search tree root.',
    howItWorks: [
      'Start at top-right corner (row = 0, col = cols - 1).',
      'If matrix[row][col] == target, return (row, col).',
      'If matrix[row][col] > target, all cells below in column col are also > target, so eliminate column col (col--).',
      'If matrix[row][col] < target, all cells left in row row are also < target, so eliminate row row (row++).',
      'If row == rows or col < 0, target is absent.',
    ],
    inputRequirements:
      'Requires a rectangular 2D matrix (up to 10×10) where every row is non-decreasing left-to-right and every column is non-decreasing top-to-bottom. Does NOT assume flattened global row-major order (where matrix[r][cols - 1] <= matrix[r + 1][0]).',
    properties: [
      { name: 'Staircase Elimination', description: 'Discards an entire row or column per step, never revisiting either.' },
      { name: 'Row/Col Sorted vs Flattened', description: 'Works even when row r ends larger than row r+1 starts (where flattened Binary Search fails).' },
    ],
    invariant:
      'All eliminated rows (< row) contain values < target or columns (> col) contain values > target; any remaining match lies in [row..rows-1] × [0..col].',
    pseudocode: `function sortedMatrixSearch(matrix, rows, cols, target):
  row = 0, col = cols - 1
  while row < rows and col >= 0:
    if matrix[row][col] == target: return (row, col)
    if matrix[row][col] > target: col = col - 1
    else: row = row + 1
  return (-1, -1)`,
    advantages: [
      'O(rows + cols) time and O(1) space without flattening or auxiliary storage.',
      'Works on general row/column sorted matrices (Young tableaux).',
    ],
    limitations: [
      'When matrix is strictly globally sorted (last of row r <= first of row r+1), flattened Binary Search achieves faster O(log(rows * cols)) time.',
    ],
    commonMistakes: [
      'Starting at top-left (0, 0) or bottom-right (rows - 1, cols - 1), where both directions move toward larger (or smaller) values with no elimination fork.',
      'Using flattened 1D Binary Search on a matrix whose rows/columns are only independently sorted.',
    ],
    useCases: [
      'Searching Young tableaux, spreadsheet grids, and 2D monotonic tables.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search (applicable only if flattened 1D matrix is sorted)',
    ],
    comparisonWithOthers:
      'Staircase Search guarantees O(rows + cols) for any row-and-column-sorted matrix, whereas flattened Binary Search requires the stronger invariant matrix[r][cols - 1] <= matrix[r + 1][0].',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
