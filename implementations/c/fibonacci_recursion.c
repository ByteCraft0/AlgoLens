#include <stdint.h>

int64_t fibonacci_recursion(int n) {
    if (n < 0 || n > 40) return -1;
    if (n <= 1) return n;
    return fibonacci_recursion(n - 1) + fibonacci_recursion(n - 2);
}
