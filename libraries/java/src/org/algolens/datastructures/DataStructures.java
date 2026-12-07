package org.algolens.datastructures;

import org.algolens.internal.datastructures.*;

/**
 * Public facade for all 25 Phase 03 Data Structure curriculum APIs.
 */
public final class DataStructures {
    private DataStructures() {}

    public static int[] singlyLinkedListTraversal(int[] initial) {
        return SinglyLinkedListTraversal.singlyLinkedListTraversal(initial);
    }

    public static int[] singlyLinkedListInsertBeginning(int[] initial, int[] opKinds, int[] opValues) {
        return SinglyLinkedListInsertBeginning.singlyLinkedListInsertBeginning(initial, opKinds, opValues);
    }

    public static int[] singlyLinkedListInsertEnd(int[] initial, int[] opKinds, int[] opValues) {
        return SinglyLinkedListInsertEnd.singlyLinkedListInsertEnd(initial, opKinds, opValues);
    }

    public static int[] singlyLinkedListInsertPosition(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        return SinglyLinkedListInsertPosition.singlyLinkedListInsertPosition(initial, opKinds, opValues, opPositions);
    }

    public static int[] singlyLinkedListDeletion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        return SinglyLinkedListDeletion.singlyLinkedListDeletion(initial, opKinds, opValues, opPositions);
    }

    public static int[] singlyLinkedListSearching(int[] initial, int target) {
        return SinglyLinkedListSearching.singlyLinkedListSearching(initial, target);
    }

    public static int[] doublyLinkedListInsertion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        return DoublyLinkedListInsertion.doublyLinkedListInsertion(initial, opKinds, opValues, opPositions);
    }

    public static int[] doublyLinkedListDeletion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        return DoublyLinkedListDeletion.doublyLinkedListDeletion(initial, opKinds, opValues, opPositions);
    }

    public static int[] doublyLinkedListTraversal(int[] initial, boolean backward) {
        return DoublyLinkedListTraversal.doublyLinkedListTraversal(initial, backward);
    }

    public static int[] doublyLinkedListReversal(int[] initial) {
        return DoublyLinkedListReversal.doublyLinkedListReversal(initial);
    }

    public static int[] circularLinkedListInsertion(int[] initial, int[] opKinds, int[] opValues, int[] opPositions) {
        return CircularLinkedListInsertion.circularLinkedListInsertion(initial, opKinds, opValues, opPositions);
    }

    public static int[] circularLinkedListDeletion(int[] initial, int[] opKinds, int[] opPositions) {
        return CircularLinkedListDeletion.circularLinkedListDeletion(initial, opKinds, opPositions);
    }

    public static int[] circularLinkedListTraversal(int[] initial) {
        return CircularLinkedListTraversal.circularLinkedListTraversal(initial);
    }

    public static int[] arrayStack(int capacity, int[] opKinds, int[] opValues) {
        return ArrayStack.arrayStack(capacity, opKinds, opValues);
    }

    public static int[] linkedStack(int[] opKinds, int[] opValues) {
        return LinkedStack.linkedStack(opKinds, opValues);
    }

    public static boolean balancedParentheses(String expr) {
        return BalancedParentheses.balancedParentheses(expr);
    }

    public static int postfixEvaluation(String expr) {
        return PostfixEvaluation.postfixEvaluation(expr);
    }

    public static int[] arrayQueue(int capacity, int[] opKinds, int[] opValues) {
        return ArrayQueue.arrayQueue(capacity, opKinds, opValues);
    }

    public static int[] linkedQueue(int[] opKinds, int[] opValues) {
        return LinkedQueue.linkedQueue(opKinds, opValues);
    }

    public static int[] circularQueue(int capacity, int[] opKinds, int[] opValues) {
        return CircularQueue.circularQueue(capacity, opKinds, opValues);
    }

    public static int[] queueUsingStacks(int[] opKinds, int[] opValues) {
        return QueueUsingStacks.queueUsingStacks(opKinds, opValues);
    }

    public static int[] arrayDeque(int capacity, int[] opKinds, int[] opValues) {
        return ArrayDequeDS.arrayDeque(capacity, opKinds, opValues);
    }

    public static int[] linkedDeque(int[] opKinds, int[] opValues) {
        return LinkedDeque.linkedDeque(opKinds, opValues);
    }

    public static int[] floydCycleDetection(int[] values, int cycleEntryIndex) {
        return FloydCycleDetection.floydCycleDetection(values, cycleEntryIndex);
    }

    public static int[] singlyLinkedListReversal(int[] initial) {
        return SinglyLinkedListReversal.singlyLinkedListReversal(initial);
    }
}
