# AlgoLens C++17 Library (`libalgolens_cpp.a`)

Standalone ISO C++17 algorithm library covering all **89** AlgoLens algorithms organized into:
- `algolens::sorting` (`25` algorithms)
- `algolens::searching` (`20` algorithms)
- `algolens::two_pointers` (`14` algorithms)
- `algolens::sliding_window` (`15` algorithms)
- `algolens::strings` (`15` algorithms)

## Headers

- `#include "algolens/algolens.hpp"`
- `#include "algolens/sorting.hpp"`
- `#include "algolens/searching.hpp"`
- `#include "algolens/two_pointers.hpp"`
- `#include "algolens/sliding_window.hpp"`
- `#include "algolens/strings.hpp"`

## Build & Test (CMake)

```bash
cmake -S libraries/cpp -B /tmp/algolens-cpp-build -DCMAKE_BUILD_TYPE=Release
cmake --build /tmp/algolens-cpp-build
ctest --test-dir /tmp/algolens-cpp-build --output-on-failure
```

## Build Without CMake (`g++` + `ar`)

```bash
mkdir -p /tmp/algolens-cpp
for f in libraries/cpp/src/*/*.cpp; do
  g++ -std=c++17 -O2 -Wall -Wextra -Werror -pedantic -I libraries/cpp/include -c "$f" -o "/tmp/algolens-cpp/$(basename "$f" .cpp).o"
done
ar rcs /tmp/algolens-cpp/libalgolens_cpp.a /tmp/algolens-cpp/*.o
g++ -std=c++17 -Wall -Wextra -Werror -pedantic -I libraries/cpp/include libraries/cpp/examples/basic_usage.cpp /tmp/algolens-cpp/libalgolens_cpp.a -o /tmp/algolens-cpp/example
/tmp/algolens-cpp/example
```

## Phase 02.3 sliding windows

Include `algolens/sliding_window.hpp` and use `algolens::sliding_window`. See the [API reference](../../docs/NATIVE_LIBRARY_API_REFERENCE.md).
