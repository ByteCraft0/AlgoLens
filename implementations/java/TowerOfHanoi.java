import java.util.*;

public class TowerOfHanoi {
    private static void solve(int n, char from, char to, char aux, List<String> moves) {
        if (n == 0) return;
        solve(n - 1, from, aux, to, moves);
        moves.add(from + "->" + to);
        solve(n - 1, aux, to, from, moves);
    }

    public static List<String> solveHanoi(int disks) {
        List<String> moves = new ArrayList<>();
        if (disks < 1) throw new IllegalArgumentException("disks must be >= 1");
        solve(disks, 'A', 'C', 'B', moves);
        return moves;
    }
}
