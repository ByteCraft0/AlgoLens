import java.util.ArrayList;
import java.util.List;

public class StrandSort {
    public static void strandSort(int[] arr) {
        List<Integer> remaining = new ArrayList<>();
        for (int v : arr) remaining.add(v);
        List<Integer> result = new ArrayList<>();
        while (!remaining.isEmpty()) {
            List<Integer> strand = new ArrayList<>();
            List<Integer> nextRem = new ArrayList<>();
            strand.add(remaining.get(0));
            for (int i = 1; i < remaining.size(); i++) {
                int v = remaining.get(i);
                if (v >= strand.get(strand.size() - 1)) strand.add(v);
                else nextRem.add(v);
            }
            remaining = nextRem;
            List<Integer> merged = new ArrayList<>();
            int i = 0, j = 0;
            while (i < result.size() && j < strand.size()) {
                merged.add(result.get(i) <= strand.get(j) ? result.get(i++) : strand.get(j++));
            }
            while (i < result.size()) merged.add(result.get(i++));
            while (j < strand.size()) merged.add(strand.get(j++));
            result = merged;
        }
        for (int k = 0; k < arr.length; k++) arr[k] = result.get(k);
    }
}
