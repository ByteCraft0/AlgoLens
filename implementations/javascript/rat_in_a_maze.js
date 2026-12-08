export function ratInAMaze(maze) {
  if (!maze.length || !maze[0].length) return [];
  const rows = maze.length, cols = maze[0].length;
  const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
  const path = [];
  function dfs(r, c) {
    if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r][c] !== 1 || vis[r][c]) return false;
    vis[r][c] = true;
    path.push([r, c]);
    if (r === rows - 1 && c === cols - 1) return true;
    for (const [dr, dc] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      if (dfs(r + dr, c + dc)) return true;
    }
    path.pop();
    vis[r][c] = false;
    return false;
  }
  return dfs(0, 0) ? path : [];
}
