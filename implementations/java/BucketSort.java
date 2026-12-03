import java.util.ArrayList;
import java.util.List;

public class BucketSort {
    public static void bucketSort(int[] arr, int bucketCount) {
        if (arr.length <= 1) return;
        int minVal = arr[0], maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        if (minVal == maxVal) return;

        List<List<Integer>> buckets = new ArrayList<>();
        for (int b = 0; b < bucketCount; b++) buckets.add(new ArrayList<>());
        long span = (long) maxVal - minVal;
        for (int v : arr) {
            int b = (int) (((long) (v - minVal) * (bucketCount - 1)) / span);
            buckets.get(b).add(v);
        }

        int k = 0;
        for (List<Integer> bucket : buckets) {
            for (int i = 1; i < bucket.size(); i++) {
                int key = bucket.get(i), j = i - 1;
                while (j >= 0 && bucket.get(j) > key) {
                    bucket.set(j + 1, bucket.get(j));
                    j--;
                }
                bucket.set(j + 1, key);
            }
            for (int v : bucket) arr[k++] = v;
        }
    }
}
