import java.util.*;

public class NQueens {
    private static boolean safe(int[] queens, int row, int col) {
        for (int r = 0; r < row; r++) {
            if (queens[r] == col || Math.abs(row - r) == Math.abs(col - queens[r])) return false;
        }
        return true;
    }

    private static void dfs(int n, int row, int[] queens, List<int[]> sols) {
        if (row == n) { sols.add(Arrays.copyOf(queens, n)); return; }
        for (int col = 0; col < n; col++) {
            if (safe(queens, row, col)) { queens[row] = col; dfs(n, row + 1, queens, sols); queens[row] = -1; }
        }
    }

    public static List<int[]> solve(int n) {
        List<int[]> sols = new ArrayList<>();
        if (n < 1) return sols;
        int[] queens = new int[n];
        Arrays.fill(queens, -1);
        dfs(n, 0, queens, sols);
        return sols;
    }
}
