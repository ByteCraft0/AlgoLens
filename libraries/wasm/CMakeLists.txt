cmake_minimum_required(VERSION 3.16)
project(algolens_wasm VERSION 1.5.0 LANGUAGES C)

set(CMAKE_C_STANDARD 99)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

set(ALGOLENS_C_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/../c")
set(ALGOLENS_IMPL_C "${CMAKE_CURRENT_SOURCE_DIR}/../../implementations/c")

add_library(algolens_wasm_core STATIC
  "${CMAKE_CURRENT_SOURCE_DIR}/src/algolens_wasm.c"
  "${ALGOLENS_C_ROOT}/src/common.c"
  "${ALGOLENS_C_ROOT}/src/sorting/bubble_sort.c"
  "${ALGOLENS_C_ROOT}/src/sorting/merge_sort.c"
  "${ALGOLENS_C_ROOT}/src/searching/linear_search.c"
  "${ALGOLENS_C_ROOT}/src/searching/binary_search_iterative.c"
  "${ALGOLENS_C_ROOT}/src/two_pointers/move_zeroes.c"
  "${ALGOLENS_C_ROOT}/src/two_pointers/pair_with_target_sum.c"
  "${ALGOLENS_C_ROOT}/src/sliding_window/maximum_sum_subarray_k.c"
  "${ALGOLENS_C_ROOT}/src/sliding_window/sliding_window_maximum.c"
  "${ALGOLENS_C_ROOT}/src/strings/knuth_morris_pratt.c"
  "${ALGOLENS_C_ROOT}/src/strings/manachers_algorithm.c"
)

target_include_directories(algolens_wasm_core PUBLIC
  "${CMAKE_CURRENT_SOURCE_DIR}/include"
  "${ALGOLENS_C_ROOT}/include"
  "${ALGOLENS_IMPL_C}"
)

enable_testing()
add_executable(test_wasm_abi tests/test_wasm_abi.c)
target_link_libraries(test_wasm_abi PRIVATE algolens_wasm_core)
add_test(NAME test_wasm_abi COMMAND test_wasm_abi)
