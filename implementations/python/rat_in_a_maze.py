def rat_in_a_maze(maze):
    if not maze or not maze[0]:
        return []
    rows, cols = len(maze), len(maze[0])
    vis = [[False] * cols for _ in range(rows)]
    path = []

    def dfs(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols or maze[r][c] != 1 or vis[r][c]:
            return False
        vis[r][c] = True
        path.append((r, c))
        if r == rows - 1 and c == cols - 1:
            return True
        for dr, dc in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            if dfs(r + dr, c + dc):
                return True
        path.pop()
        vis[r][c] = False
        return False

    return path if dfs(0, 0) else []
