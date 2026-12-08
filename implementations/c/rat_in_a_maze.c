#include <stdlib.h>

static int maze_dfs(const int *maze, int rows, int cols, int r, int c, int *vis, int *path_len) {
    if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r * cols + c] != 1 || vis[r * cols + c]) return 0;
    vis[r * cols + c] = 1;
    (*path_len)++;
    if (r == rows - 1 && c == cols - 1) return 1;
    if (maze_dfs(maze, rows, cols, r + 1, c, vis, path_len) ||
        maze_dfs(maze, rows, cols, r, c + 1, vis, path_len) ||
        maze_dfs(maze, rows, cols, r - 1, c, vis, path_len) ||
        maze_dfs(maze, rows, cols, r, c - 1, vis, path_len)) {
        return 1;
    }
    (*path_len)--;
    vis[r * cols + c] = 0;
    return 0;
}

int rat_in_a_maze(const int *maze, int rows, int cols, int *out_path_len) {
    if (!maze || rows <= 0 || cols <= 0) return 0;
    int *vis = (int *)calloc((size_t)(rows * cols), sizeof(int));
    if (!vis) return 0;
    int len = 0;
    int ok = maze_dfs(maze, rows, cols, 0, 0, vis, &len);
    if (out_path_len) *out_path_len = ok ? len : 0;
    free(vis);
    return ok;
}
