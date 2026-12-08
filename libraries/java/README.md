# AlgoLens Java 17 Library (`org.algolens`)

Standalone JDK 17 library exposing all **89** AlgoLens algorithms under:
- `org.algolens.sorting.SortingAlgorithms` (`25` algorithms)
- `org.algolens.searching.SearchingAlgorithms` (`20` algorithms)
- `org.algolens.twopointers.TwoPointerAlgorithms` (`14` algorithms)
- `org.algolens.slidingwindow.SlidingWindowAlgorithms` (`15` algorithms)
- `org.algolens.strings.StringAlgorithms` (`15` algorithms)
- `org.algolens.contracts.*` (`AlgoLensException`, `MatrixCoord`, `PairResult`, `Validation`)

## Reproducible JDK 17 Build, Test & JAR Workflow

```bash
mkdir -p /tmp/algolens-java/stage /tmp/algolens-java/classes
java libraries/java/tools/StageNativeImpls.java implementations/java /tmp/algolens-java/stage
find /tmp/algolens-java/stage libraries/java/src -name "*.java" > /tmp/algolens-java/sources.txt
javac --release 17 -d /tmp/algolens-java/classes @/tmp/algolens-java/sources.txt
jar --create --file /tmp/algolens-java/algolens-5.0.0.jar -C /tmp/algolens-java/classes .

# Run standalone Java tests & example
javac --release 17 -cp /tmp/algolens-java/algolens-5.0.0.jar -d /tmp/algolens-java/test-classes \
  libraries/java/tests/AlgoLensLibraryTest.java \
  libraries/java/examples/BasicUsage.java \
  libraries/java/benchmarks/JavaBenchmark.java
java -cp /tmp/algolens-java/algolens-5.0.0.jar:/tmp/algolens-java/test-classes org.algolens.tests.AlgoLensLibraryTest
java -cp /tmp/algolens-java/algolens-5.0.0.jar:/tmp/algolens-java/test-classes org.algolens.examples.BasicUsage
```

## Phase 02.3 sliding windows

Import `org.algolens.slidingwindow.SlidingWindowAlgorithms` from the built JAR. See the [API reference](../../docs/NATIVE_LIBRARY_API_REFERENCE.md).
