package org.algolens.contracts;

/**
 * Immutable index-pair result for two-pointer pair searches.
 */
public final class PairResult {
    private final boolean found;
    private final int left;
    private final int right;

    public PairResult(int left, int right) {
        this.found = left >= 0 && right >= 0;
        this.left = left;
        this.right = right;
    }

    public boolean isFound() {
        return found;
    }

    public int getLeft() {
        return left;
    }

    public int getRight() {
        return right;
    }
}
