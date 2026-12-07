#include "internal.h"
#include <stdint.h>

const char *algolens_version(void) {
    return ALGOLENS_VERSION_STRING;
}

const char *algolens_status_string(algolens_status_t status) {
    switch (status) {
        case ALGOLENS_OK:
            return "OK";
        case ALGOLENS_ERR_NULL:
            return "Null pointer argument";
        case ALGOLENS_ERR_INVALID_ARG:
            return "Invalid argument";
        case ALGOLENS_ERR_INVALID_DOMAIN:
            return "Input violates algorithm domain preconditions";
        case ALGOLENS_ERR_OVERFLOW:
            return "Integer or size overflow";
        case ALGOLENS_ERR_ALLOC:
            return "Memory allocation failed";
        default:
            return "Unknown error";
    }
}

void *algolens_safe_malloc(size_t count, size_t elem_size) {
    if (count == 0 || elem_size == 0) {
        return NULL;
    }
    if (count > SIZE_MAX / elem_size) {
        return NULL;
    }
    return malloc(count * elem_size);
}

void *algolens_safe_calloc(size_t count, size_t elem_size) {
    if (count == 0 || elem_size == 0) {
        return NULL;
    }
    if (count > SIZE_MAX / elem_size) {
        return NULL;
    }
    return calloc(count, elem_size);
}

void *algolens_safe_realloc(void *ptr, size_t count, size_t elem_size) {
    if (count == 0 || elem_size == 0) {
        return NULL;
    }
    if (count > SIZE_MAX / elem_size) {
        return NULL;
    }
    return realloc(ptr, count * elem_size);
}

algolens_status_t algolens_validate_array_arg(const int *arr, size_t n) {
    if (n > 0 && arr == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    if (n > (size_t)INT_MAX) {
        return ALGOLENS_ERR_OVERFLOW;
    }
    return ALGOLENS_OK;
}

void algolens_int_array_free(algolens_int_array_t *arr) {
    if (arr != NULL) {
        free(arr->data);
        arr->data = NULL;
        arr->len = 0;
    }
}

void algolens_long_array_free(algolens_long_array_t *arr) {
    if (arr != NULL) {
        free(arr->data);
        arr->data = NULL;
        arr->len = 0;
    }
}

void algolens_tuples3_free(algolens_tuples3_t *tuples) {
    if (tuples != NULL) {
        free(tuples->data);
        tuples->data = NULL;
        tuples->len = 0;
        tuples->capacity = 0;
    }
}

void algolens_tuples4_free(algolens_tuples4_t *tuples) {
    if (tuples != NULL) {
        free(tuples->data);
        tuples->data = NULL;
        tuples->len = 0;
        tuples->capacity = 0;
    }
}

#include "algolens/strings.h"

void algolens_string_result_free(algolens_string_result_t *res) {
    if (res != NULL) {
        free(res->data);
        res->data = NULL;
        res->len = 0;
    }
}

void algolens_periodicity_result_free(algolens_periodicity_result_t *res) {
    if (res != NULL) {
        free(res->unit);
        res->unit = NULL;
        res->unit_len = 0;
        res->is_periodic = 0;
        res->period = 0;
        res->repetitions = 0;
    }
}

void algolens_rle_result_free(algolens_rle_result_t *res) {
    if (res != NULL) {
        free(res->runs);
        res->runs = NULL;
        res->count = 0;
    }
}

#include "algolens/data_structures.h"

void algolens_ds_result_free(algolens_ds_result_t *res) {
    if (res != NULL) {
        free(res->values);
        res->values = NULL;
        res->len = 0;
        res->last_value = 0;
        res->last_op_ok = 0;
        res->found = 0;
        res->position = -1;
        res->has_cycle = 0;
        res->cycle_entry = -1;
        res->cycle_length = 0;
    }
}

#include "algolens/trees_hashing.h"

void algolens_th_result_free(algolens_th_result_t *res) {
    if (res != NULL) {
        free(res->values);
        res->values = NULL;
        res->len = 0;
        if (res->words != NULL) {
            for (size_t i = 0; i < res->word_count; ++i) {
                free(res->words[i]);
            }
            free(res->words);
        }
        res->words = NULL;
        res->word_count = 0;
        res->last_value = 0;
        res->last_op_ok = 0;
        res->found = 0;
        res->sum_value = 0;
    }
}
