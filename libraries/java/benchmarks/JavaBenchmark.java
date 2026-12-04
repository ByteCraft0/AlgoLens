package org.algolens.benchmarks;

import java.util.Arrays;
import java.util.Locale;
import java.util.function.Consumer;
import org.algolens.AlgoLens;
import org.algolens.searching.SearchingAlgorithms;
import org.algolens.sorting.SortingAlgorithms;
import org.algolens.twopointers.TwoPointerAlgorithms;

/**
 * Reproducible Java 17 benchmark runner emitting machine-readable JSON in microseconds.
 */
public class JavaBenchmark {
    private static int[] makeDistribution(int n, String dist) {
        int[] out = new int[n];
        long rng = 42L;
        if ("sorted".equals(dist)) {
            for (int i = 0; i < n; i++) out[i] = i;
        } else if ("reverse".equals(dist)) {
            for (int i = 0; i < n; i++) out[i] = n - i;
        } else if ("duplicates".equals(dist)) {
            for (int i = 0; i < n; i++) {
                rng = (rng * 1664525L + 1013904223L) & 0xFFFFFFFFL;
                out[i] = (int) (rng % 16L);
            }
        } else {
            for (int i = 0; i < n; i++) {
                rng = (rng * 1664525L + 1013904223L) & 0xFFFFFFFFL;
                out[i] = (int) (rng % 10000L);
            }
        }
        return out;
    }

    private static void emit(String id, String cat, String dist, int n, double[] samples, boolean first) {
        Arrays.sort(samples);
        if (!first) System.out.println(",");
        System.out.printf(
            Locale.ROOT,
            "    {\"id\":\"%s\",\"category\":\"%s\",\"distribution\":\"%s\",\"n\":%d,\"warmup\":2,\"reps\":%d,\"min_us\":%.3f,\"median_us\":%.3f,\"max_us\":%.3f}",
            id, cat, dist, n, samples.length, samples[0], samples[samples.length / 2], samples[samples.length - 1]
        );
    }

    public static void main(String[] args) {
        String[] sortIds = {
            "bubble-sort", "insertion-sort", "merge-sort", "quick-sort-lomuto", "heap-sort", "tim-sort", "counting-sort"
        };
        @SuppressWarnings("unchecked")
        Consumer<int[]>[] sortFns = new Consumer[]{
            (Consumer<int[]>) SortingAlgorithms::bubbleSort,
            (Consumer<int[]>) SortingAlgorithms::insertionSort,
            (Consumer<int[]>) SortingAlgorithms::mergeSort,
            (Consumer<int[]>) SortingAlgorithms::quickSortLomuto,
            (Consumer<int[]>) SortingAlgorithms::heapSort,
            (Consumer<int[]>) SortingAlgorithms::timSort,
            (Consumer<int[]>) SortingAlgorithms::countingSort
        };
        String[] dists = {"random", "sorted", "reverse", "duplicates"};
        int[] sortSizes = {64, 256, 512};
        int warmup = 2;
        int reps = 7;
        boolean first = true;

        System.out.println("{\n  \"language\": \"java17\",\n  \"version\": \"" + AlgoLens.VERSION + "\",\n  \"units\": \"us\",\n  \"seed\": 42,\n  \"results\": [");

        for (int s = 0; s < sortIds.length; s++) {
            for (String dist : dists) {
                for (int n : sortSizes) {
                    int[] base = makeDistribution(n, dist);
                    double[] samples = new double[reps];
                    for (int w = 0; w < warmup; w++) sortFns[s].accept(Arrays.copyOf(base, base.length));
                    for (int r = 0; r < reps; r++) {
                        int[] work = Arrays.copyOf(base, base.length);
                        long t0 = System.nanoTime();
                        sortFns[s].accept(work);
                        long t1 = System.nanoTime();
                        samples[r] = (t1 - t0) / 1000.0;
                    }
                    emit(sortIds[s], "sorting", dist, n, samples, first);
                    first = false;
                }
            }
        }

        for (int n : new int[]{1024, 8192}) {
            int[] arr = makeDistribution(n, "sorted");
            int target = arr[(n * 3) / 4];
            double[] samples = new double[reps];
            for (int w = 0; w < warmup; w++) SearchingAlgorithms.linearSearch(arr, target);
            for (int r = 0; r < reps; r++) {
                long t0 = System.nanoTime();
                SearchingAlgorithms.linearSearch(arr, target);
                long t1 = System.nanoTime();
                samples[r] = (t1 - t0) / 1000.0;
            }
            emit("linear-search", "searching", "sorted", n, samples, first);

            for (int w = 0; w < warmup; w++) SearchingAlgorithms.binarySearchIterative(arr, target);
            for (int r = 0; r < reps; r++) {
                long t0 = System.nanoTime();
                SearchingAlgorithms.binarySearchIterative(arr, target);
                long t1 = System.nanoTime();
                samples[r] = (t1 - t0) / 1000.0;
            }
            emit("binary-search-iterative", "searching", "sorted", n, samples, false);

            for (int w = 0; w < warmup; w++) SearchingAlgorithms.lowerBound(arr, target);
            for (int r = 0; r < reps; r++) {
                long t0 = System.nanoTime();
                SearchingAlgorithms.lowerBound(arr, target);
                long t1 = System.nanoTime();
                samples[r] = (t1 - t0) / 1000.0;
            }
            emit("lower-bound", "searching", "sorted", n, samples, false);
        }

        int[] tpArr = makeDistribution(1024, "random");
        double[] samples = new double[reps];
        for (int w = 0; w < warmup; w++) TwoPointerAlgorithms.containerWithMostWater(tpArr);
        for (int r = 0; r < reps; r++) {
            long t0 = System.nanoTime();
            TwoPointerAlgorithms.containerWithMostWater(tpArr);
            long t1 = System.nanoTime();
            samples[r] = (t1 - t0) / 1000.0;
        }
        emit("container-with-most-water", "two-pointers", "random", 1024, samples, false);

        for (int w = 0; w < warmup; w++) TwoPointerAlgorithms.trappingRainWater(tpArr);
        for (int r = 0; r < reps; r++) {
            long t0 = System.nanoTime();
            TwoPointerAlgorithms.trappingRainWater(tpArr);
            long t1 = System.nanoTime();
            samples[r] = (t1 - t0) / 1000.0;
        }
        emit("trapping-rain-water", "two-pointers", "random", 1024, samples, false);

        int[] tsArr = makeDistribution(128, "random");
        for (int w = 0; w < warmup; w++) TwoPointerAlgorithms.threeSum(tsArr, 1500L);
        for (int r = 0; r < reps; r++) {
            long t0 = System.nanoTime();
            TwoPointerAlgorithms.threeSum(tsArr, 1500L);
            long t1 = System.nanoTime();
            samples[r] = (t1 - t0) / 1000.0;
        }
        emit("three-sum", "two-pointers", "random", 128, samples, false);

        System.out.println("\n  ]\n}");
    }
}
