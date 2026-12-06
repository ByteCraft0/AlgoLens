# AlgoLens C99 Library (`libalgolens.a`)

Standalone portable ISO C99 algorithm library covering all **89** AlgoLens algorithms across Sorting (`25`), Searching (`20`), Two Pointers (`14`), Sliding Windows (`15`), and String Algorithms (`15`).

## Public Headers

- `#include "algolens/algolens.h"` (umbrella header)
- `#include "algolens/common.h"` (`algolens_status_t`, ownership structs, `algolens_*_free()`)
- `#include "algolens/sorting.h"` (25 `algolens_*` sorting functions)
- `#include "algolens/searching.h"` (20 `algolens_*` searching functions)
- `#include "algolens/two_pointers.h"` (14 `algolens_*` two-pointer functions)
- `#include "algolens/sliding_window.h"` (15 `algolens_*` sliding-window functions)
- `#include "algolens/strings.h"` (15 `algolens_*` string functions)

## Build & Test (CMake)

```bash
cmake -S libraries/c -B /tmp/algolens-c-build -DCMAKE_BUILD_TYPE=Release
cmake --build /tmp/algolens-c-build
ctest --test-dir /tmp/algolens-c-build --output-on-failure
```

## Build & Run Without CMake (`gcc` + `ar`)

```bash
mkdir -p /tmp/algolens-c
for f in libraries/c/src/common.c libraries/c/src/*/*.c; do
  gcc -std=c99 -O2 -Wall -Wextra -Werror -pedantic -I libraries/c/include -c "$f" -o "/tmp/algolens-c/$(basename "$f" .c).o"
done
ar rcs /tmp/algolens-c/libalgolens.a /tmp/algolens-c/*.o
gcc -std=c99 -Wall -Wextra -Werror -pedantic -I libraries/c/include libraries/c/examples/basic_usage.c /tmp/algolens-c/libalgolens.a -lm -o /tmp/algolens-c/example
/tmp/algolens-c/example
```

## Phase 02.3 sliding windows

Include `algolens/sliding_window.h` and check the returned status. Free result.items after success. See the [API reference](../../docs/NATIVE_LIBRARY_API_REFERENCE.md).
