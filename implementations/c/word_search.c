#include <stdlib.h>
#include <string.h>

static int ws_dfs(const char *grid, int rows, int cols, int r, int c, const char *word, int idx, int *vis) {
    if (word[idx] == '\0') return 1;
    if (r < 0 || r >= rows || c < 0 || c >= cols || vis[r * cols + c]) return 0;
    if (grid[r * cols + c] != word[idx]) return 0;
    if (word[idx + 1] == '\0') return 1;
    vis[r * cols + c] = 1;
    int found = ws_dfs(grid, rows, cols, r + 1, c, word, idx + 1, vis) ||
                ws_dfs(grid, rows, cols, r - 1, c, word, idx + 1, vis) ||
                ws_dfs(grid, rows, cols, r, c + 1, word, idx + 1, vis) ||
                ws_dfs(grid, rows, cols, r, c - 1, word, idx + 1, vis);
    vis[r * cols + c] = 0;
    return found;
}

int word_search(const char *grid, int rows, int cols, const char *word) {
    if (!word) return 0;
    if (word[0] == '\0') return 1;
    if (!grid || rows <= 0 || cols <= 0) return 0;
    int *vis = (int *)calloc((size_t)(rows * cols), sizeof(int));
    if (!vis) return 0;
    int found = 0;
    for (int r = 0; r < rows && !found; ++r) {
        for (int c = 0; c < cols && !found; ++c) {
            if (grid[r * cols + c] == word[0] && ws_dfs(grid, rows, cols, r, c, word, 0, vis)) {
                found = 1;
            }
        }
    }
    free(vis);
    return found;
}
