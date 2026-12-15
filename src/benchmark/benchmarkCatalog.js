/**
 * @file benchmarkCatalog.js
 * Curated Cross-Language Benchmark algorithms (P07.9).
 * Uses dedicated benchmark harnesses with identical stdin/stdout contracts across
 * C99, C++17, Java 17 (TeaVM), Python 3.12, and Educational JavaScript.
 * Never mutates canonical educational algorithm sources.
 */

import { createSeededRng } from '../intelligence/testGenerator.js';

export const BENCHMARK_LIMITS = Object.freeze({
  MAX_SIZE: 5000,
  MAX_WARMUP_RUNS: 3,
  MAX_MEASURED_RUNS: 10,
});

function buildIntArray(size, distribution, seed) {
  const n = Math.min(BENCHMARK_LIMITS.MAX_SIZE, Math.max(10, Number(size) || 100));
  const rng = createSeededRng(seed);
  const arr = Array.from({ length: n }, () => Math.floor(rng() * 10000) - 2000);
  if (distribution === 'sorted') arr.sort((a, b) => a - b);
  else if (distribution === 'reverse-sorted') arr.sort((a, b) => b - a);
  else if (distribution === 'nearly-sorted') {
    arr.sort((a, b) => a - b);
    const swaps = Math.max(1, Math.floor(n * 0.05));
    for (let s = 0; s < swaps; s += 1) {
      const i = Math.floor(rng() * n);
      const j = Math.floor(rng() * n);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } else if (distribution === 'duplicate-heavy') {
    for (let i = 0; i < n; i += 1) arr[i] = Math.floor(rng() * 5);
  } else if (distribution === 'uniform') {
    arr.fill(42);
  }
  return arr;
}

export const BENCHMARK_ALGORITHMS = [
  {
    id: 'merge-sort',
    name: 'Merge Sort',
    category: 'Sorting',
    theoreticalComplexity: 'O(n log n)',
    safeSizes: [100, 500, 1000, 2000],
    buildDataset(size, distribution, seed) {
      const arr = buildIntArray(size, distribution, seed);
      return {
        size: arr.length,
        distribution,
        seed,
        arr,
        stdin: `${arr.length}\n${arr.join(' ')}`,
        expected: [...arr].sort((a, b) => a - b).join(' '),
      };
    },
    sources: {
      c: `#include <stdio.h>
#include <stdlib.h>

static void merge(int *a, int *tmp, int l, int m, int r) {
    int i = l, j = m + 1, k = l;
    while (i <= m && j <= r) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i <= m) tmp[k++] = a[i++];
    while (j <= r) tmp[k++] = a[j++];
    for (int x = l; x <= r; x++) a[x] = tmp[x];
}

static void msort(int *a, int *tmp, int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    msort(a, tmp, l, m);
    msort(a, tmp, m + 1, r);
    merge(a, tmp, l, m, r);
}

int main(void) {
    int n = 0;
    if (scanf("%d", &n) != 1 || n <= 0) return 0;
    int *a = (int *)malloc((size_t)n * sizeof(int));
    int *tmp = (int *)malloc((size_t)n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    msort(a, tmp, 0, n - 1);
    for (int i = 0; i < n; i++) printf("%d%s", a[i], (i + 1 < n) ? " " : "\\n");
    free(a);
    free(tmp);
    return 0;
}`,
      cpp: `#include <iostream>
#include <vector>

static void mergeRange(std::vector<int>& a, std::vector<int>& tmp, int l, int m, int r) {
    int i = l, j = m + 1, k = l;
    while (i <= m && j <= r) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i <= m) tmp[k++] = a[i++];
    while (j <= r) tmp[k++] = a[j++];
    for (int x = l; x <= r; x++) a[x] = tmp[x];
}

static void msort(std::vector<int>& a, std::vector<int>& tmp, int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    msort(a, tmp, l, m);
    msort(a, tmp, m + 1, r);
    mergeRange(a, tmp, l, m, r);
}

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    int n = 0;
    if (!(std::cin >> n) || n <= 0) return 0;
    std::vector<int> a(n), tmp(n);
    for (int i = 0; i < n; i++) std::cin >> a[i];
    msort(a, tmp, 0, n - 1);
    for (int i = 0; i < n; i++) std::cout << a[i] << (i + 1 < n ? " " : "\\n");
    return 0;
}`,
      java: `import java.util.Scanner;

public class Main {
    static void merge(int[] a, int[] tmp, int l, int m, int r) {
        int i = l, j = m + 1, k = l;
        while (i <= m && j <= r) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
        while (i <= m) tmp[k++] = a[i++];
        while (j <= r) tmp[k++] = a[j++];
        for (int x = l; x <= r; x++) a[x] = tmp[x];
    }

    static void msort(int[] a, int[] tmp, int l, int r) {
        if (l >= r) return;
        int m = l + (r - l) / 2;
        msort(a, tmp, l, m);
        msort(a, tmp, m + 1, r);
        merge(a, tmp, l, m, r);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int[] a = new int[n];
        int[] tmp = new int[n];
        for (int i = 0; i < n && sc.hasNextInt(); i++) a[i] = sc.nextInt();
        msort(a, tmp, 0, n - 1);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (i > 0) sb.append(' ');
            sb.append(a[i]);
        }
        System.out.println(sb.toString());
    }
}`,
      python: `import sys

def msort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = msort(arr[:mid])
    right = msort(arr[mid:])
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    out.extend(left[i:])
    out.extend(right[j:])
    return out

tokens = sys.stdin.read().split()
if tokens:
    n = int(tokens[0])
    arr = [int(x) for x in tokens[1:1+n]]
    print(" ".join(str(x) for x in msort(arr)))
`,
      'js-subset': `const raw = String(INPUT || "");
const parts = raw.trim().split(/\\s+/);
const n = Number(parts[0] || 0);
const arr = [];
for (let i = 1; i <= n; i++) arr.push(Number(parts[i] || 0));
for (let i = 0; i < arr.length - 1; i++) {
  for (let j = 0; j < arr.length - 1 - i; j++) {
    if (arr[j] > arr[j + 1]) {
      const t = arr[j];
      arr[j] = arr[j + 1];
      arr[j + 1] = t;
    }
  }
}
console.log(arr.join(" "));`,
    },
  },
  {
    id: 'prefix-sum',
    name: 'Prefix Sum Accumulation',
    category: 'Prefix Sums',
    theoreticalComplexity: 'O(n)',
    safeSizes: [100, 500, 1000, 3000],
    buildDataset(size, distribution, seed) {
      const arr = buildIntArray(size, distribution, seed);
      const total = arr.reduce((acc, x) => acc + x, 0);
      return {
        size: arr.length,
        distribution,
        seed,
        arr,
        stdin: `${arr.length}\n${arr.join(' ')}`,
        expected: String(total),
      };
    },
    sources: {
      c: `#include <stdio.h>
int main(void) {
    int n = 0;
    if (scanf("%d", &n) != 1) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x = 0;
        scanf("%lld", &x);
        sum += x;
    }
    printf("%lld\\n", sum);
    return 0;
}`,
      cpp: `#include <iostream>
int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    int n = 0;
    if (!(std::cin >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x = 0;
        std::cin >> x;
        sum += x;
    }
    std::cout << sum << "\\n";
    return 0;
}`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        long sum = 0;
        for (int i = 0; i < n && sc.hasNextLong(); i++) {
            sum += sc.nextLong();
        }
        System.out.println(sum);
    }
}`,
      python: `import sys
tokens = sys.stdin.read().split()
if tokens:
    n = int(tokens[0])
    print(sum(int(x) for x in tokens[1:1+n]))
`,
      'js-subset': `const parts = String(INPUT || "").trim().split(/\\s+/);
const n = Number(parts[0] || 0);
let sum = 0;
for (let i = 1; i <= n; i++) {
  sum += Number(parts[i] || 0);
}
console.log(sum);`,
    },
  },
  {
    id: 'binary-search',
    name: 'Binary Search (Sorted Array)',
    category: 'Searching',
    theoreticalComplexity: 'O(log n)',
    safeSizes: [100, 500, 1000, 3000],
    buildDataset(size, distribution, seed) {
      const arr = buildIntArray(size, 'sorted', seed);
      const target = arr[Math.floor(arr.length * 0.7)];
      const idx = arr.indexOf(target);
      return {
        size: arr.length,
        distribution: 'sorted',
        seed,
        arr,
        stdin: `${arr.length} ${target}\n${arr.join(' ')}`,
        expected: String(arr[idx] === target ? 'FOUND' : 'NOT_FOUND'),
      };
    },
    sources: {
      c: `#include <stdio.h>
#include <stdlib.h>
int main(void) {
    int n = 0, target = 0;
    if (scanf("%d %d", &n, &target) != 2 || n <= 0) return 0;
    int *a = (int *)malloc((size_t)n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    int lo = 0, hi = n - 1, found = 0;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) { found = 1; break; }
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    printf("%s\\n", found ? "FOUND" : "NOT_FOUND");
    free(a);
    return 0;
}`,
      cpp: `#include <iostream>
#include <vector>
int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    int n = 0, target = 0;
    if (!(std::cin >> n >> target) || n <= 0) return 0;
    std::vector<int> a(n);
    for (int i = 0; i < n; i++) std::cin >> a[i];
    int lo = 0, hi = n - 1;
    bool found = false;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) { found = true; break; }
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    std::cout << (found ? "FOUND" : "NOT_FOUND") << "\\n";
    return 0;
}`,
      java: `import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n && sc.hasNextInt(); i++) a[i] = sc.nextInt();
        int lo = 0, hi = n - 1;
        boolean found = false;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == target) { found = true; break; }
            if (a[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        System.out.println(found ? "FOUND" : "NOT_FOUND");
    }
}`,
      python: `import sys
tokens = sys.stdin.read().split()
if tokens:
    n = int(tokens[0]); target = int(tokens[1])
    a = [int(x) for x in tokens[2:2+n]]
    lo, hi, found = 0, len(a) - 1, False
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            found = True; break
        if a[mid] < target: lo = mid + 1
        else: hi = mid - 1
    print("FOUND" if found else "NOT_FOUND")
`,
      'js-subset': `const parts = String(INPUT || "").trim().split(/\\s+/);
const n = Number(parts[0] || 0);
const target = Number(parts[1] || 0);
const a = [];
for (let i = 2; i < 2 + n; i++) a.push(Number(parts[i] || 0));
let lo = 0, hi = a.length - 1, found = false;
while (lo <= hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (a[mid] === target) { found = true; break; }
  if (a[mid] < target) lo = mid + 1;
  else hi = mid - 1;
}
console.log(found ? "FOUND" : "NOT_FOUND");`,
    },
  },
];

export function getBenchmarkAlgorithmById(id) {
  return BENCHMARK_ALGORITHMS.find((a) => a.id === id) || BENCHMARK_ALGORITHMS[0];
}
