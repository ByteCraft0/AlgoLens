#include "../../libraries/c/include/algolens/data_structures.h"
#include <stdlib.h>
#include <string.h>

algolens_status_t algolens_balanced_parentheses(const char *expr, size_t len, int *out_valid) {
    if (!out_valid || (len > 0 && !expr)) return ALGOLENS_ERR_NULL;
    *out_valid = 0;
    if (len == 0) {
        *out_valid = 1;
        return ALGOLENS_OK;
    }

    char *stack = (char *)malloc(len * sizeof(char));
    if (!stack) return ALGOLENS_ERR_ALLOC;
    size_t top = 0;

    for (size_t i = 0; i < len; ++i) {
        char ch = expr[i];
        if (ch == '(' || ch == '[' || ch == '{') {
            stack[top++] = ch;
        } else if (ch == ')' || ch == ']' || ch == '}') {
            if (top == 0) {
                free(stack);
                *out_valid = 0;
                return ALGOLENS_OK;
            }
            char open = stack[--top];
            if ((ch == ')' && open != '(') ||
                (ch == ']' && open != '[') ||
                (ch == '}' && open != '{')) {
                free(stack);
                *out_valid = 0;
                return ALGOLENS_OK;
            }
        }
    }

    *out_valid = (top == 0) ? 1 : 0;
    free(stack);
    return ALGOLENS_OK;
}
