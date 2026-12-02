/**
 * @file treeSortAdapter.js
 * Unbalanced Binary Search Tree Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Inserts elements iteratively into an unbalanced BST (duplicates inserted rightward so inorder
 * traversal remains stable) and harvests sorted sequence via inorder traversal in `TreeHeapVisualizer`.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { validateSortingInput } from '../../engine/sortingContract.js';
import { makeRange, parseSortingPayload } from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/tree_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <memory>
#include <vector>

struct Node {
    int val;
    std::unique_ptr<Node> left, right;
    explicit Node(int v) : val(v) {}
};

void inorder(const Node* node, std::vector<int>& out) {
    if (!node) return;
    inorder(node->left.get(), out);
    out.push_back(node->val);
    inorder(node->right.get(), out);
}

void treeSort(std::vector<int>& arr) {
    if (arr.size() <= 1) return;
    std::unique_ptr<Node> root;
    for (int v : arr) {
        if (!root) { root = std::make_unique<Node>(v); continue; }
        Node* curr = root.get();
        while (true) {
            if (v < curr->val) {
                if (!curr->left) { curr->left = std::make_unique<Node>(v); break; }
                curr = curr->left.get();
            } else {
                if (!curr->right) { curr->right = std::make_unique<Node>(v); break; }
                curr = curr->right.get();
            }
        }
    }
    arr.clear();
    inorder(root.get(), arr);
}`;

const JS_SOURCE = `function treeSort(arr) {
    if (arr.length <= 1) return arr;
    let root = null;
    for (const val of arr) {
        const node = { val, left: null, right: null };
        if (!root) { root = node; continue; }
        let curr = root;
        while (true) {
            if (val < curr.val) {
                if (!curr.left) { curr.left = node; break; }
                curr = curr.left;
            } else {
                if (!curr.right) { curr.right = node; break; }
                curr = curr.right;
            }
        }
    }
    let idx = 0;
    (function inorder(node) {
        if (!node) return;
        inorder(node.left);
        arr[idx++] = node.val;
        inorder(node.right);
    })(root);
    return arr;
}`;

const PYTHON_SOURCE = `class Node:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def tree_sort(arr):
    if len(arr) <= 1:
        return arr
    root = None
    for val in arr:
        node = Node(val)
        if root is None:
            root = node
            continue
        curr = root
        while True:
            if val < curr.val:
                if curr.left is None:
                    curr.left = node; break
                curr = curr.left
            else:
                if curr.right is None:
                    curr.right = node; break
                curr = curr.right
    out = []
    def inorder(n):
        if n:
            inorder(n.left); out.append(n.val); inorder(n.right)
    inorder(root)
    arr[:] = out
    return arr`;

const JAVA_SOURCE = `public class TreeSort {
    static class Node {
        int val; Node left, right;
        Node(int v) { val = v; }
    }
    private static int idx;
    private static void inorder(Node node, int[] arr) {
        if (node == null) return;
        inorder(node.left, arr);
        arr[idx++] = node.val;
        inorder(node.right, arr);
    }
    public static void treeSort(int[] arr) {
        if (arr.length <= 1) return;
        Node root = null;
        for (int v : arr) {
            Node fresh = new Node(v);
            if (root == null) { root = fresh; continue; }
            Node curr = root;
            while (true) {
                if (v < curr.val) {
                    if (curr.left == null) { curr.left = fresh; break; }
                    curr = curr.left;
                } else {
                    if (curr.right == null) { curr.right = fresh; break; }
                    curr = curr.right;
                }
            }
        }
        idx = 0;
        inorder(root, arr);
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 70, cpp: 17, javascript: 1, python: 7, java: 13 },
  insertCmp: { c: 34, cpp: 24, javascript: 9, python: 18, java: 21 },
  insertPlace: { c: 36, cpp: 25, javascript: 10, python: 20, java: 22 },
  inorderVisit: { c: 56, cpp: 13, javascript: 22, python: 29, java: 10 },
  complete: { c: 88, cpp: 35, javascript: 25, python: 32, java: 33 },
});

export const treeSortAdapter = {
  id: 'tree-sort',
  name: 'Tree Sort',
  category: 'Sorting',
  categoryTags: [SortingCategoryTag.COMPARISON_BASED, SortingCategoryTag.STABLE],
  dataStructureType: 'array',
  description:
    'Unbalanced Binary Search Tree Sort inserting every key into a BST (duplicates go right for inorder stability) followed by recursive inorder extraction.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    treeHeap: true,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 31,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote:
      'Capped at 31 elements so unbalanced BST depth remains clearly legible in SVG view.',
  },

  presets: [
    { label: 'Default (Balanced-ish)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Sorted (Degenerate Chain)', values: [5, 10, 15, 20, 25, 30] },
    { label: 'Duplicate Stability', values: [4, 2, 4, 1, 2] },
  ],

  validateInput(input) {
    const { array, order } = parseSortingPayload(input);
    const check = validateSortingInput(array, this.inputConstraints);
    if (!check.isValid) return check;
    return order === 'desc'
      ? { isValid: true, sanitizedInput: { array: check.sanitizedInput, order: 'desc' } }
      : { isValid: true, sanitizedInput: check.sanitizedInput };
  },

  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const isDesc = order === 'desc';
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let treeInsertions = 0;
    let treeTraversals = 0;

    const bstNodes = [];
    let rootId = null;

    const makeTreeSnapshot = (activeLabel, extraOpts = {}) =>
      bstNodes.length === 0
        ? null
        : {
            mode: 'bst',
            variant: 'bst',
            rootId,
            activeStepLabel: activeLabel,
            nodes: bstNodes.map((node) => ({
              id: node.id,
              value: node.value,
              tag: node.tag,
              arrayIndex: node.arrayIndex,
              leftId: node.leftId,
              rightId: node.rightId,
              parentId: node.parentId,
              status:
                extraOpts.nodeStatusMap?.get(node.id) || node.status || 'idle',
            })),
            edges: extraOpts.edges || [],
            traversalOrder: extraOpts.traversalOrder ? [...extraOpts.traversalOrder] : [],
          };

    const pushFrame = ({ opType, activeIds = [], modifiedIds = [], finalizedIds = [], explanation, codeLines, treeHeap = null }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalizedIds],
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            treeInsertions,
            treeTraversals,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          treeHeap,
          array: { displayMode: 'bars' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Unbalanced BST Tree Sort (${order} traversal) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Tree Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    // Phase 1: Iterative BST insertion (duplicates go right cleanly so inorder preserves stability)
    for (let i = 0; i < n; i++) {
      reads += 1;
      const val = arr[i];
      const tag = tags[i];
      const newNode = {
        id: `bst-${i}`,
        value: val,
        tag,
        arrayIndex: i,
        leftId: null,
        rightId: null,
        parentId: null,
        status: 'active',
      };

      if (!rootId) {
        rootId = newNode.id;
        bstNodes.push(newNode);
        treeInsertions += 1;
        pushFrame({
          opType: OperationType.INSERT,
          activeIds: [i],
          explanation: `Insert arr[${i}] (${val}${tag}) as BST root.`,
          codeLines: CODE_LINES.insertPlace,
          treeHeap: makeTreeSnapshot(`insert root ${val}${tag}`),
        });
        newNode.status = 'idle';
        continue;
      }

      let curr = bstNodes.find((b) => b.id === rootId);
      while (curr) {
        comparisons += 1;
        const goLeft = isDesc ? val > curr.value : val < curr.value;
        const cmpMap = new Map([[curr.id, 'comparing']]);
        pushFrame({
          opType: OperationType.COMPARE,
          activeIds: [i],
          explanation: `Insert ${val}${tag}: compare against BST node ${curr.value}${curr.tag} → descend ${goLeft ? 'left' : 'right'}.`,
          codeLines: CODE_LINES.insertCmp,
          treeHeap: makeTreeSnapshot(`compare ${val} vs ${curr.value}`, { nodeStatusMap: cmpMap }),
        });

        const nextId = goLeft ? curr.leftId : curr.rightId;
        if (!nextId) {
          newNode.parentId = curr.id;
          if (goLeft) curr.leftId = newNode.id;
          else curr.rightId = newNode.id;
          bstNodes.push(newNode);
          treeInsertions += 1;

          pushFrame({
            opType: OperationType.INSERT,
            activeIds: [i],
            explanation: `Inserted leaf ${val}${tag} as ${goLeft ? 'left' : 'right'} child of ${curr.value}${curr.tag}.`,
            codeLines: CODE_LINES.insertPlace,
            treeHeap: makeTreeSnapshot(`inserted ${val}${tag}`),
          });
          newNode.status = 'idle';
          break;
        }
        curr = bstNodes.find((b) => b.id === nextId);
      }
    }

    // Phase 2: Inorder traversal harvest back into array
    const nodeById = new Map(bstNodes.map((b) => [b.id, b]));
    const harvestedValues = [];
    const harvestedTags = [];
    const displayLabels = [];
    let writeIdx = 0;

    function traverse(nodeId) {
      if (!nodeId) return;
      const node = nodeById.get(nodeId);
      if (!node) return;

      traverse(node.leftId);

      treeTraversals += 1;
      harvestedValues.push(node.value);
      harvestedTags.push(node.tag);
      displayLabels.push(`${node.value}${node.tag}`);
      node.status = 'finalized';

      // Reflect harvested prefix into array cleanly while keeping unharvested suffix
      arr[writeIdx] = node.value;
      tags[writeIdx] = node.tag;
      node.arrayIndex = writeIdx;
      writes += 1;

      pushFrame({
        opType: OperationType.TRAVERSE,
        modifiedIds: [writeIdx],
        finalizedIds: makeRange(0, writeIdx),
        explanation: `Inorder visit #${treeTraversals}: harvest ${node.value}${node.tag} → arr[${writeIdx}].`,
        codeLines: CODE_LINES.inorderVisit,
        treeHeap: makeTreeSnapshot(`inorder visit → [${writeIdx}]`, {
          traversalOrder: displayLabels,
        }),
      });
      writeIdx += 1;

      traverse(node.rightId);
    }

    traverse(rootId);

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Tree Sort Complete (${treeInsertions} inserts, ${treeTraversals} inorder visits): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      treeHeap: makeTreeSnapshot('BST Inorder Complete', { traversalOrder: displayLabels }),
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n^2) (skewed unbalanced BST)',
      worstNote: 'Sorted/reverse-sorted inputs degenerate an unbalanced BST into a linked list of height n',
    },
    space: { auxiliary: 'O(n)' },
    explanation: 'Unbalanced BST achieves O(n log n) expected insertions and O(n) inorder traversal, degrading to O(n²) if height grows to n (unlike self-balancing AVL/Red-Black trees).',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Builds an ordinary unbalanced Binary Search Tree via sequential insertion and reads sorted keys out with recursive inorder traversal.',
    howItWorks: ['Insert keys into unbalanced BST (< left, >= right).', 'Run recursive inorder traversal (Left -> Root -> Right).', 'Write visited keys sequentially back into output array.'],
    invariant: 'Every left descendant < node <= every right descendant (ascending); inorder visits preserve equal-key arrival order.',
    stability: {
      isStable: true,
      explanation: 'Inserting duplicates strictly into the right subtree guarantees earlier equal keys always precede later equal keys during Left -> Node -> Right traversal.',
    },
    pseudocode: `TREE-SORT(A, n)\n  root = NULL\n  for x in A: insert x (< left, >= right)\n  INORDER(root, A)`,
    useCases: ['Incremental online tree indexing where sorted retrieval follows insertion batches.'],
    advantages: ['Online insertions and strictly stable under right-branch tie policy.'],
    limitations: ['Degenerates to O(n²) on already sorted or reverse-sorted inputs without self-balancing rotations.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
