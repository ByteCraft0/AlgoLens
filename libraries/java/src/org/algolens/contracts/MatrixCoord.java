package org.algolens.contracts;

/**
 * Immutable 2D matrix coordinate search result.
 */
public final class MatrixCoord {
    private final boolean found;
    private final int row;
    private final int col;

    public MatrixCoord(int row, int col) {
        this.found = row >= 0 && col >= 0;
        this.row = row;
        this.col = col;
    }

    public boolean isFound() {
        return found;
    }

    public int getRow() {
        return row;
    }

    public int getCol() {
        return col;
    }
}
