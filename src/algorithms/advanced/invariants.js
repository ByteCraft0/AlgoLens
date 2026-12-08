/**
 * @file invariants.js
 * Independent Invariant Validators for Recursion, Backtracking, Greedy, and DP Algorithms.
 */

export function validateHanoiMoves(disks, moves) {
  const expected = (1 << disks) - 1;
  if (!Array.isArray(moves) || moves.length !== expected) {
    return { valid: false, reason: `Expected ${expected} moves, got ${moves?.length}` };
  }
  const rods = {
    A: Array.from({ length: disks }, (_, i) => disks - i),
    B: [],
    C: [],
  };
  for (const m of moves) {
    const src = rods[m.from];
    const dst = rods[m.to];
    if (!src || !dst || src.length === 0) {
      return { valid: false, reason: `Illegal move from empty rod ${m.from}` };
    }
    const disk = src.pop();
    if (dst.length > 0 && dst[dst.length - 1] < disk) {
      return { valid: false, reason: `Larger disk ${disk} placed on smaller disk ${dst[dst.length - 1]}` };
    }
    dst.push(disk);
  }
  if (rods.C.length !== disks) {
    return { valid: false, reason: 'Not all disks reached target rod C' };
  }
  return { valid: true, reason: null };
}

export function validateNQueensBoard(n, queens) {
  if (!Array.isArray(queens) || queens.length !== n) return false;
  for (let r = 0; r < n; r++) {
    const c = queens[r];
    if (!Number.isInteger(c) || c < 0 || c >= n) return false;
    for (let r2 = r + 1; r2 < n; r2++) {
      const c2 = queens[r2];
      if (c === c2 || Math.abs(r - r2) === Math.abs(c - c2)) return false;
    }
  }
  return true;
}

export function validateSudokuBoard(board, original = null) {
  if (!Array.isArray(board) || board.length !== 9) return false;
  for (let r = 0; r < 9; r++) {
    const rowSet = new Set();
    const colSet = new Set();
    for (let c = 0; c < 9; c++) {
      const rv = board[r][c];
      const cv = board[c][r];
      if (rv < 1 || rv > 9 || rowSet.has(rv)) return false;
      if (cv < 1 || cv > 9 || colSet.has(cv)) return false;
      rowSet.add(rv);
      colSet.add(cv);
      if (original && original[r][c] !== 0 && original[r][c] !== rv) return false;
    }
  }
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const box = new Set();
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          box.add(board[br + dr][bc + dc]);
        }
      }
      if (box.size !== 9) return false;
    }
  }
  return true;
}

export function validateMazePath(maze, path) {
  if (!Array.isArray(path) || path.length === 0) return false;
  const rows = maze.length;
  const cols = maze[0].length;
  const seen = new Set();
  const [sr, sc] = path[0];
  if (sr !== 0 || sc !== 0 || maze[0][0] !== 1) return false;
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r][c] !== 1) return false;
    const key = `${r},${c}`;
    if (seen.has(key)) return false;
    seen.add(key);
    if (i > 0) {
      const [pr, pc] = path[i - 1];
      if (Math.abs(r - pr) + Math.abs(c - pc) !== 1) return false;
    }
  }
  const [er, ec] = path[path.length - 1];
  return er === rows - 1 && ec === cols - 1;
}

export function validateWordSearchPath(grid, word, path) {
  if (!word) return Array.isArray(path) && path.length === 0;
  if (!Array.isArray(path) || path.length !== word.length) return false;
  const seen = new Set();
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return false;
    if (grid[r][c] !== word[i]) return false;
    const key = `${r},${c}`;
    if (seen.has(key)) return false;
    seen.add(key);
    if (i > 0) {
      const [pr, pc] = path[i - 1];
      if (Math.abs(r - pr) + Math.abs(c - pc) !== 1) return false;
    }
  }
  return true;
}

export function isSubsequence(sub, full) {
  let j = 0;
  for (let i = 0; i < full.length && j < sub.length; i++) {
    if (full[i] === sub[j]) j++;
  }
  return j === sub.length;
}
