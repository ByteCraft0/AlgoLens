package org.algolens.tests;

import java.util.Arrays;
import java.util.List;
import java.util.Random;
import java.util.function.Consumer;
import org.algolens.AlgoLens;
import org.algolens.contracts.AlgoLensException;
import org.algolens.contracts.MatrixCoord;
import org.algolens.contracts.PairResult;
import org.algolens.searching.SearchingAlgorithms;
import org.algolens.sorting.SortingAlgorithms;
import org.algolens.strings.StringAlgorithms;
import org.algolens.twopointers.TwoPointerAlgorithms;

/**
 * Standalone Java 17 test suite exercising all 59 public AlgoLens library APIs.
 */
public class AlgoLensLibraryTest {
    private static int cases = 0;

    private static void check(boolean cond, String msg) {
        cases++;
        if (!cond) {
            throw new AssertionError("Java library test failed: " + msg);
        }
    }

    private static void expectError(Runnable r, String msg) {
        boolean threw = false;
        try {
            r.run();
        } catch (AlgoLensException ex) {
            threw = true;
        }
        check(threw, msg);
    }

    private static void runSortSuite(String name, Consumer<int[]> fn, boolean boundedRange, boolean nonNeg) {
        int[][] inputs = {
            {},
            {42},
            {1, 2, 3, 4, 5, 6},
            {6, 5, 4, 3, 2, 1},
            {4, 2, 4, 1, 2, 4, 1},
            {9, 9, 9, 9, 9},
            nonNeg ? new int[]{170, 45, 75, 90, 802, 24, 2, 66} : new int[]{-20, 15, 0, -5, 12, -20}
        };
        for (int[] inp : inputs) {
            int[] a = Arrays.copyOf(inp, inp.length);
            int[] exp = Arrays.copyOf(inp, inp.length);
            Arrays.sort(exp);
            fn.accept(a);
            check(Arrays.equals(a, exp), name + " sort mismatch");
        }
        if (!boundedRange && !nonNeg) {
            int[] ext = {100000, -100000, 0, 500, -500};
            fn.accept(ext);
            check(Arrays.equals(ext, new int[]{-100000, -500, 0, 500, 100000}), name + " extrema");
        }
        expectError(() -> fn.accept(null), name + " null array");
    }

    @FunctionalInterface
    interface SearchFn {
        int search(int[] arr, int target);
    }

    private static void runExactSearchSuite(String name, SearchFn fn, boolean unsorted) {
        check(fn.search(new int[]{}, 5) == -1, name + " empty");
        check(fn.search(new int[]{42}, 42) == 0, name + " single hit");
        check(fn.search(new int[]{42}, 7) == -1, name + " single miss");
        int[] base = {-20, -5, 0, 9, 14, 21, 27, 34, 42, 81};
        int[] snap = Arrays.copyOf(base, base.length);
        check(fn.search(base, -20) == 0, name + " first");
        check(fn.search(base, 27) == 6, name + " mid");
        check(fn.search(base, 81) == 9, name + " last");
        check(fn.search(base, 35) == -1, name + " miss");
        check(Arrays.equals(base, snap), name + " non-mutating");
        int dup = fn.search(new int[]{7, 7, 7, 7, 7}, 7);
        check(dup >= 0 && dup < 5, name + " dup");
        if (unsorted) {
            int[] u = {42, 9, -20, 81, 0, 14, 27, -5, 34, 21};
            check(fn.search(u, 27) == 6, name + " unsorted");
        }
        expectError(() -> fn.search(null, 5), name + " null");
    }

    public static void main(String[] args) {
        check("5.0.0".equals(AlgoLens.VERSION), "version");
        check(AlgoLens.ALGORITHM_COUNT == 184, "algorithm count");

        // Sorting (25)
        runSortSuite("bubbleSort", SortingAlgorithms::bubbleSort, false, false);
        runSortSuite("selectionSort", SortingAlgorithms::selectionSort, false, false);
        runSortSuite("insertionSort", SortingAlgorithms::insertionSort, false, false);
        runSortSuite("mergeSort", SortingAlgorithms::mergeSort, false, false);
        runSortSuite("quickSortLomuto", SortingAlgorithms::quickSortLomuto, false, false);
        runSortSuite("quickSortHoare", SortingAlgorithms::quickSortHoare, false, false);
        runSortSuite("heapSort", SortingAlgorithms::heapSort, false, false);
        runSortSuite("shellSort", SortingAlgorithms::shellSort, false, false);
        runSortSuite("countingSort", SortingAlgorithms::countingSort, true, false);
        runSortSuite("radixSort", SortingAlgorithms::radixSort, false, true);
        runSortSuite("bucketSort", SortingAlgorithms::bucketSort, false, false);
        runSortSuite("cocktailShakerSort", SortingAlgorithms::cocktailShakerSort, false, false);
        runSortSuite("combSort", SortingAlgorithms::combSort, false, false);
        runSortSuite("gnomeSort", SortingAlgorithms::gnomeSort, false, false);
        runSortSuite("cycleSort", SortingAlgorithms::cycleSort, false, false);
        runSortSuite("pigeonholeSort", SortingAlgorithms::pigeonholeSort, true, false);
        runSortSuite("timSort", SortingAlgorithms::timSort, false, false);
        runSortSuite("introSort", SortingAlgorithms::introSort, false, false);
        runSortSuite("threeWayQuickSort", SortingAlgorithms::threeWayQuickSort, false, false);
        runSortSuite("randomizedQuickSort", SortingAlgorithms::randomizedQuickSort, false, false);
        runSortSuite("oddEvenSort", SortingAlgorithms::oddEvenSort, false, false);
        runSortSuite("pancakeSort", SortingAlgorithms::pancakeSort, false, false);
        runSortSuite("strandSort", SortingAlgorithms::strandSort, false, false);
        runSortSuite("treeSort", SortingAlgorithms::treeSort, false, false);

        int[] rq = {5, -1, 3, 5, 0};
        SortingAlgorithms.randomizedQuickSort(rq, new Random(123L));
        check(Arrays.equals(rq, new int[]{-1, 0, 3, 5, 5}), "randomizedQuickSort custom rng");

        int[] bit = {-12, 8, 0, -12, 19, -5, 3, 8};
        SortingAlgorithms.bitonicSort(bit);
        check(Arrays.equals(bit, new int[]{-12, -12, -5, 0, 3, 8, 8, 19}), "bitonicSort");
        SortingAlgorithms.bitonicSort(new int[]{});
        expectError(() -> SortingAlgorithms.bitonicSort(new int[]{3, 1, 2}), "bitonic non-pow2");
        expectError(() -> SortingAlgorithms.radixSort(new int[]{5, -1, 3}), "radix negative");
        expectError(() -> SortingAlgorithms.countingSort(new int[]{0, 50000}), "counting range");
        expectError(() -> SortingAlgorithms.pigeonholeSort(new int[]{0, 50000}), "pigeonhole range");
        expectError(() -> SortingAlgorithms.bucketSort(new int[]{3, 1, 2}, 0), "bucket <= 0");

        // Searching (20)
        runExactSearchSuite("linearSearch", SearchingAlgorithms::linearSearch, true);
        runExactSearchSuite("sentinelLinearSearch", SearchingAlgorithms::sentinelLinearSearch, true);
        runExactSearchSuite("binarySearchIterative", SearchingAlgorithms::binarySearchIterative, false);
        runExactSearchSuite("binarySearchRecursive", SearchingAlgorithms::binarySearchRecursive, false);
        runExactSearchSuite("jumpSearch", SearchingAlgorithms::jumpSearch, false);
        runExactSearchSuite("interpolationSearch", SearchingAlgorithms::interpolationSearch, false);
        runExactSearchSuite("exponentialSearch", SearchingAlgorithms::exponentialSearch, false);
        runExactSearchSuite("fibonacciSearch", SearchingAlgorithms::fibonacciSearch, false);
        runExactSearchSuite("ternarySearch", SearchingAlgorithms::ternarySearch, false);
        runExactSearchSuite("uniformBinarySearch", SearchingAlgorithms::uniformBinarySearch, false);
        runExactSearchSuite("metaBinarySearch", SearchingAlgorithms::metaBinarySearch, false);
        runExactSearchSuite("gallopingSearch", SearchingAlgorithms::gallopingSearch, false);
        runExactSearchSuite("blockSearch", SearchingAlgorithms::blockSearch, false);

        expectError(() -> SearchingAlgorithms.jumpSearch(new int[]{1, 2}, 1, -1), "jump blockSize < 0");
        expectError(() -> SearchingAlgorithms.blockSearch(new int[]{1, 2}, 1, -1), "block blockSize < 0");

        int[] bnd = {2, 5, 5, 5, 8, 12, 12, 18, 25};
        check(SearchingAlgorithms.firstOccurrenceSearch(bnd, 5) == 1, "firstOccurrence");
        check(SearchingAlgorithms.lastOccurrenceSearch(bnd, 5) == 3, "lastOccurrence");
        check(SearchingAlgorithms.lowerBound(bnd, 5) == 1, "lowerBound");
        check(SearchingAlgorithms.lowerBound(bnd, 99) == 9, "lowerBound tail");
        check(SearchingAlgorithms.upperBound(bnd, 5) == 4, "upperBound");
        check(SearchingAlgorithms.upperBound(bnd, 99) == 9, "upperBound tail");

        int[] rot = {34, 42, 56, 68, 81, 3, 9, 14, 21, 27};
        check(SearchingAlgorithms.rotatedArraySearch(rot, 14) == 7, "rotated");
        int[] ns = {10, 3, 40, 20, 50, 80, 70};
        check(SearchingAlgorithms.nearlySortedArraySearch(ns, 40) == 2, "nearlySorted");

        int[][] mat = {{10,20,30,40},{15,25,35,45},{27,29,37,48},{32,33,39,50}};
        MatrixCoord mc = SearchingAlgorithms.sortedMatrixSearchCoord(mat, 29);
        check(mc.isFound() && mc.getRow() == 2 && mc.getCol() == 1, "matrix coord hit");
        check(!SearchingAlgorithms.sortedMatrixSearchCoord(mat, 26).isFound(), "matrix coord miss");
        expectError(() -> SearchingAlgorithms.sortedMatrixSearch(new int[][]{{1, 2}, {3}}, 2), "ragged matrix");

        // Two Pointers (14)
        PairResult pr = TwoPointerAlgorithms.pairWithTargetSumResult(new int[]{-4, -1, 2, 5, 7, 11, 15}, 10L);
        check(pr.isFound() && pr.getLeft() == 1 && pr.getRight() == 5, "pairWithTargetSum");
        check(TwoPointerAlgorithms.containerWithMostWater(new int[]{1000000000, 1, 1, 1000000000}) == 3000000000L, "container overflow");
        expectError(() -> TwoPointerAlgorithms.containerWithMostWater(new int[]{1, -2, 3}), "container neg");
        check(TwoPointerAlgorithms.trappingRainWater(new int[]{0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}) == 6L, "rainWater");
        expectError(() -> TwoPointerAlgorithms.trappingRainWater(new int[]{3, -1, 3}), "rainWater neg");

        int[] rev = {10, 20, 30, 40};
        TwoPointerAlgorithms.reverseArray(rev);
        check(Arrays.equals(rev, new int[]{40, 30, 20, 10}), "reverseArray");
        check(Arrays.equals(TwoPointerAlgorithms.sortedSquares(new int[]{-10000000, 10000000}), new long[]{100000000000000L, 100000000000000L}), "sortedSquares");

        int[] dups = {1, 1, 2, 2, 2, 5};
        check(TwoPointerAlgorithms.removeDuplicatesSortedArray(dups) == 3 && dups[2] == 5, "removeDuplicates");
        int[] rem = {3, 2, 2, 3, 4};
        check(TwoPointerAlgorithms.removeElement(rem, 3) == 3 && rem[2] == 4, "removeElement");
        int[] mz = {0, 1, 0, 3, 12};
        TwoPointerAlgorithms.moveZeroes(mz);
        check(Arrays.equals(mz, new int[]{1, 3, 12, 0, 0}), "moveZeroes");
        check(Arrays.equals(TwoPointerAlgorithms.mergeTwoSortedArrays(new int[]{1, 4, 7}, new int[]{2, 4, 8}), new int[]{1, 2, 4, 4, 7, 8}), "mergeArrays");
        check(Arrays.equals(TwoPointerAlgorithms.intersectionSortedArrays(new int[]{1, 2, 2, 4, 6}, new int[]{2, 2, 3, 4, 8}), new int[]{2, 2, 4}), "intersection");

        List<int[]> ts = TwoPointerAlgorithms.threeSum(new int[]{-1, 0, 1, 2, -1, -4}, 0L);
        check(ts.size() == 2, "threeSum");
        List<int[]> fs = TwoPointerAlgorithms.fourSum(new int[]{1, 0, -1, 0, -2, 2}, 0L);
        check(fs.size() == 3, "fourSum");

        int[] dnf = {2, 0, 2, 1, 1, 0};
        TwoPointerAlgorithms.dutchNationalFlag(dnf);
        check(Arrays.equals(dnf, new int[]{0, 0, 1, 1, 2, 2}), "dutchNationalFlag");
        expectError(() -> TwoPointerAlgorithms.dutchNationalFlag(new int[]{0, 3, 1}), "dnf invalid");

        int[] part = {9, 3, 7, 1, 8, 2, 5, 4};
        int b = TwoPointerAlgorithms.partitionArray(part, 5);
        check(b == 4, "partitionArray");

        check(StringAlgorithms.knuthMorrisPratt("aaaaa", "aaa").equals(List.of(0, 1, 2)), "kmp");
        check("bab".equals(StringAlgorithms.manachersAlgorithm("babad").substring()), "manacher");
        check("fl".equals(StringAlgorithms.longestCommonPrefix(new String[]{"flower", "flow", "flight"})), "lcp");
        check(StringAlgorithms.stringRotation("waterbottle", "erbottlewat"), "rotation");
        check(StringAlgorithms.stringPeriodicity("ababab").repetitions() == 3, "periodicity");
        check(StringAlgorithms.runLengthEncoding("aa11").size() == 2, "rle");
        check(StringAlgorithms.stringAnagramChecking("listen", "silent"), "anagram");
        check(StringAlgorithms.isomorphicStrings("paper", "title"), "isomorphic");

        System.out.println("JAVA_LIBRARY_TESTS_PASS algorithms=74+15 cases=" + cases);
    }
}
