def selection_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        # Assume the current position holds the minimum element
        min_idx = i

        # Find the actual minimum element in the remaining unsorted array
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j

        # Swap the found minimum element with the first unsorted element
        if min_idx != i:
            temp = arr[min_idx]
            arr[min_idx] = arr[i]
            arr[i] = temp
    return arr

if __name__ == "__main__":
    arr = [64, 25, 12, 22, 11]
    selection_sort(arr)
    print("Sorted array:", " ".join(map(str, arr)))
