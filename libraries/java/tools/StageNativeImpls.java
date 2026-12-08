import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Single-file JDK 17 build-time staging tool.
 * Copies all 59 canonical default-package Java files from implementations/java/
 * into a temporary build directory with package declarations injected so
 * org.algolens.{sorting,searching,twopointers} facades reuse them directly
 * without maintaining duplicate algorithm bodies in Git.
 */
public class StageNativeImpls {
    private static final Map<String, String> FILE_TO_SUBPKG = new LinkedHashMap<>();

    static {
        String[] sorting = {
            "BubbleSort.java", "SelectionSort.java", "InsertionSort.java", "MergeSort.java",
            "QuickSortLomuto.java", "QuickSortHoare.java", "HeapSort.java", "ShellSort.java",
            "CountingSort.java", "RadixSort.java", "BucketSort.java", "CocktailShakerSort.java",
            "CombSort.java", "GnomeSort.java", "CycleSort.java", "PigeonholeSort.java",
            "EducationalTimSort.java", "IntroSort.java", "ThreeWayQuickSort.java",
            "RandomizedQuickSort.java", "BitonicSort.java", "OddEvenSort.java",
            "PancakeSort.java", "StrandSort.java", "TreeSort.java"
        };
        for (String f : sorting) FILE_TO_SUBPKG.put(f, "sorting");

        String[] searching = {
            "LinearSearch.java", "SentinelLinearSearch.java", "BinarySearchIterative.java",
            "BinarySearchRecursive.java", "JumpSearch.java", "InterpolationSearch.java",
            "ExponentialSearch.java", "FibonacciSearch.java", "TernarySearch.java",
            "UniformBinarySearch.java", "MetaBinarySearch.java", "GallopingSearch.java",
            "IndexedSequentialSearch.java", "FirstOccurrenceSearch.java", "LastOccurrenceSearch.java",
            "LowerBound.java", "UpperBound.java", "RotatedArraySearch.java",
            "NearlySortedArraySearch.java", "SortedMatrixSearch.java"
        };
        for (String f : searching) FILE_TO_SUBPKG.put(f, "searching");

        String[] windows = {
            "MaximumSumSubarrayK.java",
            "MaximumAverageSubarray.java",
            "FirstNegativeInWindow.java",
            "CountDistinctInWindow.java",
            "SlidingWindowMaximum.java",
            "SlidingWindowMinimum.java",
            "MinimumSizeSubarraySum.java",
            "MaximumConsecutiveOnesIii.java",
            "FruitIntoBaskets.java",
            "LongestSubstringWithoutRepeating.java",
            "LongestSubstringKDistinct.java",
            "MinimumWindowSubstring.java",
            "LongestRepeatingCharacterReplacement.java",
            "PermutationInString.java",
            "FindAllAnagrams.java"
        };
        for (String file : windows) FILE_TO_SUBPKG.put(file, "slidingwindow");

        String[] twopointers = {
            "PairWithTargetSum.java", "ContainerWithMostWater.java", "TrappingRainWater.java",
            "ReverseArray.java", "SortedSquares.java", "RemoveDuplicatesSortedArray.java",
            "RemoveElement.java", "MoveZeroes.java", "MergeTwoSortedArrays.java",
            "IntersectionSortedArrays.java", "ThreeSum.java", "FourSum.java",
            "DutchNationalFlag.java", "PartitionArray.java"
        };
        for (String f : twopointers) FILE_TO_SUBPKG.put(f, "twopointers");

        String[] strings = {
            "NaivePatternMatching.java", "KnuthMorrisPratt.java", "RabinKarp.java",
            "ZAlgorithm.java", "BoyerMoore.java", "Horspool.java",
            "FiniteAutomatonPatternMatching.java", "ManachersAlgorithm.java",
            "LongestCommonPrefix.java", "LongestPalindromicSubstring.java",
            "StringRotation.java", "StringPeriodicity.java",
            "RunLengthEncoding.java", "StringAnagramChecking.java",
            "IsomorphicStrings.java"
        };
        for (String f : strings) FILE_TO_SUBPKG.put(f, "strings");

        String[] datastructures = {
            "SinglyLinkedListTraversal.java", "SinglyLinkedListInsertBeginning.java",
            "SinglyLinkedListInsertEnd.java", "SinglyLinkedListInsertPosition.java",
            "SinglyLinkedListDeletion.java", "SinglyLinkedListSearching.java",
            "DoublyLinkedListInsertion.java", "DoublyLinkedListDeletion.java",
            "DoublyLinkedListTraversal.java", "DoublyLinkedListReversal.java",
            "CircularLinkedListInsertion.java", "CircularLinkedListDeletion.java",
            "CircularLinkedListTraversal.java", "ArrayStack.java", "LinkedStack.java",
            "BalancedParentheses.java", "PostfixEvaluation.java", "ArrayQueue.java",
            "LinkedQueue.java", "CircularQueue.java", "QueueUsingStacks.java",
            "ArrayDequeDS.java", "LinkedDeque.java", "FloydCycleDetection.java",
            "SinglyLinkedListReversal.java"
        };
        for (String f : datastructures) FILE_TO_SUBPKG.put(f, "datastructures");

        String[] treeshashing = {
            "BinaryTreePreorder.java", "BinaryTreeInorder.java", "BinaryTreePostorder.java",
            "BinaryTreeLevelOrder.java", "BinaryTreeHeight.java", "BinaryTreeDiameter.java",
            "BstInsertion.java", "BstDeletion.java", "BstSearching.java", "BstValidation.java",
            "AvlTreeInsertion.java", "AvlTreeDeletion.java", "RedBlackTreeInsertion.java",
            "MinHeap.java", "MaxHeap.java", "PriorityQueueDS.java",
            "TrieInsertion.java", "TrieSearching.java", "TriePrefixMatching.java",
            "SegmentTree.java", "FenwickTree.java",
            "HashSeparateChaining.java", "HashLinearProbing.java",
            "HashQuadraticProbing.java", "HashDoubleHashing.java"
        };
        for (String f : treeshashing) FILE_TO_SUBPKG.put(f, "treeshashing");

        String[] graphs = {
            "GraphBfs.java", "GraphDfs.java", "ConnectedComponents.java",
            "BipartiteGraphChecking.java", "UndirectedCycleDetection.java",
            "DirectedCycleDetection.java", "TopologicalSortKahn.java",
            "TopologicalSortDfs.java", "UnweightedShortestPath.java",
            "Dijkstra.java", "BellmanFord.java", "FloydWarshall.java",
            "DagShortestPath.java", "Prim.java", "Kruskal.java",
            "Kosaraju.java", "TarjanScc.java", "GraphBridges.java",
            "ArticulationPoints.java", "DisjointSetUnion.java"
        };
        for (String f : graphs) FILE_TO_SUBPKG.put(f, "graphs");

        String[] advanced = {
            "FibonacciRecursion.java", "TowerOfHanoi.java", "RecursiveSubsets.java",
            "NQueens.java", "SudokuSolver.java", "RatInAMaze.java",
            "Permutations.java", "CombinationSum.java", "WordSearch.java",
            "ActivitySelection.java", "FractionalKnapsack.java", "JobSequencing.java",
            "HuffmanCoding.java", "JumpGame.java", "MinimumPlatforms.java",
            "FibonacciDp.java", "ZeroOneKnapsack.java", "LongestCommonSubsequence.java",
            "LongestIncreasingSubsequence.java", "EditDistance.java",
            "CoinChangeMinimum.java", "CoinChangeCount.java",
            "MatrixChainMultiplication.java", "RodCutting.java", "SubsetSum.java"
        };
        for (String f : advanced) FILE_TO_SUBPKG.put(f, "advanced");
    }

    public static void main(String[] args) throws IOException {
        if (args.length != 2) {
            System.err.println("Usage: java StageNativeImpls.java <implementations-java-dir> <staging-src-dir>");
            System.exit(1);
        }
        Path implDir = Paths.get(args[0]);
        Path stageDir = Paths.get(args[1]);
        int count = 0;

        for (Map.Entry<String, String> entry : FILE_TO_SUBPKG.entrySet()) {
            Path src = implDir.resolve(entry.getKey());
            if (!Files.isRegularFile(src)) {
                throw new IOException("Missing native Java file: " + src);
            }
            String subPkg = entry.getValue();
            String content = Files.readString(src, StandardCharsets.UTF_8);
            String withPkg = "package org.algolens.internal." + subPkg + ";\n\n" + content;
            Path outDir = stageDir.resolve("org").resolve("algolens").resolve("internal").resolve(subPkg);
            Files.createDirectories(outDir);
            Files.writeString(outDir.resolve(entry.getKey()), withPkg, StandardCharsets.UTF_8);
            count++;
        }
        System.out.println("Staged " + count + " Java implementations into " + stageDir);
    }
}
