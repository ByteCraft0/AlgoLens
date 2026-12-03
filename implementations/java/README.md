# Java 17 Algorithm Implementations (`implementations/java/`)

Contains **59 standalone Java 17 implementations** (`25` sorting + `20` searching + `14` two-pointer algorithms). Every file declares a `public class` whose name matches its filename (`<ClassName>.java`) and includes all required `java.util.*` imports.

## Guidelines
- Target modern Java (Java 17+ LTS).
- Match `public class <ClassName>` strictly to `<ClassName>.java`.
- Provide testable static methods, null/empty guards, and `long` arithmetic where overflow could occur.

## Notable Class Names
Most class names are direct PascalCase conversions of the algorithm ID; two educational curriculum names match their domain class names:
- `tim-sort` → `EducationalTimSort.java` (`public class EducationalTimSort`)
- `block-search` → `IndexedSequentialSearch.java` (`public class IndexedSequentialSearch`)

## Compilation & Verification (JDK 17+)

Compile all 59 Java classes into a temporary output directory:

```bash
mkdir -p /tmp/algolens_java_out
javac -d /tmp/algolens_java_out implementations/java/*.java
```

Execute any class that includes `public static void main(String[] args)` (`SelectionSort`, `InsertionSort`, `MergeSort`, `QuickSortLomuto`, `QuickSortHoare`) or invoke static methods from a test harness:

```bash
java -cp /tmp/algolens_java_out SelectionSort
```

Run automated verification (automatically compiles all 59 files when `javac` is installed on the host):

```bash
node scripts/verify-algorithms.mjs
```

## Notes
- On hosts without a JDK (`javac NOT_FOUND`), `verify-algorithms.mjs` validates all 59 class-to-filename contracts statically and explicitly reports Java compilation/execution as `UNAVAILABLE` (never falsely reported as passed).
