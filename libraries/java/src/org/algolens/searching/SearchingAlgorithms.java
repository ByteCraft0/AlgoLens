package org.algolens.searching;

import org.algolens.contracts.AlgoLensException;
import org.algolens.contracts.MatrixCoord;
import org.algolens.contracts.Validation;
import org.algolens.internal.searching.BinarySearchIterative;
import org.algolens.internal.searching.BinarySearchRecursive;
import org.algolens.internal.searching.ExponentialSearch;
import org.algolens.internal.searching.FibonacciSearch;
import org.algolens.internal.searching.FirstOccurrenceSearch;
import org.algolens.internal.searching.GallopingSearch;
import org.algolens.internal.searching.IndexedSequentialSearch;
import org.algolens.internal.searching.InterpolationSearch;
import org.algolens.internal.searching.JumpSearch;
import org.algolens.internal.searching.LastOccurrenceSearch;
import org.algolens.internal.searching.LinearSearch;
import org.algolens.internal.searching.LowerBound;
import org.algolens.internal.searching.MetaBinarySearch;
import org.algolens.internal.searching.NearlySortedArraySearch;
import org.algolens.internal.searching.RotatedArraySearch;
import org.algolens.internal.searching.SentinelLinearSearch;
import org.algolens.internal.searching.SortedMatrixSearch;
import org.algolens.internal.searching.TernarySearch;
import org.algolens.internal.searching.UniformBinarySearch;
import org.algolens.internal.searching.UpperBound;

/**
 * Public Java 17 facade for all 20 AlgoLens searching algorithms (non-mutating).
 */
public final class SearchingAlgorithms {
    private SearchingAlgorithms() {}

    public static int linearSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return LinearSearch.linearSearch(arr, target);
    }

    public static int sentinelLinearSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return SentinelLinearSearch.sentinelLinearSearch(arr.clone(), target);
    }

    public static int binarySearchIterative(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return BinarySearchIterative.binarySearchIterative(arr, target);
    }

    public static int binarySearchRecursive(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return BinarySearchRecursive.binarySearchRecursive(arr, target);
    }

    public static int jumpSearch(int[] arr, int target) {
        return jumpSearch(arr, target, 0);
    }

    public static int jumpSearch(int[] arr, int target, int blockSize) {
        Validation.requireNonNullArray(arr, "arr");
        if (blockSize < 0) {
            throw new AlgoLensException("blockSize must be >= 0", "ALGOLENS_ERR_INVALID_ARG");
        }
        return JumpSearch.jumpSearch(arr, target, blockSize);
    }

    public static int interpolationSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return InterpolationSearch.interpolationSearch(arr, target);
    }

    public static int exponentialSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return ExponentialSearch.exponentialSearch(arr, target);
    }

    public static int fibonacciSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return FibonacciSearch.fibonacciSearch(arr, target);
    }

    public static int ternarySearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return TernarySearch.ternarySearch(arr, target);
    }

    public static int uniformBinarySearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return UniformBinarySearch.uniformBinarySearch(arr, target);
    }

    public static int metaBinarySearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return MetaBinarySearch.metaBinarySearch(arr, target);
    }

    public static int gallopingSearch(int[] arr, int target) {
        return gallopingSearch(arr, target, 0);
    }

    public static int gallopingSearch(int[] arr, int target, int startHint) {
        Validation.requireNonNullArray(arr, "arr");
        return GallopingSearch.gallopingSearch(arr, target, startHint);
    }

    public static int blockSearch(int[] arr, int target) {
        return blockSearch(arr, target, 0);
    }

    public static int blockSearch(int[] arr, int target, int blockSize) {
        Validation.requireNonNullArray(arr, "arr");
        if (blockSize < 0) {
            throw new AlgoLensException("blockSize must be >= 0", "ALGOLENS_ERR_INVALID_ARG");
        }
        return IndexedSequentialSearch.blockSearch(arr, target, blockSize);
    }

    public static int firstOccurrenceSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return FirstOccurrenceSearch.firstOccurrenceSearch(arr, target);
    }

    public static int lastOccurrenceSearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return LastOccurrenceSearch.lastOccurrenceSearch(arr, target);
    }

    public static int lowerBound(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return LowerBound.lowerBound(arr, target);
    }

    public static int upperBound(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return UpperBound.upperBound(arr, target);
    }

    public static int rotatedArraySearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return RotatedArraySearch.rotatedArraySearch(arr, target);
    }

    public static int nearlySortedArraySearch(int[] arr, int target) {
        Validation.requireNonNullArray(arr, "arr");
        return NearlySortedArraySearch.nearlySortedArraySearch(arr, target);
    }

    public static int[] sortedMatrixSearch(int[][] matrix, int target) {
        Validation.requireRectangularMatrix(matrix);
        return SortedMatrixSearch.sortedMatrixSearch(matrix, target);
    }

    public static MatrixCoord sortedMatrixSearchCoord(int[][] matrix, int target) {
        int[] rc = sortedMatrixSearch(matrix, target);
        return new MatrixCoord(rc[0], rc[1]);
    }
}
