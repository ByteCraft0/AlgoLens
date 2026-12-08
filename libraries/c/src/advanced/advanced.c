#include "algolens/advanced.h"
#include <limits.h>
#include <stdlib.h>
#include <string.h>

void algolens_advanced_result_free(algolens_advanced_result_t *res) {
    if (!res) return;
    free(res->values);
    res->values = NULL;
    res->len = 0;
}

static void init_adv(algolens_advanced_result_t *out) {
    memset(out, 0, sizeof(*out));
}

static int64_t fib_rec_impl(int n) {
    if (n <= 1) return n;
    return fib_rec_impl(n - 1) + fib_rec_impl(n - 2);
}

algolens_status_t algolens_fibonacci_recursion(int n, algolens_advanced_result_t *out) {
    if (!out || n < 0 || n > 40) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    out->scalar = fib_rec_impl(n);
    out->flag = 1;
    return ALGOLENS_OK;
}

static void hanoi_rec_c(int n, int from, int to, int aux, int *out_arr, size_t *idx) {
    if (n == 0) return;
    hanoi_rec_c(n - 1, from, aux, to, out_arr, idx);
    out_arr[(*idx)++] = from;
    out_arr[(*idx)++] = to;
    hanoi_rec_c(n - 1, aux, to, from, out_arr, idx);
}

algolens_status_t algolens_tower_of_hanoi(int disks, algolens_advanced_result_t *out) {
    if (!out || disks < 1 || disks > 16) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int moves = (1 << disks) - 1;
    out->values = (int *)malloc((size_t)(moves * 2) * sizeof(int));
    if (!out->values) return ALGOLENS_ERR_ALLOC;
    size_t idx = 0;
    hanoi_rec_c(disks, 'A', 'C', 'B', out->values, &idx);
    out->len = idx;
    out->count = moves;
    out->flag = 1;
    return ALGOLENS_OK;
}

algolens_status_t algolens_recursive_subsets(const int *items, size_t n, algolens_advanced_result_t *out) {
    if (!out || n > 20 || (n > 0 && !items)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    out->count = 1 << (int)n;
    out->scalar = out->count;
    out->flag = 1;
    return ALGOLENS_OK;
}

static int nq_safe_c(const int *q, int row, int col) {
    for (int r = 0; r < row; ++r) {
        int c = q[r];
        if (c == col || (row - r) == (col - c) || (row - r) == (c - col)) return 0;
    }
    return 1;
}

static void nq_dfs_c(int n, int row, int *q, int *cnt, int *first) {
    if (row == n) {
        if (*cnt == 0 && first) memcpy(first, q, (size_t)n * sizeof(int));
        (*cnt)++;
        return;
    }
    for (int col = 0; col < n; ++col) {
        if (nq_safe_c(q, row, col)) {
            q[row] = col;
            nq_dfs_c(n, row + 1, q, cnt, first);
            q[row] = -1;
        }
    }
}

algolens_status_t algolens_n_queens(int n, algolens_advanced_result_t *out) {
    if (!out || n < 1 || n > 12) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int *q = (int *)malloc((size_t)n * sizeof(int));
    out->values = (int *)malloc((size_t)n * sizeof(int));
    if (!q || !out->values) { free(q); algolens_advanced_result_free(out); return ALGOLENS_ERR_ALLOC; }
    for (int i = 0; i < n; ++i) { q[i] = -1; out->values[i] = -1; }
    nq_dfs_c(n, 0, q, &out->count, out->values);
    out->len = out->count > 0 ? (size_t)n : 0;
    out->flag = out->count > 0;
    free(q);
    return ALGOLENS_OK;
}

static int sdk_valid_c(const int b[81], int r, int c, int v) {
    for (int i = 0; i < 9; ++i) {
        if (b[r * 9 + i] == v || b[i * 9 + c] == v) return 0;
        if (b[(3 * (r / 3) + i / 3) * 9 + (3 * (c / 3) + i % 3)] == v) return 0;
    }
    return 1;
}

static int sdk_dfs_c(int b[81]) {
    for (int r = 0; r < 9; ++r) {
        for (int c = 0; c < 9; ++c) {
            if (b[r * 9 + c] != 0) continue;
            for (int v = 1; v <= 9; ++v) {
                if (sdk_valid_c(b, r, c, v)) {
                    b[r * 9 + c] = v;
                    if (sdk_dfs_c(b)) return 1;
                    b[r * 9 + c] = 0;
                }
            }
            return 0;
        }
    }
    return 1;
}

algolens_status_t algolens_sudoku_solver(int board[81], algolens_advanced_result_t *out) {
    if (!out || !board) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    for (int r = 0; r < 9; ++r) {
        for (int c = 0; c < 9; ++c) {
            int v = board[r * 9 + c];
            if (v < 0 || v > 9) return ALGOLENS_ERR_INVALID_ARG;
            if (v != 0) {
                board[r * 9 + c] = 0;
                if (!sdk_valid_c(board, r, c, v)) { board[r * 9 + c] = v; return ALGOLENS_ERR_INVALID_DOMAIN; }
                board[r * 9 + c] = v;
            }
        }
    }
    out->flag = sdk_dfs_c(board);
    return ALGOLENS_OK;
}

static int maze_dfs_c(const int *m, size_t rows, size_t cols, size_t r, size_t c, int *vis, int *len) {
    if (r >= rows || c >= cols || m[r * cols + c] != 1 || vis[r * cols + c]) return 0;
    vis[r * cols + c] = 1;
    (*len)++;
    if (r == rows - 1 && c == cols - 1) return 1;
    if (maze_dfs_c(m, rows, cols, r + 1, c, vis, len) ||
        maze_dfs_c(m, rows, cols, r, c + 1, vis, len) ||
        (r > 0 && maze_dfs_c(m, rows, cols, r - 1, c, vis, len)) ||
        (c > 0 && maze_dfs_c(m, rows, cols, r, c - 1, vis, len))) return 1;
    (*len)--;
    vis[r * cols + c] = 0;
    return 0;
}

algolens_status_t algolens_rat_in_a_maze(const int *maze, size_t rows, size_t cols, algolens_advanced_result_t *out) {
    if (!out || !maze || rows == 0 || cols == 0) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int *vis = (int *)calloc(rows * cols, sizeof(int));
    if (!vis) return ALGOLENS_ERR_ALLOC;
    int len = 0;
    out->flag = maze_dfs_c(maze, rows, cols, 0, 0, vis, &len);
    out->count = out->flag ? len : 0;
    free(vis);
    return ALGOLENS_OK;
}

static int cmp_int_adv(const void *a, const void *b) {
    int va = *(const int *)a, vb = *(const int *)b;
    return (va > vb) - (va < vb);
}

static void perm_dfs_c(const int *s, size_t n, size_t d, int *used, int *cnt) {
    if (d == n) { (*cnt)++; return; }
    for (size_t i = 0; i < n; ++i) {
        if (used[i] || (i > 0 && s[i] == s[i - 1] && !used[i - 1])) continue;
        used[i] = 1;
        perm_dfs_c(s, n, d + 1, used, cnt);
        used[i] = 0;
    }
}

algolens_status_t algolens_permutations(const int *items, size_t n, algolens_advanced_result_t *out) {
    if (!out || n > 10 || (n > 0 && !items)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0) { out->count = 1; out->flag = 1; return ALGOLENS_OK; }
    int *s = (int *)malloc(n * sizeof(int));
    int *used = (int *)calloc(n, sizeof(int));
    if (!s || !used) { free(s); free(used); return ALGOLENS_ERR_ALLOC; }
    memcpy(s, items, n * sizeof(int));
    qsort(s, n, sizeof(int), cmp_int_adv);
    perm_dfs_c(s, n, 0, used, &out->count);
    out->flag = 1;
    free(s);
    free(used);
    return ALGOLENS_OK;
}

static void cs_dfs_c(const int *cands, size_t n, size_t idx, int rem, int *cnt) {
    if (rem == 0) { (*cnt)++; return; }
    for (size_t i = idx; i < n; ++i) {
        if (i > idx && cands[i] == cands[i - 1]) continue;
        if (cands[i] > rem) break;
        cs_dfs_c(cands, n, i, rem - cands[i], cnt);
    }
}

algolens_status_t algolens_combination_sum(const int *candidates, size_t n, int target, algolens_advanced_result_t *out) {
    if (!out || target < 0 || (n > 0 && !candidates)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (target == 0) { out->count = 1; out->flag = 1; return ALGOLENS_OK; }
    if (n == 0) return ALGOLENS_OK;
    for (size_t i = 0; i < n; ++i) if (candidates[i] <= 0) return ALGOLENS_ERR_INVALID_ARG;
    int *s = (int *)malloc(n * sizeof(int));
    if (!s) return ALGOLENS_ERR_ALLOC;
    memcpy(s, candidates, n * sizeof(int));
    qsort(s, n, sizeof(int), cmp_int_adv);
    cs_dfs_c(s, n, 0, target, &out->count);
    out->flag = out->count > 0;
    free(s);
    return ALGOLENS_OK;
}

static int ws_dfs_c(const char *g, size_t rows, size_t cols, size_t r, size_t c, const char *w, size_t idx, int *vis) {
    if (w[idx] == '\0') return 1;
    if (r >= rows || c >= cols || vis[r * cols + c] || g[r * cols + c] != w[idx]) return 0;
    if (w[idx + 1] == '\0') return 1;
    vis[r * cols + c] = 1;
    int ok = ws_dfs_c(g, rows, cols, r + 1, c, w, idx + 1, vis) ||
             (r > 0 && ws_dfs_c(g, rows, cols, r - 1, c, w, idx + 1, vis)) ||
             ws_dfs_c(g, rows, cols, r, c + 1, w, idx + 1, vis) ||
             (c > 0 && ws_dfs_c(g, rows, cols, r, c - 1, w, idx + 1, vis));
    vis[r * cols + c] = 0;
    return ok;
}

algolens_status_t algolens_word_search(const char *grid, size_t rows, size_t cols, const char *word, algolens_advanced_result_t *out) {
    if (!out || !word) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (word[0] == '\0') { out->flag = 1; return ALGOLENS_OK; }
    if (!grid || rows == 0 || cols == 0) return ALGOLENS_OK;
    int *vis = (int *)calloc(rows * cols, sizeof(int));
    if (!vis) return ALGOLENS_ERR_ALLOC;
    for (size_t r = 0; r < rows && !out->flag; ++r) {
        for (size_t c = 0; c < cols && !out->flag; ++c) {
            if (grid[r * cols + c] == word[0] && ws_dfs_c(grid, rows, cols, r, c, word, 0, vis)) out->flag = 1;
        }
    }
    free(vis);
    return ALGOLENS_OK;
}

typedef struct { int s, f; } c_act_t;
static int cmp_act_c(const void *a, const void *b) {
    const c_act_t *aa = (const c_act_t *)a, *bb = (const c_act_t *)b;
    if (aa->f != bb->f) return (aa->f > bb->f) - (aa->f < bb->f);
    return (aa->s > bb->s) - (aa->s < bb->s);
}

algolens_status_t algolens_activity_selection(const int *starts, const int *finishes, size_t n, algolens_advanced_result_t *out) {
    if (!out || (n > 0 && (!starts || !finishes))) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0) return ALGOLENS_OK;
    c_act_t *arr = (c_act_t *)malloc(n * sizeof(c_act_t));
    if (!arr) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i < n; ++i) {
        if (finishes[i] < starts[i]) { free(arr); return ALGOLENS_ERR_INVALID_ARG; }
        arr[i].s = starts[i]; arr[i].f = finishes[i];
    }
    qsort(arr, n, sizeof(c_act_t), cmp_act_c);
    out->count = 1;
    int last_f = arr[0].f;
    for (size_t i = 1; i < n; ++i) {
        if (arr[i].s >= last_f) { out->count++; last_f = arr[i].f; }
    }
    out->flag = 1;
    free(arr);
    return ALGOLENS_OK;
}

typedef struct { int w, v; } c_fk_t;
static int cmp_fk_c(const void *a, const void *b) {
    const c_fk_t *ia = (const c_fk_t *)a, *ib = (const c_fk_t *)b;
    long long lhs = (long long)ib->v * ia->w;
    long long rhs = (long long)ia->v * ib->w;
    return (lhs > rhs) - (lhs < rhs);
}

algolens_status_t algolens_fractional_knapsack(int capacity, const int *weights, const int *values, size_t n, algolens_advanced_result_t *out) {
    if (!out || capacity < 0 || (n > 0 && (!weights || !values))) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0 || capacity == 0) return ALGOLENS_OK;
    c_fk_t *items = (c_fk_t *)malloc(n * sizeof(c_fk_t));
    if (!items) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i < n; ++i) {
        if (weights[i] <= 0 || values[i] < 0) { free(items); return ALGOLENS_ERR_INVALID_ARG; }
        items[i].w = weights[i]; items[i].v = values[i];
    }
    qsort(items, n, sizeof(c_fk_t), cmp_fk_c);
    int rem = capacity;
    for (size_t i = 0; i < n && rem > 0; ++i) {
        if (items[i].w <= rem) { out->decimal_value += items[i].v; rem -= items[i].w; }
        else { out->decimal_value += items[i].v * ((double)rem / items[i].w); rem = 0; }
    }
    out->flag = 1;
    free(items);
    return ALGOLENS_OK;
}

typedef struct { int d, p; } c_job_t;
static int cmp_job_c(const void *a, const void *b) {
    const c_job_t *ja = (const c_job_t *)a, *jb = (const c_job_t *)b;
    return (jb->p > ja->p) - (jb->p < ja->p);
}

algolens_status_t algolens_job_sequencing(const int *deadlines, const int *profits, size_t n, algolens_advanced_result_t *out) {
    if (!out || (n > 0 && (!deadlines || !profits))) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0) return ALGOLENS_OK;
    c_job_t *jobs = (c_job_t *)malloc(n * sizeof(c_job_t));
    if (!jobs) return ALGOLENS_ERR_ALLOC;
    int max_d = 0;
    for (size_t i = 0; i < n; ++i) {
        if (deadlines[i] < 0 || profits[i] < 0) { free(jobs); return ALGOLENS_ERR_INVALID_ARG; }
        jobs[i].d = deadlines[i]; jobs[i].p = profits[i];
        if (deadlines[i] > max_d) max_d = deadlines[i];
    }
    if ((size_t)max_d > n) max_d = (int)n;
    qsort(jobs, n, sizeof(c_job_t), cmp_job_c);
    int *used = max_d > 0 ? (int *)calloc((size_t)max_d, sizeof(int)) : NULL;
    if (max_d > 0 && !used) { free(jobs); return ALGOLENS_ERR_ALLOC; }
    for (size_t i = 0; i < n; ++i) {
        int lim = jobs[i].d < max_d ? jobs[i].d : max_d;
        for (int s = lim - 1; s >= 0; --s) {
            if (!used[s]) { used[s] = 1; out->scalar += jobs[i].p; out->count++; break; }
        }
    }
    out->flag = 1;
    free(used);
    free(jobs);
    return ALGOLENS_OK;
}

algolens_status_t algolens_huffman_coding(const int *freqs, size_t n, algolens_advanced_result_t *out) {
    if (!out || (n > 0 && !freqs)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0) return ALGOLENS_OK;
    if (n == 1) {
        if (freqs[0] <= 0) return ALGOLENS_ERR_INVALID_ARG;
        out->scalar = freqs[0]; out->flag = 1; return ALGOLENS_OK;
    }
    int64_t *heap = (int64_t *)malloc(n * sizeof(int64_t));
    if (!heap) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i < n; ++i) {
        if (freqs[i] <= 0) { free(heap); return ALGOLENS_ERR_INVALID_ARG; }
        heap[i] = freqs[i];
    }
    size_t sz = n;
    while (sz > 1) {
        size_t m1 = 0, m2 = 1;
        if (heap[m2] < heap[m1]) { size_t t = m1; m1 = m2; m2 = t; }
        for (size_t i = 2; i < sz; ++i) {
            if (heap[i] < heap[m1]) { m2 = m1; m1 = i; }
            else if (heap[i] < heap[m2]) m2 = i;
        }
        int64_t merged = heap[m1] + heap[m2];
        out->scalar += merged;
        if (m1 > m2) { size_t t = m1; m1 = m2; m2 = t; }
        heap[m1] = merged;
        heap[m2] = heap[sz - 1];
        sz--;
    }
    out->flag = 1;
    free(heap);
    return ALGOLENS_OK;
}

algolens_status_t algolens_jump_game(const int *nums, size_t n, algolens_advanced_result_t *out) {
    if (!out || (n > 0 && !nums)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n <= 1) { out->flag = 1; return ALGOLENS_OK; }
    size_t max_reach = 0;
    for (size_t i = 0; i < n; ++i) {
        if (nums[i] < 0) return ALGOLENS_ERR_INVALID_ARG;
        if (i > max_reach) { out->flag = 0; return ALGOLENS_OK; }
        size_t cand = i + (size_t)nums[i];
        if (cand > max_reach) max_reach = cand;
        if (max_reach >= n - 1) { out->flag = 1; return ALGOLENS_OK; }
    }
    out->flag = 1;
    return ALGOLENS_OK;
}

algolens_status_t algolens_minimum_platforms(const int *arrivals, const int *departures, size_t n, algolens_advanced_result_t *out) {
    if (!out || (n > 0 && (!arrivals || !departures))) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0) return ALGOLENS_OK;
    int *arr = (int *)malloc(n * sizeof(int));
    int *dep = (int *)malloc(n * sizeof(int));
    if (!arr || !dep) { free(arr); free(dep); return ALGOLENS_ERR_ALLOC; }
    for (size_t i = 0; i < n; ++i) {
        if (departures[i] < arrivals[i]) { free(arr); free(dep); return ALGOLENS_ERR_INVALID_ARG; }
        arr[i] = arrivals[i]; dep[i] = departures[i];
    }
    qsort(arr, n, sizeof(int), cmp_int_adv);
    qsort(dep, n, sizeof(int), cmp_int_adv);
    size_t i = 0, j = 0;
    int active = 0;
    while (i < n && j < n) {
        if (arr[i] <= dep[j]) { active++; if (active > out->count) out->count = active; i++; }
        else { active--; j++; }
    }
    out->flag = 1;
    free(arr);
    free(dep);
    return ALGOLENS_OK;
}

algolens_status_t algolens_fibonacci_dp(int n, algolens_advanced_result_t *out) {
    if (!out || n < 0 || n > 92) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n <= 1) { out->scalar = n; out->flag = 1; return ALGOLENS_OK; }
    int64_t a = 0, b = 1;
    for (int i = 2; i <= n; ++i) {
        int64_t nxt = a + b;
        a = b; b = nxt;
    }
    out->scalar = b;
    out->flag = 1;
    return ALGOLENS_OK;
}

algolens_status_t algolens_zero_one_knapsack(int capacity, const int *weights, const int *values, size_t n, algolens_advanced_result_t *out) {
    if (!out || capacity < 0 || (n > 0 && (!weights || !values))) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0 || capacity == 0) { out->flag = 1; return ALGOLENS_OK; }
    int *dp = (int *)calloc((size_t)(capacity + 1), sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i < n; ++i) {
        if (weights[i] <= 0 || values[i] < 0) { free(dp); return ALGOLENS_ERR_INVALID_ARG; }
        for (int w = capacity; w >= weights[i]; --w) {
            int cand = dp[w - weights[i]] + values[i];
            if (cand > dp[w]) dp[w] = cand;
        }
    }
    out->scalar = dp[capacity];
    out->count = dp[capacity];
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_longest_common_subsequence(const char *a, const char *b, algolens_advanced_result_t *out) {
    if (!out || !a || !b) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    size_t m = strlen(a), n = strlen(b);
    int *dp = (int *)calloc((m + 1) * (n + 1), sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 1; i <= m; ++i) {
        for (size_t j = 1; j <= n; ++j) {
            if (a[i - 1] == b[j - 1]) dp[i * (n + 1) + j] = 1 + dp[(i - 1) * (n + 1) + (j - 1)];
            else {
                int up = dp[(i - 1) * (n + 1) + j], left = dp[i * (n + 1) + (j - 1)];
                dp[i * (n + 1) + j] = up > left ? up : left;
            }
        }
    }
    out->count = dp[m * (n + 1) + n];
    out->scalar = out->count;
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_longest_increasing_subsequence(const int *nums, size_t n, algolens_advanced_result_t *out) {
    if (!out || (n > 0 && !nums)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    if (n == 0) { out->flag = 1; return ALGOLENS_OK; }
    int *dp = (int *)malloc(n * sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i < n; ++i) {
        dp[i] = 1;
        for (size_t j = 0; j < i; ++j) if (nums[j] < nums[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
        if (dp[i] > out->count) out->count = dp[i];
    }
    out->scalar = out->count;
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_edit_distance(const char *a, const char *b, algolens_advanced_result_t *out) {
    if (!out || !a || !b) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    size_t m = strlen(a), n = strlen(b);
    int *dp = (int *)malloc((m + 1) * (n + 1) * sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (size_t i = 0; i <= m; ++i) dp[i * (n + 1)] = (int)i;
    for (size_t j = 0; j <= n; ++j) dp[j] = (int)j;
    for (size_t i = 1; i <= m; ++i) {
        for (size_t j = 1; j <= n; ++j) {
            if (a[i - 1] == b[j - 1]) dp[i * (n + 1) + j] = dp[(i - 1) * (n + 1) + (j - 1)];
            else {
                int del = dp[(i - 1) * (n + 1) + j], ins = dp[i * (n + 1) + (j - 1)], rep = dp[(i - 1) * (n + 1) + (j - 1)];
                int mn = del < ins ? del : ins;
                if (rep < mn) mn = rep;
                dp[i * (n + 1) + j] = 1 + mn;
            }
        }
    }
    out->count = dp[m * (n + 1) + n];
    out->scalar = out->count;
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_coin_change_minimum(const int *coins, size_t k, int amount, algolens_advanced_result_t *out) {
    if (!out || amount < 0 || (k > 0 && !coins)) return ALGOLENS_ERR_INVALID_ARG;
    for (size_t i = 0; i < k; ++i) if (coins[i] <= 0) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int *dp = (int *)malloc((size_t)(amount + 1) * sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (int a = 0; a <= amount; ++a) dp[a] = INT_MAX;
    dp[0] = 0;
    for (int a = 1; a <= amount; ++a) {
        for (size_t i = 0; i < k; ++i) {
            if (coins[i] <= a && dp[a - coins[i]] != INT_MAX && dp[a - coins[i]] + 1 < dp[a]) dp[a] = dp[a - coins[i]] + 1;
        }
    }
    out->flag = (dp[amount] != INT_MAX);
    out->count = out->flag ? dp[amount] : -1;
    out->scalar = out->count;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_coin_change_count(const int *coins, size_t k, int amount, algolens_advanced_result_t *out) {
    if (!out || amount < 0 || (k > 0 && !coins)) return ALGOLENS_ERR_INVALID_ARG;
    for (size_t i = 0; i < k; ++i) if (coins[i] <= 0) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int64_t *dp = (int64_t *)calloc((size_t)(amount + 1), sizeof(int64_t));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    dp[0] = 1;
    for (size_t i = 0; i < k; ++i) {
        for (int a = coins[i]; a <= amount; ++a) dp[a] += dp[a - coins[i]];
    }
    out->scalar = dp[amount];
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_matrix_chain_multiplication(const int *dims, size_t dims_len, algolens_advanced_result_t *out) {
    if (!out || !dims || dims_len < 2) return ALGOLENS_ERR_INVALID_ARG;
    for (size_t i = 0; i < dims_len; ++i) if (dims[i] <= 0) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    size_t n = dims_len - 1;
    int64_t *dp = (int64_t *)calloc(n * n, sizeof(int64_t));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (size_t len = 2; len <= n; ++len) {
        for (size_t i = 0; i <= n - len; ++i) {
            size_t j = i + len - 1;
            dp[i * n + j] = INT64_MAX;
            for (size_t k = i; k < j; ++k) {
                int64_t cost = dp[i * n + k] + dp[(k + 1) * n + j] + (int64_t)dims[i] * dims[k + 1] * dims[j + 1];
                if (cost < dp[i * n + j]) dp[i * n + j] = cost;
            }
        }
    }
    out->scalar = dp[n - 1];
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_rod_cutting(int length, const int *prices, size_t prices_len, algolens_advanced_result_t *out) {
    if (!out || length < 0 || prices_len < (size_t)length || (length > 0 && !prices)) return ALGOLENS_ERR_INVALID_ARG;
    for (size_t i = 0; i < prices_len; ++i) if (prices[i] < 0) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int *dp = (int *)calloc((size_t)(length + 1), sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    for (int len = 1; len <= length; ++len) {
        for (int cut = 1; cut <= len; ++cut) {
            int cand = prices[cut - 1] + dp[len - cut];
            if (cand > dp[len]) dp[len] = cand;
        }
    }
    out->scalar = dp[length];
    out->count = dp[length];
    out->flag = 1;
    free(dp);
    return ALGOLENS_OK;
}

algolens_status_t algolens_subset_sum(const int *items, size_t n, int target, algolens_advanced_result_t *out) {
    if (!out || target < 0 || (n > 0 && !items)) return ALGOLENS_ERR_INVALID_ARG;
    init_adv(out);
    int *dp = (int *)calloc((size_t)(target + 1), sizeof(int));
    if (!dp) return ALGOLENS_ERR_ALLOC;
    dp[0] = 1;
    for (size_t i = 0; i < n; ++i) {
        if (items[i] < 0) { free(dp); return ALGOLENS_ERR_INVALID_ARG; }
        for (int s = target; s >= items[i]; --s) if (dp[s - items[i]]) dp[s] = 1;
    }
    out->flag = dp[target];
    free(dp);
    return ALGOLENS_OK;
}
