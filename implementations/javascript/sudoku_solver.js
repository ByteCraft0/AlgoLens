export function solveSudoku(board) {
  const valid = (r, c, v) => {
    for (let i = 0; i < 9; i++) {
      if (board[r][i] === v || board[i][c] === v) return false;
      if (board[3 * Math.floor(r / 3) + Math.floor(i / 3)][3 * Math.floor(c / 3) + (i % 3)] === v) return false;
    }
    return true;
  };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (!Number.isInteger(v) || v < 0 || v > 9) return false;
      if (v !== 0) {
        board[r][c] = 0;
        if (!valid(r, c, v)) { board[r][c] = v; return false; }
        board[r][c] = v;
      }
    }
  }
  function dfs() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;
        for (let v = 1; v <= 9; v++) {
          if (valid(r, c, v)) {
            board[r][c] = v;
            if (dfs()) return true;
            board[r][c] = 0;
          }
        }
        return false;
      }
    }
    return true;
  }
  return dfs();
}
