export function wordSearch(grid, word) {
  if (!word) return true;
  if (!grid.length || !grid[0].length) return false;
  const rows = grid.length, cols = grid[0].length;
  const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
  function dfs(r, c, idx) {
    if (idx === word.length) return true;
    if (r < 0 || r >= rows || c < 0 || c >= cols || vis[r][c] || grid[r][c] !== word[idx]) return false;
    vis[r][c] = true;
    const ok = dfs(r + 1, c, idx + 1) || dfs(r - 1, c, idx + 1) || dfs(r, c + 1, idx + 1) || dfs(r, c - 1, idx + 1);
    vis[r][c] = false;
    return ok;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === word[0] && dfs(r, c, 0)) return true;
    }
  }
  return false;
}
