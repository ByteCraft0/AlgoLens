/**
 * @file projectTemplates.js
 * Curated project templates for AlgoLens Developer Studio (P07.7).
 * Includes single-file and multi-file templates for all 5 supported languages,
 * strictly respecting each runtime's verified subset.
 */

export const PROJECT_TEMPLATES = [
  {
    id: 'blank-js',
    category: 'Blank Project',
    name: 'Blank JavaScript (AST Subset)',
    language: 'js-subset',
    description: 'Minimal Educational JavaScript project with Run & Trace support.',
    rawInput: '[1, 2, 3]',
    files: [
      {
        name: 'main.js',
        language: 'js-subset',
        content: '// Educational JavaScript (AST Subset)\nconst data = INPUT || [1, 2, 3];\nconsole.log("Data:", data);\n',
      },
    ],
  },
  {
    id: 'blank-python',
    category: 'Blank Project',
    name: 'Blank Python 3.12 Project',
    language: 'python',
    description: 'Minimal Python 3.12 project with multi-file module support.',
    rawInput: 'AlgoLens',
    files: [
      {
        name: 'main.py',
        language: 'python',
        content: 'name = input().strip() or "AlgoLens"\nprint(f"Hello, {name}!")\n',
      },
    ],
  },
  {
    id: 'multifile-c99',
    category: 'Basic Programming',
    name: 'Multi-File C99 Project (Header + Source)',
    language: 'c',
    description: 'Demonstrates multi-file C99 compilation and linking with a local header.',
    rawInput: '5\n4 2 9 1 7',
    files: [
      {
        name: 'main.c',
        language: 'c',
        content: `#include <stdio.h>
#include "math_utils.h"

int main(void) {
    int n = 0;
    if (scanf("%d", &n) != 1) return 0;
    int sum = 0;
    for (int i = 0; i < n; i++) {
        int x = 0;
        scanf("%d", &x);
        sum = add_ints(sum, x);
    }
    printf("Sum = %d\\n", sum);
    return 0;
}
`,
      },
      {
        name: 'math_utils.h',
        language: 'c',
        content: `#ifndef MATH_UTILS_H
#define MATH_UTILS_H

int add_ints(int a, int b);

#endif
`,
      },
      {
        name: 'math_utils.c',
        language: 'c',
        content: `#include "math_utils.h"

int add_ints(int a, int b) {
    return a + b;
}
`,
      },
    ],
  },
  {
    id: 'cpp-stl-sorting',
    category: 'Sorting',
    name: 'C++17 STL Sorting & Binary Search',
    language: 'cpp',
    description: 'C++17 project using std::vector and std::sort (without exceptions).',
    rawInput: '5 4\n8 2 4 1 9',
    files: [
      {
        name: 'main.cpp',
        language: 'cpp',
        content: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    int n = 0, target = 0;
    if (!(std::cin >> n >> target)) return 0;
    std::vector<int> arr(n);
    for (int i = 0; i < n; ++i) std::cin >> arr[i];
    std::sort(arr.begin(), arr.end());
    bool found = std::binary_search(arr.begin(), arr.end(), target);
    for (int i = 0; i < n; ++i) {
        std::cout << arr[i] << (i + 1 < n ? " " : "\\n");
    }
    std::cout << (found ? "FOUND" : "NOT_FOUND") << "\\n";
    return 0;
}
`,
      },
    ],
  },
  {
    id: 'java-multifile',
    category: 'Data Structures',
    name: 'Multi-File Java 17 Project',
    language: 'java',
    description: 'Multi-class Java project compiled locally via OpenJDK javac + TeaVM WasmGC.',
    rawInput: '3 10 20 30',
    files: [
      {
        name: 'Main.java',
        language: 'java',
        content: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        StatsHelper helper = new StatsHelper();
        for (int i = 0; i < n && sc.hasNextInt(); i++) {
            helper.add(sc.nextInt());
        }
        System.out.println("Total=" + helper.getSum() + " Count=" + helper.getCount());
    }
}
`,
      },
      {
        name: 'StatsHelper.java',
        language: 'java',
        content: `public class StatsHelper {
    private int sum = 0;
    private int count = 0;

    public void add(int v) {
        sum += v;
        count++;
    }

    public int getSum() { return sum; }
    public int getCount() { return count; }
}
`,
      },
    ],
  },
  {
    id: 'python-multifile-dp',
    category: 'Dynamic Programming',
    name: 'Python Multi-Module DP Project',
    language: 'python',
    description: 'Separates DP solver into a helper module imported by main.py.',
    rawInput: '10',
    files: [
      {
        name: 'main.py',
        language: 'python',
        content: `from dp_solver import fib_bottom_up

raw = input().strip()
n = int(raw) if raw else 10
print(f"fib({n}) = {fib_bottom_up(n)}")
`,
      },
      {
        name: 'dp_solver.py',
        language: 'python',
        content: `def fib_bottom_up(n: int) -> int:
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b
`,
      },
    ],
  },
  {
    id: 'test-driven-js',
    category: 'Custom Test-Driven Project',
    name: 'Test-Driven Two-Sum (JavaScript)',
    language: 'js-subset',
    description: 'Pre-configured with custom test cases for immediate verification.',
    rawInput: '[2, 7, 11, 15]',
    files: [
      {
        name: 'main.js',
        language: 'js-subset',
        content: `const nums = INPUT || [2, 7, 11, 15];
const target = 9;
let ans = [-1, -1];
for (let i = 0; i < nums.length; i++) {
  for (let j = i + 1; j < nums.length; j++) {
    if (nums[i] + nums[j] === target) {
      ans = [i, j];
      break;
    }
  }
  if (ans[0] !== -1) break;
}
console.log(ans[0], ans[1]);
`,
      },
    ],
    testCases: [
      {
        id: 'tc-twosum-1',
        name: 'Standard pair [2,7,11,15]',
        stdin: '[2, 7, 11, 15]',
        expectedOutput: '0 1',
        comparisonMode: 'trim-trailing',
        selected: true,
      },
      {
        id: 'tc-twosum-2',
        name: 'No matching pair',
        stdin: '[1, 2, 3, 4]',
        expectedOutput: '-1 -1',
        comparisonMode: 'trim-trailing',
        selected: true,
      },
    ],
  },
];

export function getTemplateCategories() {
  return Array.from(new Set(PROJECT_TEMPLATES.map((t) => t.category)));
}
