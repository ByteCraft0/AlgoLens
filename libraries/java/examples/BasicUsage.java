package org.algolens.examples;

import java.util.Arrays;
import java.util.List;
import org.algolens.contracts.AlgoLensException;
import org.algolens.searching.SearchingAlgorithms;
import org.algolens.sorting.SortingAlgorithms;
import org.algolens.twopointers.TwoPointerAlgorithms;

public class BasicUsage {
    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        SortingAlgorithms.mergeSort(arr);
        System.out.println("Sorted: " + Arrays.toString(arr));

        int idx = SearchingAlgorithms.binarySearchIterative(arr, 27);
        int lb = SearchingAlgorithms.lowerBound(arr, 28);
        System.out.println("binarySearch(27)=" + idx + ", lowerBound(28)=" + lb);

        int[] comp = {1, 1, 2, 2, 5, 5, 9};
        int k = TwoPointerAlgorithms.removeDuplicatesSortedArray(comp);
        List<int[]> triplets = TwoPointerAlgorithms.threeSum(new int[]{-1, 0, 1, 2, -1, -4}, 0L);
        System.out.println("compactedLen=" + k + ", threeSumCount=" + triplets.size());

        try {
            SortingAlgorithms.bitonicSort(new int[]{3, 1, 2});
        } catch (AlgoLensException ex) {
            System.out.println("Caught expected error: " + ex.getMessage());
        }
    }
}
