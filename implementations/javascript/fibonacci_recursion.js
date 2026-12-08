export function fibonacciRecursion(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be nonnegative');
  if (n <= 1) return n;
  return fibonacciRecursion(n - 1) + fibonacciRecursion(n - 2);
}
