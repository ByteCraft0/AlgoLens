int jump_game_can_reach(const int *nums, int n) {
    if (n < 0 || (n > 0 && !nums)) return 0;
    if (n <= 1) return 1;
    int max_reach = 0;
    for (int i = 0; i < n; ++i) {
        if (nums[i] < 0) return 0;
        if (i > max_reach) return 0;
        if (i + nums[i] > max_reach) max_reach = i + nums[i];
        if (max_reach >= n - 1) return 1;
    }
    return 1;
}
