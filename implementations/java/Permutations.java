import java.util.*;

public class Permutations {
    private static void dfs(int[] sorted, boolean[] used, List<Integer> cur, List<List<Integer>> out) {
        if (cur.size() == sorted.length) { out.add(new ArrayList<>(cur)); return; }
        for (int i = 0; i < sorted.length; i++) {
            if (used[i] || (i > 0 && sorted[i] == sorted[i - 1] && !used[i - 1])) continue;
            used[i] = true;
            cur.add(sorted[i]);
            dfs(sorted, used, cur, out);
            cur.remove(cur.size() - 1);
            used[i] = false;
        }
    }

    public static List<List<Integer>> uniquePermutations(int[] items) {
        int[] sorted = Arrays.copyOf(items, items.length);
        Arrays.sort(sorted);
        List<List<Integer>> out = new ArrayList<>();
        dfs(sorted, new boolean[sorted.length], new ArrayList<>(), out);
        return out;
    }
}
