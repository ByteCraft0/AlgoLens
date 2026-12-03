def sorted_matrix_search(matrix, target):
    if not matrix or not matrix[0]:
        return (-1, -1)
    rows = len(matrix)
    cols = len(matrix[0])

    row, col = 0, cols - 1
    while row < rows and col >= 0:
        if matrix[row][col] == target:
            return (row, col)
        if matrix[row][col] > target:
            col -= 1
        else:
            row += 1
    return (-1, -1)
