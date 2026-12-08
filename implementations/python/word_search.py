def word_search(grid, word):
    if not word:
        return True
    if not grid or not grid[0]:
        return False
    rows, cols = len(grid), len(grid[0])
    vis = [[False] * cols for _ in range(rows)]

    def dfs(r, c, idx):
        if idx == len(word):
            return True
        if r < 0 or r >= rows or c < 0 or c >= cols or vis[r][c] or grid[r][c] != word[idx]:
            return False
        vis[r][c] = True
        found = any(dfs(r + dr, c + dc, idx + 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        vis[r][c] = False
        return found

    return any(grid[r][c] == word[0] and dfs(r, c, 0) for r in range(rows) for c in range(cols))
