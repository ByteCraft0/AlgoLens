def pair_with_target_sum(arr, target):
    left, right = 0, len(arr) - 1
    while left < right:
        current_sum = arr[left] + arr[right]
        if current_sum == target:
            return (left, right)
        if current_sum < target:
            left += 1
        else:
            right -= 1
    return (-1, -1)
