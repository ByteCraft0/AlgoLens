#include <string>
#include <vector>

static bool wsDfs(const std::vector<std::string>& grid, int r, int c, const std::string& word,
                  std::size_t idx, std::vector<std::vector<bool>>& vis) {
    if (idx == word.size()) return true;
    int rows = static_cast<int>(grid.size()), cols = static_cast<int>(grid[0].size());
    if (r < 0 || r >= rows || c < 0 || c >= cols || vis[r][c] || grid[r][c] != word[idx]) return false;
    vis[r][c] = true;
    bool ok = wsDfs(grid, r + 1, c, word, idx + 1, vis) || wsDfs(grid, r - 1, c, word, idx + 1, vis) ||
              wsDfs(grid, r, c + 1, word, idx + 1, vis) || wsDfs(grid, r, c - 1, word, idx + 1, vis);
    vis[r][c] = false;
    return ok;
}

bool wordSearch(const std::vector<std::string>& grid, const std::string& word) {
    if (word.empty()) return true;
    if (grid.empty() || grid[0].empty()) return false;
    std::vector<std::vector<bool>> vis(grid.size(), std::vector<bool>(grid[0].size(), false));
    for (int r = 0; r < static_cast<int>(grid.size()); ++r) {
        for (int c = 0; c < static_cast<int>(grid[0].size()); ++c) {
            if (grid[r][c] == word[0] && wsDfs(grid, r, c, word, 0, vis)) return true;
        }
    }
    return false;
}
