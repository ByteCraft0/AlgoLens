#include <cstdint>
#include <stdexcept>

std::int64_t fibonacciRecursion(int n) {
    if (n < 0 || n > 40) throw std::invalid_argument("n out of recursive bounds");
    if (n <= 1) return n;
    return fibonacciRecursion(n - 1) + fibonacciRecursion(n - 2);
}
