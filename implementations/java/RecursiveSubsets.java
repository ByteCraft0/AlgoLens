import java.util.*;

public class RecursiveSubsets {
    private static void dfs(int[] arr, int idx, List<Integer> cur, List<List<Integer>> out) {
        if (idx == arr.length) { out.add(new ArrayList<>(cur)); return; }
        cur.add(arr[idx]);
        dfs(arr, idx + 1, cur, out);
        cur.remove(cur.size() - 1);
        dfs(arr, idx + 1, cur, out);
    }

    public static List<List<Integer>> subsets(int[] arr) {
        List<List<Integer>> out = new ArrayList<>();
        dfs(arr, 0, new ArrayList<>(), out);
        return out;
    }
}
