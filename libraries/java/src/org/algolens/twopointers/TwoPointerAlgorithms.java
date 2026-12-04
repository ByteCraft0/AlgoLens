package org.algolens.twopointers;

import java.util.List;
import org.algolens.contracts.PairResult;
import org.algolens.contracts.Validation;
import org.algolens.internal.twopointers.ContainerWithMostWater;
import org.algolens.internal.twopointers.DutchNationalFlag;
import org.algolens.internal.twopointers.FourSum;
import org.algolens.internal.twopointers.IntersectionSortedArrays;
import org.algolens.internal.twopointers.MergeTwoSortedArrays;
import org.algolens.internal.twopointers.MoveZeroes;
import org.algolens.internal.twopointers.PairWithTargetSum;
import org.algolens.internal.twopointers.PartitionArray;
import org.algolens.internal.twopointers.RemoveDuplicatesSortedArray;
import org.algolens.internal.twopointers.RemoveElement;
import org.algolens.internal.twopointers.ReverseArray;
import org.algolens.internal.twopointers.SortedSquares;
import org.algolens.internal.twopointers.ThreeSum;
import org.algolens.internal.twopointers.TrappingRainWater;

/**
 * Public Java 17 facade for all 14 AlgoLens two-pointer algorithms.
 */
public final class TwoPointerAlgorithms {
    private TwoPointerAlgorithms() {}

    public static int[] pairWithTargetSum(int[] arr, long target) {
        Validation.requireNonNullArray(arr, "arr");
        return PairWithTargetSum.pairWithTargetSum(arr, target);
    }

    public static PairResult pairWithTargetSumResult(int[] arr, long target) {
        int[] pair = pairWithTargetSum(arr, target);
        return new PairResult(pair[0], pair[1]);
    }

    public static long containerWithMostWater(int[] height) {
        Validation.requireNonNegative(height, "height");
        return ContainerWithMostWater.containerWithMostWater(height);
    }

    public static long trappingRainWater(int[] height) {
        Validation.requireNonNegative(height, "height");
        return TrappingRainWater.trappingRainWater(height);
    }

    public static void reverseArray(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        ReverseArray.reverseArray(arr);
    }

    public static long[] sortedSquares(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        return SortedSquares.sortedSquares(arr);
    }

    public static int removeDuplicatesSortedArray(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        return RemoveDuplicatesSortedArray.removeDuplicatesSortedArray(arr);
    }

    public static int removeElement(int[] arr, int targetVal) {
        Validation.requireNonNullArray(arr, "arr");
        return RemoveElement.removeElement(arr, targetVal);
    }

    public static void moveZeroes(int[] arr) {
        Validation.requireNonNullArray(arr, "arr");
        MoveZeroes.moveZeroes(arr);
    }

    public static int[] mergeTwoSortedArrays(int[] a, int[] b) {
        Validation.requireNonNullArray(a, "a");
        Validation.requireNonNullArray(b, "b");
        return MergeTwoSortedArrays.mergeTwoSortedArrays(a, b);
    }

    public static int[] intersectionSortedArrays(int[] a, int[] b) {
        Validation.requireNonNullArray(a, "a");
        Validation.requireNonNullArray(b, "b");
        return IntersectionSortedArrays.intersectionSortedArrays(a, b);
    }

    public static List<int[]> threeSum(int[] nums, long target) {
        Validation.requireNonNullArray(nums, "nums");
        return ThreeSum.threeSum(nums, target);
    }

    public static List<int[]> fourSum(int[] nums, long target) {
        Validation.requireNonNullArray(nums, "nums");
        return FourSum.fourSum(nums, target);
    }

    public static void dutchNationalFlag(int[] arr) {
        Validation.requireDnfDomain(arr);
        DutchNationalFlag.dutchNationalFlag(arr);
    }

    public static int partitionArray(int[] arr, int pivot) {
        Validation.requireNonNullArray(arr, "arr");
        return PartitionArray.partitionArray(arr, pivot);
    }
}
