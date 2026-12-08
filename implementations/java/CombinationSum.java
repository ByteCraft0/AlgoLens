import java.util.*;

public class CombinationSum {
    private static void dfs(int[] cands, int start, int rem, List<Integer> cur, List<List<Integer>> out) {
        if (rem == 0) { out.add(new ArrayList<>(cur)); return; }
        for (int i = start; i < cands.length; i++) {
            if (i > start && cands[i] == cands[i - 1]) continue;
            if (cands[i] > rem) break;
            cur.add(cands[i]);
            dfs(cands, i, rem - cands[i], cur, out);
            cur.remove(cur.size() - 1);
        }
    }

    public static List<List<Integer>> solve(int[] candidates, int target) {
        int[] sorted = Arrays.copyOf(candidates, candidates.length);
        Arrays.sort(sorted);
        List<List<Integer>> out = new ArrayList<>();
        if (target >= 0) dfs(sorted, 0, target, new ArrayList<>(), out);
        return out;
    }
}
