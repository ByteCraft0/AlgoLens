def fibonacci_recursion(n):
    if n < 0:
        raise ValueError("n must be nonnegative")
    if n <= 1:
        return n
    return fibonacci_recursion(n - 1) + fibonacci_recursion(n - 2)
