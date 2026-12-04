import {
  AlgoLensError,
  binarySearchIterative,
  lowerBound,
  mergeSort,
  radixSort,
  removeDuplicatesSortedArray,
  threeSum,
} from '../src/index.js';

const arr = [38, 27, 43, 3, 9, 82, 10];
mergeSort(arr);
console.log('Sorted:', arr);

const idx = binarySearchIterative(arr, 27);
const lb = lowerBound(arr, 28);
console.log(`binarySearchIterative(27)=${idx}, lowerBound(28)=${lb}`);

const comp = [1, 1, 2, 2, 5, 5, 9];
const k = removeDuplicatesSortedArray(comp);
const triplets = threeSum([-1, 0, 1, 2, -1, -4], 0);
console.log('compacted=', comp.slice(0, k), 'threeSum=', triplets);

try {
  radixSort([5, -1, 2]);
} catch (err) {
  if (err instanceof AlgoLensError) {
    console.log(`Caught expected error [${err.code}]: ${err.message}`);
  }
}
