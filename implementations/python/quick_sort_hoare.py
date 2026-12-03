def partition(arr, low, high):
    pivot = arr[low]  # Canonical ascending (< / >); descending uses (> / <)
    i = low - 1
    j = high + 1

    while True:
        i += 1
        while arr[i] < pivot:
            i += 1

        j -= 1
        while arr[j] > pivot:
            j -= 1

        if i >= j:
            return j

        arr[i], arr[j] = arr[j], arr[i]

def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)

        quick_sort(arr, low, pi)
        quick_sort(arr, pi + 1, high)

if __name__ == "__main__":
    arr = [38, 27, 43, 3, 9, 82, 10]
    quick_sort(arr, 0, len(arr) - 1)
