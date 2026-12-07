#include "../../libraries/c/include/algolens/data_structures.h"
#include <ctype.h>
#include <limits.h>
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_postfix_evaluation(const char *expr, size_t len, int *out_result) {
    if (!out_result || (len > 0 && !expr)) return ALGOLENS_ERR_NULL;
    *out_result = 0;
    if (len == 0) return ALGOLENS_ERR_INVALID_ARG;

    long long *stack = (long long *)malloc(len * sizeof(long long));
    if (!stack) return ALGOLENS_ERR_ALLOC;
    size_t top = 0;

    size_t i = 0;
    while (i < len) {
        while (i < len && isspace((unsigned char)expr[i])) i++;
        if (i >= len) break;

        size_t start = i;
        while (i < len && !isspace((unsigned char)expr[i])) i++;
        size_t tok_len = i - start;

        if (tok_len == 1 && (expr[start] == '+' || expr[start] == '-' || expr[start] == '*' || expr[start] == '/')) {
            if (top < 2) { free(stack); return ALGOLENS_ERR_INVALID_ARG; }
            long long right = stack[--top];
            long long left = stack[--top];
            long long res = 0;
            char op = expr[start];
            if (op == '+') res = left + right;
            else if (op == '-') res = left - right;
            else if (op == '*') res = left * right;
            else {
                if (right == 0) { free(stack); return ALGOLENS_ERR_INVALID_DOMAIN; }
                if (left == (long long)INT_MIN && right == -1LL) { free(stack); return ALGOLENS_ERR_OVERFLOW; }
                res = left / right;
            }
            if (res < (long long)INT_MIN || res > (long long)INT_MAX) {
                free(stack);
                return ALGOLENS_ERR_OVERFLOW;
            }
            stack[top++] = res;
        } else {
            size_t j = start;
            int neg = 0;
            if (expr[j] == '-') { neg = 1; j++; }
            if (j >= i) { free(stack); return ALGOLENS_ERR_INVALID_ARG; }
            long long val = 0;
            for (; j < i; ++j) {
                if (!isdigit((unsigned char)expr[j])) { free(stack); return ALGOLENS_ERR_INVALID_ARG; }
                val = val * 10 + (expr[j] - '0');
                if ((!neg && val > (long long)INT_MAX) || (neg && -val < (long long)INT_MIN)) {
                    free(stack);
                    return ALGOLENS_ERR_OVERFLOW;
                }
            }
            stack[top++] = neg ? -val : val;
        }
    }

    if (top != 1) { free(stack); return ALGOLENS_ERR_INVALID_ARG; }
    *out_result = (int)stack[0];
    free(stack);
    return ALGOLENS_OK;
}
