export function solveNQueens(n) {
  if (!Number.isInteger(n) || n < 1) return [];
  const queens = Array(n).fill(-1);
  const solutions = [];
  const safe = (row, col) => {
    for (let r = 0; r < row; r++) {
      if (queens[r] === col || Math.abs(row - r) === Math.abs(col - queens[r])) return false;
    }
    return true;
  };
  function dfs(row) {
    if (row === n) { solutions.push([...queens]); return; }
    for (let col = 0; col < n; col++) {
      if (safe(row, col)) { queens[row] = col; dfs(row + 1); queens[row] = -1; }
    }
  }
  dfs(0);
  return solutions;
}
