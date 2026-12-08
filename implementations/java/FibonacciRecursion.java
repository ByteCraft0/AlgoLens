public class FibonacciRecursion {
    public static long fib(int n) {
        if (n < 0) throw new IllegalArgumentException("n must be nonnegative");
        if (n <= 1) return n;
        return fib(n - 1) + fib(n - 2);
    }
}
