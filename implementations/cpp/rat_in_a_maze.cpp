#include <utility>
#include <vector>

static bool mazeDfs(const std::vector<std::vector<int>>& maze, int r, int c,
                    std::vector<std::vector<bool>>& vis, std::vector<std::pair<int, int>>& path) {
    int rows = static_cast<int>(maze.size());
    int cols = static_cast<int>(maze[0].size());
    if (r < 0 || r >= rows || c < 0 || c >= cols || maze[r][c] != 1 || vis[r][c]) return false;
    vis[r][c] = true;
    path.push_back({r, c});
    if (r == rows - 1 && c == cols - 1) return true;
    if (mazeDfs(maze, r + 1, c, vis, path) || mazeDfs(maze, r, c + 1, vis, path) ||
        mazeDfs(maze, r - 1, c, vis, path) || mazeDfs(maze, r, c - 1, vis, path)) return true;
    path.pop_back();
    vis[r][c] = false;
    return false;
}

std::vector<std::pair<int, int>> ratInAMaze(const std::vector<std::vector<int>>& maze) {
    std::vector<std::pair<int, int>> path;
    if (maze.empty() || maze[0].empty()) return path;
    std::vector<std::vector<bool>> vis(maze.size(), std::vector<bool>(maze[0].size(), false));
    if (!mazeDfs(maze, 0, 0, vis, path)) path.clear();
    return path;
}
