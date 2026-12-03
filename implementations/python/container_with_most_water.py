def container_with_most_water(height):
    left, right = 0, len(height) - 1
    max_area = 0
    while left < right:
        min_h = min(height[left], height[right])
        area = min_h * (right - left)
        if area > max_area:
            max_area = area
        if height[left] <= height[right]:
            left += 1
        else:
            right -= 1
    return max_area
