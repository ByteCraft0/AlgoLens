import java.util.*;

public class RatInAMaze {
    private static boolean dfs(int[][] maze, int r, int c, boolean[][] vis, List<int[]> path) {
        int rows = maze.length, cols = maze[0].length;
        if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r][c] != 1 || vis[r][c]) return false;
        vis[r][c] = true;
        path.add(new int[]{r, c});
        if (r == rows - 1 && c == cols - 1) return true;
        if (dfs(maze, r + 1, c, vis, path) || dfs(maze, r, c + 1, vis, path) ||
            dfs(maze, r - 1, c, vis, path) || dfs(maze, r, c - 1, vis, path)) return true;
        path.remove(path.size() - 1);
        vis[r][c] = false;
        return false;
    }

    public static List<int[]> solve(int[][] maze) {
        List<int[]> path = new ArrayList<>();
        if (maze.length == 0 || maze[0].length == 0) return path;
        boolean[][] vis = new boolean[maze.length][maze[0].length];
        if (!dfs(maze, 0, 0, vis, path)) path.clear();
        return path;
    }
}
