export function timSort(arr) {
    const n = arr.length;
    if (n <= 1) return arr;
    let r = 0, m = n;
    while (m >= 6) { r |= (m & 1); m >>= 1; }
    const minRun = m + r;
    const stack = [];
    const mergeRuns = (s1, l1, l2) => {
        const left = arr.slice(s1, s1 + l1);
        let i = 0, j = s1 + l1, end2 = j + l2, k = s1;
        while (i < l1 && j < end2) arr[k++] = left[i] <= arr[j] ? left[i++] : arr[j++];
        while (i < l1) arr[k++] = left[i++];
    };
    for (let lo = 0; lo < n; ) {
        let hi = lo + 1;
        if (hi < n && arr[hi] < arr[lo]) {
            while (hi < n && arr[hi] < arr[hi - 1]) hi++;
            for (let a = lo, b = hi - 1; a < b; a++, b--) [arr[a], arr[b]] = [arr[b], arr[a]];
        } else {
            while (hi < n && arr[hi] >= arr[hi - 1]) hi++;
        }
        const target = Math.min(minRun, n - lo);
        if (hi - lo < target) {
            for (let i = hi; i < lo + target; i++) {
                const key = arr[i]; let j = i - 1;
                while (j >= lo && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
                arr[j + 1] = key;
            }
            hi = lo + target;
        }
        stack.push({ start: lo, len: hi - lo });
        lo = hi;
        while (stack.length > 1) {
            let k = stack.length - 2;
            if ((k > 0 && stack[k - 1].len <= stack[k].len + stack[k + 1].len) ||
                stack[k].len <= stack[k + 1].len) {
                if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
                mergeRuns(stack[k].start, stack[k].len, stack[k + 1].len);
                stack[k].len += stack[k + 1].len;
                stack.splice(k + 1, 1);
            } else break;
        }
    }
    while (stack.length > 1) {
        let k = stack.length - 2;
        if (k > 0 && stack[k - 1].len < stack[k + 1].len) k--;
        mergeRuns(stack[k].start, stack[k].len, stack[k + 1].len);
        stack[k].len += stack[k + 1].len;
        stack.splice(k + 1, 1);
    }
    return arr;
}
