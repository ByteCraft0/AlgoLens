/**
 * @file backtrackingOps.js
 * Backtracking Studio Engines: N-Queens, Sudoku Solver, Rat in a Maze, Permutations, Combination Sum, Word Search.
 */

import { ADVANCED_LIMITS, AdvancedAlgorithmId } from './contracts.js';
import { createAdvancedFrameBuilder } from './frameBuilder.js';
import { validateMazePath, validateNQueensBoard, validateSudokuBoard, validateWordSearchPath } from './invariants.js';

export function runNQueens(input = {}) {
  const n = Number(input.n ?? 4);
  const findAll = Boolean(input.findAll);
  if (!Number.isInteger(n) || n < 1 || n > ADVANCED_LIMITS.MAX_QUEENS) {
    return {
      valid: false,
      error: `N-Queens requires integer n in [1, ${ADVANCED_LIMITS.MAX_QUEENS}].`,
      frames: [],
      summary: null,
    };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.N_QUEENS, 'backtracking');
  const queens = Array(n).fill(-1);
  const solutions = [];
  let backtracks = 0;
  let truncatedEnumeration = false;

  function isSafe(row, col) {
    for (let r = 0; r < row; r++) {
      const c = queens[r];
      if (c === col || Math.abs(r - row) === Math.abs(c - col)) return false;
    }
    return true;
  }

  function solve(row) {
    if (row === n) {
      solutions.push([...queens]);
      fb.pushFrame({
        message: `Solution #${solutions.length} found: [${queens.join(', ')}].`,
        codeLine: 4,
        snapshot: { kind: 'n-queens', n, queens: [...queens], activeRow: row - 1, status: 'solved', solutions: solutions.map((s) => [...s]) },
        metrics: { solutions: solutions.length, backtracks },
      });
      if (!findAll) return true;
      if (solutions.length >= ADVANCED_LIMITS.MAX_ENUM_RESULTS) {
        truncatedEnumeration = true;
        return true;
      }
      return false;
    }

    for (let col = 0; col < n; col++) {
      if (isSafe(row, col)) {
        queens[row] = col;
        fb.pushFrame({
          message: `Place queen at row ${row}, col ${col}.`,
          codeLine: 8,
          snapshot: { kind: 'n-queens', n, queens: [...queens], activeRow: row, activeCol: col, status: 'placed', solutions: solutions.map((s) => [...s]) },
          metrics: { solutions: solutions.length, backtracks },
        });
        if (solve(row + 1) && !findAll) return true;
        if (truncatedEnumeration) return true;
        queens[row] = -1;
        backtracks++;
        fb.pushFrame({
          message: `Backtrack: remove queen from row ${row}, col ${col}.`,
          codeLine: 10,
          snapshot: { kind: 'n-queens', n, queens: [...queens], activeRow: row, activeCol: col, status: 'backtrack', solutions: solutions.map((s) => [...s]) },
          metrics: { solutions: solutions.length, backtracks },
        });
      }
    }
    return false;
  }

  solve(0);

  const validBoards = solutions.every((sol) => validateNQueensBoard(n, sol));
  const summary = {
    algorithm: AdvancedAlgorithmId.N_QUEENS,
    n,
    solutions,
    solutionCount: solutions.length,
    backtracks,
    truncatedEnumeration,
    invariantValid: validBoards,
  };

  fb.pushFrame({
    message: solutions.length > 0
      ? `N-Queens (${n}x${n}) complete: ${solutions.length} solution(s), ${backtracks} backtrack(s).`
      : `No solution exists for ${n}-Queens.`,
    codeLine: 12,
    snapshot: { kind: 'n-queens', n, queens: solutions[0] ? [...solutions[0]] : Array(n).fill(-1), solutions: solutions.map((s) => [...s]) },
    metrics: { solutions: solutions.length, backtracks },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runSudokuSolver(input = {}) {
  const raw = input.board;
  if (!Array.isArray(raw) || raw.length !== 9 || raw.some((r) => !Array.isArray(r) || r.length !== 9)) {
    return { valid: false, error: 'Sudoku requires a 9x9 integer grid.', frames: [], summary: null };
  }
  const original = raw.map((row) => row.map((v) => Number(v)));
  const board = original.map((row) => [...row]);

  // Validate initial clues
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (!Number.isInteger(val) || val < 0 || val > 9) {
        return { valid: false, error: `Invalid Sudoku cell (${r},${c}) = ${val}.`, frames: [], summary: null };
      }
      if (val !== 0) {
        board[r][c] = 0;
        if (!canPlace(board, r, c, val)) {
          return { valid: false, error: `Contradictory initial clue ${val} at (${r},${c}).`, frames: [], summary: null };
        }
        board[r][c] = val;
      }
    }
  }

  function canPlace(grid, r, c, num) {
    for (let i = 0; i < 9; i++) {
      if (grid[r][i] === num || grid[i][c] === num) return false;
      const br = 3 * Math.floor(r / 3) + Math.floor(i / 3);
      const bc = 3 * Math.floor(c / 3) + (i % 3);
      if (grid[br][bc] === num) return false;
    }
    return true;
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.SUDOKU_SOLVER, 'backtracking');
  let backtracks = 0;
  let steps = 0;

  fb.pushFrame({
    message: 'Initialized 9x9 Sudoku solver with fixed clues.',
    codeLine: 1,
    snapshot: { kind: 'sudoku', board: board.map((r) => [...r]), original, activeCell: null },
    metrics: { backtracks: 0 },
  });

  function solve() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;
        for (let num = 1; num <= 9; num++) {
          if (canPlace(board, r, c, num)) {
            board[r][c] = num;
            steps++;
            if (steps <= 120) {
              fb.pushFrame({
                message: `Place ${num} at (${r + 1}, ${c + 1}).`,
                codeLine: 6,
                snapshot: { kind: 'sudoku', board: board.map((row) => [...row]), original, activeCell: [r, c], action: 'place' },
                metrics: { backtracks },
              });
            }
            if (solve()) return true;
            board[r][c] = 0;
            backtracks++;
            if (steps <= 120) {
              fb.pushFrame({
                message: `Backtrack: clear (${r + 1}, ${c + 1}).`,
                codeLine: 8,
                snapshot: { kind: 'sudoku', board: board.map((row) => [...row]), original, activeCell: [r, c], action: 'undo' },
                metrics: { backtracks },
              });
            }
          }
        }
        return false;
      }
    }
    return true;
  }

  const solved = solve();
  const validGrid = solved ? validateSudokuBoard(board, original) : false;
  const summary = {
    algorithm: AdvancedAlgorithmId.SUDOKU_SOLVER,
    solved,
    board: board.map((r) => [...r]),
    backtracks,
    invariantValid: !solved || validGrid,
    traceTruncated: fb.isTruncated() || steps > 120,
  };

  fb.pushFrame({
    message: solved ? `Sudoku solved (${backtracks} backtrack(s)).` : 'Sudoku puzzle has no valid solution.',
    codeLine: 11,
    snapshot: { kind: 'sudoku', board: board.map((r) => [...r]), original, activeCell: null },
    metrics: { backtracks },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runRatInAMaze(input = {}) {
  const maze = input.maze;
  if (!Array.isArray(maze) || maze.length === 0 || maze.length > ADVANCED_LIMITS.MAX_GRID_DIM ||
      !Array.isArray(maze[0]) || maze[0].length === 0 || maze[0].length > ADVANCED_LIMITS.MAX_GRID_DIM) {
    return { valid: false, error: `Maze must be non-empty up to ${ADVANCED_LIMITS.MAX_GRID_DIM}x${ADVANCED_LIMITS.MAX_GRID_DIM}.`, frames: [], summary: null };
  }
  const rows = maze.length;
  const cols = maze[0].length;
  if (maze.some((row) => !Array.isArray(row) || row.length !== cols)) {
    return { valid: false, error: 'Maze must be a rectangular grid.', frames: [], summary: null };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.RAT_IN_A_MAZE, 'backtracking');
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const path = [];
  let backtracks = 0;
  const dirs = [[1, 0, 'D'], [0, 1, 'R'], [-1, 0, 'U'], [0, -1, 'L']];

  function dfs(r, c) {
    if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r][c] !== 1 || visited[r][c]) {
      return false;
    }
    visited[r][c] = true;
    path.push([r, c]);

    fb.pushFrame({
      message: `Visit cell (${r}, ${c}).`,
      codeLine: 4,
      snapshot: { kind: 'maze', maze, path: path.map((p) => [...p]), active: [r, c], action: 'visit' },
      metrics: { pathLength: path.length, backtracks },
    });

    if (r === rows - 1 && c === cols - 1) return true;

    for (const [dr, dc] of dirs) {
      if (dfs(r + dr, c + dc)) return true;
    }

    path.pop();
    visited[r][c] = false;
    backtracks++;
    fb.pushFrame({
      message: `Dead end at (${r}, ${c}): backtrack.`,
      codeLine: 9,
      snapshot: { kind: 'maze', maze, path: path.map((p) => [...p]), active: [r, c], action: 'backtrack' },
      metrics: { pathLength: path.length, backtracks },
    });
    return false;
  }

  const found = dfs(0, 0);
  const invariantValid = !found || validateMazePath(maze, path);
  const summary = {
    algorithm: AdvancedAlgorithmId.RAT_IN_A_MAZE,
    found,
    path: found ? path.map((p) => [...p]) : [],
    backtracks,
    invariantValid,
  };

  fb.pushFrame({
    message: found ? `Path found with length ${path.length} (${backtracks} backtrack(s)).` : 'No valid path exists in maze.',
    codeLine: 11,
    snapshot: { kind: 'maze', maze, path: found ? path.map((p) => [...p]) : [], active: null },
    metrics: { pathLength: found ? path.length : 0, backtracks },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runPermutations(input = {}) {
  const raw = Array.isArray(input.items) ? input.items : [1, 2, 3];
  if (raw.length > ADVANCED_LIMITS.MAX_PERMUTATION_ITEMS) {
    return { valid: false, error: `Permutations studio supports at most ${ADVANCED_LIMITS.MAX_PERMUTATION_ITEMS} items.`, frames: [], summary: null };
  }
  const sorted = raw.map((v) => Number(v));
  if (sorted.some((v) => !Number.isFinite(v))) {
    return { valid: false, error: 'All items must be finite numbers.', frames: [], summary: null };
  }
  sorted.sort((a, b) => a - b);

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.PERMUTATIONS, 'backtracking');
  const used = Array(sorted.length).fill(false);
  const current = [];
  const results = [];
  let backtracks = 0;

  function dfs() {
    if (current.length === sorted.length) {
      results.push([...current]);
      fb.pushFrame({
        message: `Completed permutation [${current.join(', ')}].`,
        codeLine: 3,
        snapshot: { kind: 'decision-list', items: sorted, current: [...current], results: results.map((r) => [...r]) },
        metrics: { count: results.length, backtracks },
      });
      return;
    }

    for (let i = 0; i < sorted.length; i++) {
      if (used[i]) continue;
      if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue;
      used[i] = true;
      current.push(sorted[i]);
      fb.pushFrame({
        message: `Choose ${sorted[i]} (prefix [${current.join(', ')}]).`,
        codeLine: 7,
        snapshot: { kind: 'decision-list', items: sorted, current: [...current], results: results.map((r) => [...r]) },
        metrics: { count: results.length, backtracks },
      });
      dfs();
      current.pop();
      used[i] = false;
      backtracks++;
    }
  }

  dfs();
  const summary = {
    algorithm: AdvancedAlgorithmId.PERMUTATIONS,
    items: sorted,
    permutations: results,
    count: results.length,
    backtracks,
  };

  fb.pushFrame({
    message: `Generated ${results.length} unique permutation(s).`,
    codeLine: 10,
    snapshot: { kind: 'decision-list', items: sorted, current: [], results: results.map((r) => [...r]) },
    metrics: { count: results.length, backtracks },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runCombinationSum(input = {}) {
  const rawCands = Array.isArray(input.candidates) ? input.candidates : [2, 3, 6, 7];
  const target = Number(input.target ?? 7);
  if (!Number.isInteger(target) || target < 0 || target > ADVANCED_LIMITS.MAX_DP_CAPACITY) {
    return { valid: false, error: `Target must be an integer in [0, ${ADVANCED_LIMITS.MAX_DP_CAPACITY}].`, frames: [], summary: null };
  }
  const cands = rawCands.map((c) => Number(c));
  if (cands.some((c) => !Number.isInteger(c) || c <= 0)) {
    return { valid: false, error: 'All candidates must be positive integers.', frames: [], summary: null };
  }
  const uniqueSorted = Array.from(new Set(cands)).sort((a, b) => a - b);

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.COMBINATION_SUM, 'backtracking');
  const current = [];
  const results = [];
  let backtracks = 0;
  let truncatedEnumeration = false;

  function dfs(startIdx, rem) {
    if (rem === 0) {
      results.push([...current]);
      fb.pushFrame({
        message: `Match found: [${current.join(' + ')}] = ${target}.`,
        codeLine: 3,
        snapshot: { kind: 'decision-list', items: uniqueSorted, current: [...current], remaining: rem, results: results.map((r) => [...r]) },
        metrics: { count: results.length, backtracks },
      });
      if (results.length >= ADVANCED_LIMITS.MAX_ENUM_RESULTS) truncatedEnumeration = true;
      return;
    }

    for (let i = startIdx; i < uniqueSorted.length; i++) {
      const val = uniqueSorted[i];
      if (val > rem) break;
      if (truncatedEnumeration) return;
      current.push(val);
      fb.pushFrame({
        message: `Try candidate ${val} (remaining = ${rem - val}).`,
        codeLine: 7,
        snapshot: { kind: 'decision-list', items: uniqueSorted, current: [...current], remaining: rem - val, results: results.map((r) => [...r]) },
        metrics: { count: results.length, backtracks },
      });
      dfs(i, rem - val);
      current.pop();
      backtracks++;
    }
  }

  dfs(0, target);
  const summary = {
    algorithm: AdvancedAlgorithmId.COMBINATION_SUM,
    candidates: uniqueSorted,
    target,
    combinations: results,
    count: results.length,
    truncatedEnumeration,
    backtracks,
  };

  fb.pushFrame({
    message: `Combination Sum complete: ${results.length} combination(s) for target ${target}.`,
    codeLine: 10,
    snapshot: { kind: 'decision-list', items: uniqueSorted, current: [], remaining: target, results: results.map((r) => [...r]) },
    metrics: { count: results.length, backtracks },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runWordSearch(input = {}) {
  const grid = input.grid;
  const word = String(input.word ?? '');
  if (!Array.isArray(grid) || grid.length === 0 || grid.length > ADVANCED_LIMITS.MAX_GRID_DIM ||
      !Array.isArray(grid[0]) || grid[0].length === 0 || grid[0].length > ADVANCED_LIMITS.MAX_GRID_DIM) {
    return { valid: false, error: `Word Search grid must be non-empty up to ${ADVANCED_LIMITS.MAX_GRID_DIM}x${ADVANCED_LIMITS.MAX_GRID_DIM}.`, frames: [], summary: null };
  }
  const rows = grid.length;
  const cols = grid[0].length;
  if (grid.some((r) => !Array.isArray(r) || r.length !== cols)) {
    return { valid: false, error: 'Grid must be rectangular.', frames: [], summary: null };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.WORD_SEARCH, 'backtracking');
  if (word.length === 0) {
    const summary = { algorithm: AdvancedAlgorithmId.WORD_SEARCH, word, found: true, path: [], backtracks: 0, invariantValid: true };
    fb.pushFrame({ message: 'Empty target word matches trivially.', codeLine: 1, snapshot: { kind: 'word-grid', grid, word, path: [] }, metrics: { backtracks: 0 }, summary });
    return { valid: true, error: null, frames: fb.getFrames(), summary };
  }

  const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
  const path = [];
  let backtracks = 0;
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  function dfs(r, c, idx) {
    if (r < 0 || r >= rows || c < 0 || c >= cols || vis[r][c] || grid[r][c] !== word[idx]) {
      return false;
    }
    vis[r][c] = true;
    path.push([r, c]);

    fb.pushFrame({
      message: `Matched '${word[idx]}' at (${r}, ${c}) [${idx + 1}/${word.length}].`,
      codeLine: 5,
      snapshot: { kind: 'word-grid', grid, word, path: path.map((p) => [...p]), active: [r, c], matchedLen: idx + 1 },
      metrics: { backtracks },
    });

    if (idx + 1 === word.length) return true;
    for (const [dr, dc] of dirs) {
      if (dfs(r + dr, c + dc, idx + 1)) return true;
    }
    path.pop();
    vis[r][c] = false;
    backtracks++;
    fb.pushFrame({
      message: `Backtrack from (${r}, ${c}).`,
      codeLine: 9,
      snapshot: { kind: 'word-grid', grid, word, path: path.map((p) => [...p]), active: [r, c], matchedLen: path.length },
      metrics: { backtracks },
    });
    return false;
  }

  let found = false;
  for (let r = 0; r < rows && !found; r++) {
    for (let c = 0; c < cols && !found; c++) {
      if (grid[r][c] === word[0] && dfs(r, c, 0)) found = true;
    }
  }

  const invariantValid = !found || validateWordSearchPath(grid, word, path);
  const summary = {
    algorithm: AdvancedAlgorithmId.WORD_SEARCH,
    word,
    found,
    path: found ? path.map((p) => [...p]) : [],
    backtracks,
    invariantValid,
  };

  fb.pushFrame({
    message: found ? `Found "${word}" in ${path.length} cells.` : `Word "${word}" not found in grid.`,
    codeLine: 11,
    snapshot: { kind: 'word-grid', grid, word, path: found ? path.map((p) => [...p]) : [], active: null },
    metrics: { backtracks },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}
