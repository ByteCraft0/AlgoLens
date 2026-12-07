package org.algolens.treeshashing;

import org.algolens.internal.treeshashing.*;

/**
 * Public facade for all 25 Phase 04 Trees & Hashing curriculum APIs.
 */
public final class TreesAndHashing {
    private TreesAndHashing() {}

    public static int[] binaryTreePreorder(int[] tokens, boolean[] isNull) {
        return BinaryTreePreorder.binaryTreePreorder(tokens, isNull);
    }

    public static int[] binaryTreeInorder(int[] tokens, boolean[] isNull) {
        return BinaryTreeInorder.binaryTreeInorder(tokens, isNull);
    }

    public static int[] binaryTreePostorder(int[] tokens, boolean[] isNull) {
        return BinaryTreePostorder.binaryTreePostorder(tokens, isNull);
    }

    public static int[] binaryTreeLevelOrder(int[] tokens, boolean[] isNull) {
        return BinaryTreeLevelOrder.binaryTreeLevelOrder(tokens, isNull);
    }

    public static int binaryTreeHeight(int[] tokens, boolean[] isNull) {
        return BinaryTreeHeight.binaryTreeHeight(tokens, isNull);
    }

    public static int binaryTreeDiameter(int[] tokens, boolean[] isNull) {
        return BinaryTreeDiameter.binaryTreeDiameter(tokens, isNull);
    }

    public static int[] bstInsertion(int[] initial, int[] opKinds, int[] opValues) {
        return BstInsertion.bstInsertion(initial, opKinds, opValues);
    }

    public static int[] bstDeletion(int[] initial, int[] opKinds, int[] opValues) {
        return BstDeletion.bstDeletion(initial, opKinds, opValues);
    }

    public static boolean bstSearching(int[] initial, int target) {
        return BstSearching.bstSearching(initial, target);
    }

    public static boolean bstValidation(int[] tokens, boolean[] isNull) {
        return BstValidation.bstValidation(tokens, isNull);
    }

    public static int[] avlTreeInsertion(int[] initial, int[] opKinds, int[] opValues) {
        return AvlTreeInsertion.avlTreeInsertion(initial, opKinds, opValues);
    }

    public static int[] avlTreeDeletion(int[] initial, int[] opKinds, int[] opValues) {
        return AvlTreeDeletion.avlTreeDeletion(initial, opKinds, opValues);
    }

    public static int[] redBlackTreeInsertion(int[] initial, int[] opKinds, int[] opValues) {
        return RedBlackTreeInsertion.redBlackTreeInsertion(initial, opKinds, opValues);
    }

    public static int[] minHeap(int[] initial, int[] opKinds, int[] opValues) {
        return MinHeap.minHeap(initial, opKinds, opValues);
    }

    public static int[] maxHeap(int[] initial, int[] opKinds, int[] opValues) {
        return MaxHeap.maxHeap(initial, opKinds, opValues);
    }

    public static int[] priorityQueue(int[] opKinds, int[] opValues, int[] opPriorities) {
        return PriorityQueueDS.priorityQueue(opKinds, opValues, opPriorities);
    }

    public static int trieInsertion(String[] words) {
        return TrieInsertion.trieInsertion(words);
    }

    public static boolean trieSearching(String[] words, String query) {
        return TrieSearching.trieSearching(words, query);
    }

    public static String[] triePrefixMatching(String[] words, String prefix) {
        return TriePrefixMatching.triePrefixMatching(words, prefix);
    }

    public static long[] segmentTree(int[] initial, int[] opKinds, int[] opArg1, int[] opArg2) {
        return SegmentTree.segmentTree(initial, opKinds, opArg1, opArg2);
    }

    public static long[] fenwickTree(int[] initial, int[] opKinds, int[] opArg1, int[] opArg2) {
        return FenwickTree.fenwickTree(initial, opKinds, opArg1, opArg2);
    }

    public static int[] hashSeparateChaining(int capacity, int[] opKinds, int[] opKeys) {
        return HashSeparateChaining.hashSeparateChaining(capacity, opKinds, opKeys);
    }

    public static int[] hashLinearProbing(int capacity, int[] opKinds, int[] opKeys) {
        return HashLinearProbing.hashLinearProbing(capacity, opKinds, opKeys);
    }

    public static int[] hashQuadraticProbing(int capacity, int[] opKinds, int[] opKeys) {
        return HashQuadraticProbing.hashQuadraticProbing(capacity, opKinds, opKeys);
    }

    public static int[] hashDoubleHashing(int capacity, int[] opKinds, int[] opKeys) {
        return HashDoubleHashing.hashDoubleHashing(capacity, opKinds, opKeys);
    }
}
