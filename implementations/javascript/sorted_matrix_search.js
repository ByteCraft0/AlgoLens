export function sortedMatrixSearch(matrix, target) {
    if (!matrix.length || !matrix[0].length) return [-1, -1];
    const rows = matrix.length;
    const cols = matrix[0].length;

    let row = 0;
    let col = cols - 1;
    while (row < rows && col >= 0) {
        if (matrix[row][col] === target) {
            return [row, col];
        }
        if (matrix[row][col] > target) {
            col--;
        } else {
            row++;
        }
    }
    return [-1, -1];
}
