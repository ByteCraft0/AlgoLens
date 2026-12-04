package org.algolens.sorting;

import java.util.Random;
import org.algolens.contracts.AlgoLensException;
import org.algolens.contracts.Validation;
import org.algolens.internal.sorting.BitonicSort;
import org.algolens.internal.sorting.BubbleSort;
import org.algolens.internal.sorting.BucketSort;
import org.algolens.internal.sorting.CocktailShakerSort;
import org.algolens.internal.sorting.CombSort;
import org.algolens.internal.sorting.CountingSort;
import org.algolens.internal.sorting.CycleSort;
import org.algolens.internal.sorting.EducationalTimSort;
import org.algolens.internal.sorting.GnomeSort;
import org.algolens.internal.sorting.HeapSort;
import org.algolens.internal.sorting.InsertionSort;
import org.algolens.internal.sorting.IntroSort;
import org.algolens.internal.sorting.MergeSort;
import org.algolens.internal.sorting.OddEvenSort;
import org.algolens.internal.sorting.PancakeSort;
import org.algolens.internal.sorting.PigeonholeSort;
import org.algolens.internal.sorting.QuickSortHoare;
import org.algolens.internal.sorting.QuickSortLomuto;
import org.algolens.internal.sorting.RadixSort;
import org.algolens.internal.sorting.RandomizedQuickSort;
import org.algolens.internal.sorting.SelectionSort;
import org.algolens.internal.sorting.ShellSort;
import org.algolens.internal.sorting.StrandSort;
import org.algolens.internal.sorting.ThreeWayQuickSort;
import org.algolens.internal.sorting.TreeSort;

/**
 * Public Java 17 facade for all 25 AlgoLens sorting algorithms (in-place ascending).
 */
public final class SortingAlgorithms {
    private SortingAlgorithms() {}

    public static void bubbleSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        BubbleSort.bubbleSort(arr);
    }

    public static void selectionSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        SelectionSort.selectionSort(arr);
    }

    public static void insertionSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        InsertionSort.insertionSort(arr);
    }

    public static void mergeSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        if (arr.length > 1) {
            MergeSort.mergeSort(arr, 0, arr.length - 1);
        }
    }

    public static void quickSortLomuto(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        if (arr.length > 1) {
            QuickSortLomuto.quickSort(arr, 0, arr.length - 1);
        }
    }

    public static void quickSortHoare(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        if (arr.length > 1) {
            QuickSortHoare.quickSort(arr, 0, arr.length - 1);
        }
    }

    public static void heapSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        HeapSort.heapSort(arr);
    }

    public static void shellSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        ShellSort.shellSort(arr);
    }

    public static void countingSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        Validation.requireRangeLimit(arr, Validation.MAX_COUNTING_RANGE, "countingSort");
        CountingSort.countingSort(arr);
    }

    public static void radixSort(int[] arr) {
        Validation.requireNonNegative(arr, "radixSort");
        RadixSort.radixSort(arr);
    }

    public static void bucketSort(int[] arr) {
        bucketSort(arr, 5);
    }

    public static void bucketSort(int[] arr, int bucketCount) {
        Validation.requireNonNullArray(arr, "arr");
        if (bucketCount < 1) {
            throw new AlgoLensException("bucketCount must be >= 1", "ALGOLENS_ERR_INVALID_ARG");
        }
        if (arr.length > 1) {
            int minVal = arr[0];
            int maxVal = arr[0];
            for (int v : arr) {
                if (v < minVal) minVal = v;
                if (v > maxVal) maxVal = v;
            }
            if ((long) maxVal - (long) minVal > Integer.MAX_VALUE) {
                throw new AlgoLensException("bucketSort span exceeds int32 difference limit", "ALGOLENS_ERR_OVERFLOW");
            }
        }
        BucketSort.bucketSort(arr, bucketCount);
    }

    public static void cocktailShakerSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        CocktailShakerSort.cocktailShakerSort(arr);
    }

    public static void combSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        CombSort.combSort(arr);
    }

    public static void gnomeSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        GnomeSort.gnomeSort(arr);
    }

    public static void cycleSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        CycleSort.cycleSort(arr);
    }

    public static void pigeonholeSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        Validation.requireRangeLimit(arr, Validation.MAX_PIGEONHOLE_RANGE, "pigeonholeSort");
        PigeonholeSort.pigeonholeSort(arr);
    }

    public static void timSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        EducationalTimSort.timSort(arr);
    }

    public static void introSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        IntroSort.introSort(arr);
    }

    public static void threeWayQuickSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        if (arr.length > 1) {
            ThreeWayQuickSort.sort(arr, 0, arr.length - 1);
        }
    }

    public static void randomizedQuickSort(int[] arr) {
        randomizedQuickSort(arr, new Random(42L));
    }

    public static void randomizedQuickSort(int[] arr, Random rng) {
        Validation.requireNonNullArray(arr, "arr");
        if (rng == null) {
            throw new AlgoLensException("rng must not be null", "ALGOLENS_ERR_NULL");
        }
        if (arr.length > 1) {
            RandomizedQuickSort.sort(arr, 0, arr.length - 1, rng);
        }
    }

    public static void bitonicSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        Validation.requirePowerOfTwo(arr.length, "bitonicSort");
        if (arr.length > 1) {
            BitonicSort.bitonicSort(arr, 0, arr.length, true);
        }
    }

    public static void oddEvenSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        OddEvenSort.oddEvenSort(arr);
    }

    public static void pancakeSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        PancakeSort.pancakeSort(arr);
    }

    public static void strandSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        StrandSort.strandSort(arr);
    }

    public static void treeSort(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        TreeSort.treeSort(arr);
    }
}
