package org.algolens.contracts;

/**
 * Shared input/domain validation helpers for AlgoLens Java 17 facades.
 */
public final class Validation {
    public static final long MAX_COUNTING_RANGE = 10000L;
    public static final long MAX_PIGEONHOLE_RANGE = 10000L;

    private Validation() {}

    public static void requireNonNullArray(int[] arr, String name) {
        if (arr == null) {
            throw new AlgoLensException(name + " must not be null", "ALGOLENS_ERR_NULL");
        }
    }

    public static void requireNonNegative(int[] arr, String name) {
        requireNonNullArray(arr, name);
        for (int v : arr) {
            if (v < 0) {
                throw new AlgoLensException(
                    name + " requires non-negative integers (got " + v + ")",
                    "ALGOLENS_ERR_INVALID_DOMAIN"
                );
            }
        }
    }

    public static void requirePowerOfTwo(int n, String algoName) {
        if (n > 1 && (n & (n - 1)) != 0) {
            throw new AlgoLensException(
                algoName + " requires power-of-two length (got " + n + ")",
                "ALGOLENS_ERR_INVALID_DOMAIN"
            );
        }
    }

    public static void requireRangeLimit(int[] arr, long maxRange, String algoName) {
        if (arr.length <= 1) return;
        int minVal = arr[0];
        int maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        long span = (long) maxVal - (long) minVal + 1L;
        if (span <= 0L || span > maxRange) {
            throw new AlgoLensException(
                algoName + " value range " + span + " exceeds safe limit " + maxRange,
                "ALGOLENS_ERR_INVALID_DOMAIN"
            );
        }
    }

    public static void requireDnfDomain(int[] arr) {
        requireNonNullArray(arr, "arr");
        for (int v : arr) {
            if (v < 0 || v > 2) {
                throw new AlgoLensException(
                    "dutchNationalFlag requires values in {0, 1, 2} (got " + v + ")",
                    "ALGOLENS_ERR_INVALID_DOMAIN"
                );
            }
        }
    }

    public static void requireRectangularMatrix(int[][] matrix) {
        if (matrix == null) {
            throw new AlgoLensException("matrix must not be null", "ALGOLENS_ERR_NULL");
        }
        if (matrix.length == 0) return;
        if (matrix[0] == null) {
            throw new AlgoLensException("matrix rows must not be null", "ALGOLENS_ERR_NULL");
        }
        int cols = matrix[0].length;
        for (int r = 0; r < matrix.length; r++) {
            if (matrix[r] == null) {
                throw new AlgoLensException("matrix[" + r + "] must not be null", "ALGOLENS_ERR_NULL");
            }
            if (matrix[r].length != cols) {
                throw new AlgoLensException("matrix rows must have uniform length", "ALGOLENS_ERR_INVALID_DOMAIN");
            }
        }
    }
}
