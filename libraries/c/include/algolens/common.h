#ifndef ALGOLENS_COMMON_H
#define ALGOLENS_COMMON_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define ALGOLENS_VERSION_MAJOR 3
#define ALGOLENS_VERSION_MINOR 0
#define ALGOLENS_VERSION_PATCH 0
#define ALGOLENS_VERSION_STRING "3.0.0"

typedef enum algolens_status {
    ALGOLENS_OK = 0,
    ALGOLENS_ERR_NULL = 1,
    ALGOLENS_ERR_INVALID_ARG = 2,
    ALGOLENS_ERR_INVALID_DOMAIN = 3,
    ALGOLENS_ERR_OVERFLOW = 4,
    ALGOLENS_ERR_ALLOC = 5
} algolens_status_t;

typedef struct algolens_matrix_coord {
    int found;
    int row;
    int col;
} algolens_matrix_coord_t;

typedef struct algolens_int_array {
    int *data;
    size_t len;
} algolens_int_array_t;

typedef struct algolens_long_array {
    long long *data;
    size_t len;
} algolens_long_array_t;

typedef struct algolens_tuples3 {
    int (*data)[3];
    size_t len;
    size_t capacity;
} algolens_tuples3_t;

typedef struct algolens_tuples4 {
    int (*data)[4];
    size_t len;
    size_t capacity;
} algolens_tuples4_t;

const char *algolens_version(void);
const char *algolens_status_string(algolens_status_t status);

void algolens_int_array_free(algolens_int_array_t *arr);
void algolens_long_array_free(algolens_long_array_t *arr);
void algolens_tuples3_free(algolens_tuples3_t *tuples);
void algolens_tuples4_free(algolens_tuples4_t *tuples);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_COMMON_H */
