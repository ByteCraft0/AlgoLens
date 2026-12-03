import java.util.ArrayList;
import java.util.List;

public class PigeonholeSort {
    public static void pigeonholeSort(int[] arr) {
        if (arr.length <= 1) return;
        int minVal = arr[0], maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        int range = maxVal - minVal + 1;
        List<List<Integer>> holes = new ArrayList<>();
        for (int i = 0; i < range; i++) holes.add(new ArrayList<>());
        for (int v : arr) holes.get(v - minVal).add(v);
        int idx = 0;
        for (List<Integer> hole : holes) {
            for (int v : hole) arr[idx++] = v;
        }
    }
}
