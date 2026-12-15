/**
 * @file snippets.js
 * Curated educational code snippets for all 5 AlgoLens Developer Studio languages.
 * All snippets strictly respect each runtime's verified subset:
 * - C99: ISO C99 (-std=c99 -pedantic)
 * - C++17: ISO C++17 without exceptions (-fno-exceptions) or bits/stdc++.h
 * - Java: Java 17 compatible TeaVM WasmGC subset
 * - Python: Python 3.12 (Pyodide sandbox)
 * - Educational JS: AlgoLens AST Interpreter subset
 */

export const STUDIO_SNIPPETS = {
  c: [
    {
      id: 'c-basic',
      label: 'Basic C99 Program',
      prefix: 'main',
      description: 'Minimal ISO C99 main function',
      code: `#include <stdio.h>

int main(void) {
    printf("Hello, AlgoLens C99!\\n");
    return 0;
}
`,
    },
    {
      id: 'c-io',
      label: 'Standard Input / Output',
      prefix: 'io',
      description: 'Read integer count and array from stdin',
      code: `#include <stdio.h>

int main(void) {
    int n = 0;
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++) {
        int x = 0;
        scanf("%d", &x);
        printf("%d%s", x, (i + 1 < n) ? " " : "\\n");
    }
    return 0;
}
`,
    },
    {
      id: 'c-struct-ll',
      label: 'Linked List Node & Traversal',
      prefix: 'linkedlist',
      description: 'Singly linked list node with dynamic allocation',
      code: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int val;
    struct Node *next;
} Node;

Node *push_front(Node *head, int val) {
    Node *node = (Node *)malloc(sizeof(Node));
    if (!node) return head;
    node->val = val;
    node->next = head;
    return node;
}

void free_list(Node *head) {
    while (head) {
        Node *tmp = head->next;
        free(head);
        head = tmp;
    }
}
`,
    },
    {
      id: 'c-stack',
      label: 'Array-Backed Stack',
      prefix: 'stack',
      description: 'Fixed-capacity integer stack in C99',
      code: `#define STACK_CAP 128

typedef struct {
    int data[STACK_CAP];
    int top;
} IntStack;

void stack_init(IntStack *s) { s->top = 0; }
int stack_empty(const IntStack *s) { return s->top == 0; }
int stack_push(IntStack *s, int v) {
    if (s->top >= STACK_CAP) return 0;
    s->data[s->top++] = v;
    return 1;
}
int stack_pop(IntStack *s) { return s->data[--s->top]; }
`,
    },
    {
      id: 'c-recursion',
      label: 'Recursive Function (Factorial)',
      prefix: 'rec',
      description: 'Recursive function with explicit base case',
      code: `long long factorial(int n) {
    if (n <= 1) return 1;
    return (long long)n * factorial(n - 1);
}
`,
    },
  ],
  cpp: [
    {
      id: 'cpp-basic',
      label: 'Basic C++17 Program',
      prefix: 'main',
      description: 'Standard C++17 program using <iostream>',
      code: `#include <iostream>

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);
    std::cout << "Hello, AlgoLens C++17!\\n";
    return 0;
}
`,
    },
    {
      id: 'cpp-vector-sort',
      label: 'Vector & Sorting',
      prefix: 'vecsort',
      description: 'std::vector with std::sort',
      code: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> nums = {5, 2, 9, 1, 5, 6};
    std::sort(nums.begin(), nums.end());
    for (size_t i = 0; i < nums.size(); ++i) {
        std::cout << nums[i] << (i + 1 < nums.size() ? " " : "\\n");
    }
    return 0;
}
`,
    },
    {
      id: 'cpp-map-set',
      label: 'Map & Set Containers',
      prefix: 'mapset',
      description: 'std::unordered_map and std::set usage',
      code: `#include <iostream>
#include <set>
#include <unordered_map>

int main() {
    std::unordered_map<int, int> freq;
    std::set<int> unique_vals;
    int arr[] = {3, 1, 4, 1, 5, 9, 2, 6};
    for (int x : arr) {
        freq[x]++;
        unique_vals.insert(x);
    }
    for (int x : unique_vals) {
        std::cout << x << ":" << freq[x] << "\\n";
    }
    return 0;
}
`,
    },
    {
      id: 'cpp-pq',
      label: 'Priority Queue (Min-Heap)',
      prefix: 'pq',
      description: 'std::priority_queue min-heap',
      code: `#include <functional>
#include <iostream>
#include <queue>
#include <vector>

int main() {
    std::priority_queue<int, std::vector<int>, std::greater<int>> minHeap;
    minHeap.push(10);
    minHeap.push(4);
    minHeap.push(7);
    while (!minHeap.empty()) {
        std::cout << minHeap.top() << "\\n";
        minHeap.pop();
    }
    return 0;
}
`,
    },
    {
      id: 'cpp-bsearch',
      label: 'Binary Search',
      prefix: 'bsearch',
      description: 'Iterative binary search on sorted vector',
      code: `int binarySearch(const std::vector<int>& arr, int target) {
    int lo = 0, hi = static_cast<int>(arr.size()) - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
`,
    },
  ],
  java: [
    {
      id: 'java-main',
      label: 'Main.java Template',
      prefix: 'main',
      description: 'TeaVM-compatible public class Main entrypoint',
      code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, AlgoLens Java!");
    }
}
`,
    },
    {
      id: 'java-scanner',
      label: 'Scanner Input',
      prefix: 'scanner',
      description: 'Read integers using java.util.Scanner',
      code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int sum = 0;
        for (int i = 0; i < n && sc.hasNextInt(); i++) {
            sum += sc.nextInt();
        }
        System.out.println(sum);
    }
}
`,
    },
    {
      id: 'java-collections',
      label: 'ArrayList & HashMap',
      prefix: 'collections',
      description: 'Standard Java collections example',
      code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        ArrayList<Integer> list = new ArrayList<>();
        Collections.addAll(list, 5, 2, 8, 1);
        Collections.sort(list);
        HashMap<Integer, Integer> freq = new HashMap<>();
        for (int v : list) {
            freq.put(v, freq.getOrDefault(v, 0) + 1);
        }
        System.out.println(list + " -> " + freq);
    }
}
`,
    },
    {
      id: 'java-queue',
      label: 'Queue (ArrayDeque)',
      prefix: 'queue',
      description: 'FIFO queue using ArrayDeque',
      code: `import java.util.ArrayDeque;
import java.util.Queue;

public class Main {
    public static void main(String[] args) {
        Queue<Integer> q = new ArrayDeque<>();
        q.offer(10);
        q.offer(20);
        while (!q.isEmpty()) {
            System.out.println(q.poll());
        }
    }
}
`,
    },
  ],
  python: [
    {
      id: 'py-input',
      label: 'Stdin Parsing',
      prefix: 'stdin',
      description: 'Parse space-separated integers from input()',
      code: `import sys

data = sys.stdin.read().strip().split()
nums = [int(x) for x in data]
print("Count:", len(nums), "Sum:", sum(nums))
`,
    },
    {
      id: 'py-dict-set',
      label: 'Dictionary & Set',
      prefix: 'dictset',
      description: 'Frequency counter with dict and set',
      code: `nums = [3, 1, 4, 1, 5, 9, 2, 6]
freq = {}
for x in nums:
    freq[x] = freq.get(x, 0) + 1
unique_sorted = sorted(set(nums))
print("Unique:", unique_sorted)
print("Freq:", freq)
`,
    },
    {
      id: 'py-deque',
      label: 'Queue (collections.deque)',
      prefix: 'deque',
      description: 'BFS-ready double-ended queue',
      code: `from collections import deque

q = deque([1, 2, 3])
q.append(4)
while q:
    print(q.popleft())
`,
    },
    {
      id: 'py-recursion',
      label: 'Recursive Binary Search',
      prefix: 'bsearch',
      description: 'Recursive binary search within sandbox depth limit',
      code: `def binary_search(arr, target, lo=0, hi=None):
    if hi is None:
        hi = len(arr) - 1
    if lo > hi:
        return -1
    mid = (lo + hi) // 2
    if arr[mid] == target:
        return mid
    if arr[mid] < target:
        return binary_search(arr, target, mid + 1, hi)
    return binary_search(arr, target, lo, mid - 1)

print(binary_search([1, 3, 5, 7, 9], 7))
`,
    },
  ],
  'js-subset': [
    {
      id: 'js-array-loop',
      label: 'Array Traversal & Sum',
      prefix: 'arrloop',
      description: 'AST-compatible array traversal',
      code: `const arr = INPUT || [4, 2, 7, 1, 9];
let sum = 0;
for (let i = 0; i < arr.length; i++) {
  sum += arr[i];
}
console.log("Sum:", sum);
`,
    },
    {
      id: 'js-bsearch',
      label: 'Binary Search (AST Subset)',
      prefix: 'bsearch',
      description: 'Traceable binary search for Run & Trace',
      code: `const arr = [1, 3, 5, 7, 9, 11, 13];
const target = 7;
let lo = 0;
let hi = arr.length - 1;
let found = -1;

while (lo <= hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (arr[mid] === target) {
    found = mid;
    break;
  } else if (arr[mid] < target) {
    lo = mid + 1;
  } else {
    hi = mid - 1;
  }
}
console.log("Index:", found);
`,
    },
    {
      id: 'js-bubblesort',
      label: 'Bubble Sort (AST Subset)',
      prefix: 'bsort',
      description: 'Traceable bubble sort compatible with AST interpreter',
      code: `const arr = [5, 3, 8, 1, 2];
for (let i = 0; i < arr.length - 1; i++) {
  for (let j = 0; j < arr.length - 1 - i; j++) {
    if (arr[j] > arr[j + 1]) {
      const tmp = arr[j];
      arr[j] = arr[j + 1];
      arr[j + 1] = tmp;
    }
  }
}
console.log("Sorted:", arr);
`,
    },
  ],
};

export function getSnippetsForLanguage(languageId) {
  return STUDIO_SNIPPETS[languageId] || STUDIO_SNIPPETS['js-subset'];
}
