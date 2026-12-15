/**
 * @file examples.js
 * 12 validated executable examples for the P07 Educational JavaScript Subset.
 * Kept separate from canonical 5-language curriculum implementations.
 */

export const CODE_STUDIO_EXAMPLES = Object.freeze([
  {
    id: 'linear-search',
    title: 'Linear Search',
    category: 'Searching',
    rawInput: '[14, 7, 23, 9, 42, 18]',
    source: `function linearSearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) {
      return i;
    }
  }
  return -1;
}

const data = INPUT || [14, 7, 23, 9, 42, 18];
const target = 42;
const idx = linearSearch(data, target);
console.log("Target", target, "found at index:", idx);`,
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    category: 'Searching',
    rawInput: '[3, 8, 12, 19, 27, 34, 51]',
    source: `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    let mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
      return mid;
    }
    if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}

const sorted = INPUT || [3, 8, 12, 19, 27, 34, 51];
const found = binarySearch(sorted, 27);
console.log("Binary search result:", found);`,
  },
  {
    id: 'bubble-sort',
    title: 'Bubble Sort',
    category: 'Sorting',
    rawInput: '[29, 10, 14, 37, 13]',
    source: `function bubbleSort(arr) {
  let n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        let tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        swapped = true;
      }
    }
    if (!swapped) {
      break;
    }
  }
  return arr;
}

const nums = INPUT || [29, 10, 14, 37, 13];
bubbleSort(nums);
console.log("Sorted:", nums);`,
  },
  {
    id: 'insertion-sort',
    title: 'Insertion Sort',
    category: 'Sorting',
    rawInput: '[12, 11, 13, 5, 6]',
    source: `function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    let key = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j = j - 1;
    }
    arr[j + 1] = key;
  }
  return arr;
}

const arr = INPUT || [12, 11, 13, 5, 6];
insertionSort(arr);
console.log("Sorted:", arr);`,
  },
  {
    id: 'array-sum',
    title: 'Array Summation',
    category: 'Arrays',
    rawInput: '[4, 8, 15, 16, 23, 42]',
    source: `function sumArray(arr) {
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    total += arr[i];
  }
  return total;
}

const values = INPUT || [4, 8, 15, 16, 23, 42];
const result = sumArray(values);
console.log("Sum:", result);`,
  },
  {
    id: 'array-reversal',
    title: 'Array Reversal (In-Place)',
    category: 'Two Pointers',
    rawInput: '[1, 2, 3, 4, 5, 6]',
    source: `function reverseInPlace(arr) {
  let left = 0;
  let right = arr.length - 1;
  while (left < right) {
    let temp = arr[left];
    arr[left] = arr[right];
    arr[right] = temp;
    left++;
    right--;
  }
  return arr;
}

const items = INPUT || [1, 2, 3, 4, 5, 6];
reverseInPlace(items);
console.log("Reversed:", items);`,
  },
  {
    id: 'max-element',
    title: 'Maximum Element',
    category: 'Arrays',
    rawInput: '[17, 4, 92, 31, 58]',
    source: `function findMax(arr) {
  if (arr.length === 0) {
    return null;
  }
  let best = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] > best) {
      best = arr[i];
    }
  }
  return best;
}

const nums = INPUT || [17, 4, 92, 31, 58];
console.log("Max value:", findMax(nums));`,
  },
  {
    id: 'frequency-counting',
    title: 'Frequency Counting (Bounded Buckets)',
    category: 'Arrays',
    rawInput: '[1, 2, 2, 3, 1, 2, 4, 3]',
    source: `function countFrequencies(arr, maxBucket) {
  let freq = [];
  for (let b = 0; b <= maxBucket; b++) {
    freq.push(0);
  }
  for (let i = 0; i < arr.length; i++) {
    let v = arr[i];
    if (v >= 0 && v <= maxBucket) {
      freq[v] = freq[v] + 1;
    }
  }
  return freq;
}

const sample = INPUT || [1, 2, 2, 3, 1, 2, 4, 3];
const counts = countFrequencies(sample, 5);
console.log("Buckets 0..5:", counts);`,
  },
  {
    id: 'factorial',
    title: 'Recursive Factorial',
    category: 'Recursion',
    rawInput: '6',
    source: `function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}

const n = INPUT || 6;
const ans = factorial(n);
console.log("factorial(" + n + ") =", ans);`,
  },
  {
    id: 'fibonacci-recursive',
    title: 'Recursive Fibonacci (Bounded)',
    category: 'Recursion',
    rawInput: '6',
    source: `function fib(n) {
  if (n <= 1) {
    return n;
  }
  return fib(n - 1) + fib(n - 2);
}

const n = INPUT || 6;
const res = fib(n);
console.log("fib(" + n + ") =", res);`,
  },
  {
    id: 'euclidean-gcd',
    title: 'Euclidean GCD',
    category: 'Math',
    rawInput: '',
    source: `function gcd(a, b) {
  while (b !== 0) {
    let rem = a % b;
    a = b;
    b = rem;
  }
  return a;
}

const result = gcd(48, 18);
console.log("gcd(48, 18) =", result);`,
  },
  {
    id: 'two-pointer-pair',
    title: 'Two-Pointer Pair Search',
    category: 'Two Pointers',
    rawInput: '[2, 5, 7, 11, 15]',
    source: `function hasPairWithSum(sortedArr, target) {
  let left = 0;
  let right = sortedArr.length - 1;
  while (left < right) {
    let sum = sortedArr[left] + sortedArr[right];
    if (sum === target) {
      return [left, right];
    }
    if (sum < target) {
      left++;
    } else {
      right--;
    }
  }
  return [-1, -1];
}

const arr = INPUT || [2, 5, 7, 11, 15];
const pair = hasPairWithSum(arr, 18);
console.log("Pair indices:", pair);`,
  },
]);
