public class WordSearch {
    private static boolean dfs(char[][] grid, int r, int c, String word, int idx, boolean[][] vis) {
        if (idx == word.length()) return true;
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length || vis[r][c] || grid[r][c] != word.charAt(idx)) return false;
        vis[r][c] = true;
        boolean ok = dfs(grid, r + 1, c, word, idx + 1, vis) || dfs(grid, r - 1, c, word, idx + 1, vis) ||
                     dfs(grid, r, c + 1, word, idx + 1, vis) || dfs(grid, r, c - 1, word, idx + 1, vis);
        vis[r][c] = false;
        return ok;
    }

    public static boolean exists(char[][] grid, String word) {
        if (word.isEmpty()) return true;
        if (grid.length == 0 || grid[0].length == 0) return false;
        boolean[][] vis = new boolean[grid.length][grid[0].length];
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == word.charAt(0) && dfs(grid, r, c, word, 0, vis)) return true;
            }
        }
        return false;
    }
}
