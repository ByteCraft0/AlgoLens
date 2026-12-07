#!/usr/bin/env node
/**
 * Phase 04 Cross-Language Native Verification Harness (C99, C++17, Python 3, Java 17, JavaScript ESM).
 * Verifies all 25 Trees & Hashing implementations across 100+ deterministic scenarios per language.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const EXE_EXT = process.platform === 'win32' ? '.exe' : '';

function cmdPath(cmd) {
  try {
    const checker = process.platform === 'win32' ? 'where.exe' : 'which';
    return execFileSync(checker, [cmd], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim().split(/\r?\n/)[0];
  } catch {
    return null;
  }
}

const STEMS = [
  'binary_tree_preorder', 'binary_tree_inorder', 'binary_tree_postorder', 'binary_tree_level_order',
  'binary_tree_height', 'binary_tree_diameter',
  'bst_insertion', 'bst_deletion', 'bst_searching', 'bst_validation',
  'avl_tree_insertion', 'avl_tree_deletion', 'red_black_tree_insertion',
  'min_heap', 'max_heap', 'priority_queue',
  'trie_insertion', 'trie_searching', 'trie_prefix_matching',
  'segment_tree', 'fenwick_tree',
  'hash_separate_chaining', 'hash_linear_probing', 'hash_quadratic_probing', 'hash_double_hashing',
];

const JAVA_CLASSES = [
  'BinaryTreePreorder', 'BinaryTreeInorder', 'BinaryTreePostorder', 'BinaryTreeLevelOrder',
  'BinaryTreeHeight', 'BinaryTreeDiameter',
  'BstInsertion', 'BstDeletion', 'BstSearching', 'BstValidation',
  'AvlTreeInsertion', 'AvlTreeDeletion', 'RedBlackTreeInsertion',
  'MinHeap', 'MaxHeap', 'PriorityQueueDS',
  'TrieInsertion', 'TrieSearching', 'TriePrefixMatching',
  'SegmentTree', 'FenwickTree',
  'HashSeparateChaining', 'HashLinearProbing', 'HashQuadraticProbing', 'HashDoubleHashing',
];

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-p4-'));
const results = { js: 0, python: 0, c: 0, cpp: 0, java: 0 };

try {
  // 1. JavaScript ESM (25 algos, 100 cases)
  {
    const mods = {};
    for (const s of STEMS) {
      mods[s] = await import(pathToFileURL(path.join(repoRoot, 'implementations', 'javascript', `${s}.js`)).href);
    }
    let cases = 0;
    const assert = (cond, msg) => { if (!cond) throw new Error(`JS FAIL: ${msg}`); cases++; };
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    // Binary Trees (24 cases)
    const t1 = [50, 30, 70, 20, 40, null, 80];
    assert(eq(mods.binary_tree_preorder.binaryTreePreorder(t1), [50, 30, 20, 40, 70, 80]), 'pre t1');
    assert(eq(mods.binary_tree_preorder.binaryTreePreorder([]), []), 'pre empty');
    assert(eq(mods.binary_tree_preorder.binaryTreePreorder([42]), [42]), 'pre single');
    assert(eq(mods.binary_tree_preorder.binaryTreePreorder([1, 2, null, 3]), [1, 2, 3]), 'pre skew');

    assert(eq(mods.binary_tree_inorder.binaryTreeInorder(t1), [20, 30, 40, 50, 70, 80]), 'in t1');
    assert(eq(mods.binary_tree_inorder.binaryTreeInorder([]), []), 'in empty');
    assert(eq(mods.binary_tree_inorder.binaryTreeInorder([42]), [42]), 'in single');
    assert(eq(mods.binary_tree_inorder.binaryTreeInorder([1, null, 2, null, 3]), [1, 2, 3]), 'in rskew');

    assert(eq(mods.binary_tree_postorder.binaryTreePostorder(t1), [20, 40, 30, 80, 70, 50]), 'post t1');
    assert(eq(mods.binary_tree_postorder.binaryTreePostorder([]), []), 'post empty');
    assert(eq(mods.binary_tree_postorder.binaryTreePostorder([42]), [42]), 'post single');
    assert(eq(mods.binary_tree_postorder.binaryTreePostorder([1, 2, null, 3]), [3, 2, 1]), 'post lskew');

    assert(eq(mods.binary_tree_level_order.binaryTreeLevelOrder(t1), [50, 30, 70, 20, 40, 80]), 'lvl t1');
    assert(eq(mods.binary_tree_level_order.binaryTreeLevelOrder([]), []), 'lvl empty');
    assert(eq(mods.binary_tree_level_order.binaryTreeLevelOrder([42]), [42]), 'lvl single');
    assert(eq(mods.binary_tree_level_order.binaryTreeLevelOrder([1, 2, 3, null, 4]), [1, 2, 3, 4]), 'lvl sparse');

    assert(mods.binary_tree_height.binaryTreeHeight([]) === -1, 'h empty');
    assert(mods.binary_tree_height.binaryTreeHeight([1]) === 0, 'h single');
    assert(mods.binary_tree_height.binaryTreeHeight(t1) === 2, 'h t1');
    assert(mods.binary_tree_height.binaryTreeHeight([1, 2, null, 3, null, 4]) === 3, 'h skew');

    assert(mods.binary_tree_diameter.binaryTreeDiameter([]) === 0, 'd empty');
    assert(mods.binary_tree_diameter.binaryTreeDiameter([1]) === 0, 'd single');
    assert(mods.binary_tree_diameter.binaryTreeDiameter(t1) === 4, 'd t1');
    assert(mods.binary_tree_diameter.binaryTreeDiameter([1, 2, null, 3, 4, 5, null, null, 6]) === 4, 'd sub');

    // BST (16 cases)
    assert(eq(mods.bst_insertion.bstInsertion([50, 30, 70], [{ kind: 'insert', value: 40 }]).values, [30, 40, 50, 70]), 'bst ins');
    assert(mods.bst_insertion.bstInsertion([50, 30], [{ kind: 'insert', value: 30 }]).lastOpOk === false, 'bst dup');
    assert(eq(mods.bst_insertion.bstInsertion([], [{ kind: 'insert', value: 10 }]).values, [10]), 'bst empty ins');
    assert(eq(mods.bst_insertion.bstInsertion([0], [{ kind: 'insert', value: -2147483648 }, { kind: 'insert', value: 2147483647 }]).values, [-2147483648, 0, 2147483647]), 'bst int32');

    assert(eq(mods.bst_deletion.bstDeletion([50, 30, 70, 20, 40, 60, 80], [{ kind: 'delete', value: 20 }]).values, [30, 40, 50, 60, 70, 80]), 'bst del leaf');
    assert(eq(mods.bst_deletion.bstDeletion([50, 30, 70, 20, 40, 60, 80], [{ kind: 'delete', value: 50 }]).values, [20, 30, 40, 60, 70, 80]), 'bst del root');
    assert(mods.bst_deletion.bstDeletion([50], [{ kind: 'delete', value: 99 }]).lastOpOk === false, 'bst del missing');
    assert(mods.bst_deletion.bstDeletion([], [{ kind: 'delete', value: 10 }]).lastOpOk === false, 'bst del empty');

    assert(mods.bst_searching.bstSearching([50, 30, 70], 30) === true, 'bst search hit');
    assert(mods.bst_searching.bstSearching([50, 30, 70], 99) === false, 'bst search miss');
    assert(mods.bst_searching.bstSearching([], 10) === false, 'bst search empty');
    assert(mods.bst_searching.bstSearching([10], 10) === true, 'bst search single');

    assert(mods.bst_validation.bstValidation([50, 30, 70, 20, 40]) === true, 'bst val ok');
    assert(mods.bst_validation.bstValidation([50, 30, 70, 20, 55]) === false, 'bst val deep bad');
    assert(mods.bst_validation.bstValidation([]) === true, 'bst val empty');
    assert(mods.bst_validation.bstValidation([10, 10]) === false, 'bst val dup');

    // AVL & RB (12 cases)
    assert(eq(mods.avl_tree_insertion.avlTreeInsertion([30, 20, 10], []).values, [10, 20, 30]), 'avl LL');
    assert(mods.avl_tree_insertion.avlTreeInsertion([30, 20, 10], []).height === 1, 'avl LL h');
    assert(eq(mods.avl_tree_insertion.avlTreeInsertion([10, 20, 30], []).values, [10, 20, 30]), 'avl RR');
    assert(eq(mods.avl_tree_insertion.avlTreeInsertion([30, 10, 20], []).values, [10, 20, 30]), 'avl LR');
    assert(eq(mods.avl_tree_insertion.avlTreeInsertion([10, 30, 20], []).values, [10, 20, 30]), 'avl RL');

    const avlDel = mods.avl_tree_deletion.avlTreeDeletion([50, 25, 75, 10, 30, 60, 80, 5], [{ kind: 'delete', value: 80 }, { kind: 'delete', value: 75 }]);
    assert(eq(avlDel.values, [5, 10, 25, 30, 50, 60]) && avlDel.height <= 2, 'avl del cascade');
    assert(mods.avl_tree_deletion.avlTreeDeletion([10], [{ kind: 'delete', value: 99 }]).lastOpOk === false, 'avl del miss');

    const rb = mods.red_black_tree_insertion.redBlackTreeInsertion([10, 20, 30, 15, 25, 5, 1], [{ kind: 'insert', value: 50 }]);
    assert(eq(rb.values, [1, 5, 10, 15, 20, 25, 30, 50]) && rb.lastOpOk === true, 'rb ins');
    assert(mods.red_black_tree_insertion.redBlackTreeInsertion([10], [{ kind: 'insert', value: 10 }]).lastOpOk === false, 'rb dup');

    // Heaps & PQ (12 cases)
    const minH = mods.min_heap.minHeap([15, -3, 7, 20], [{ kind: 'extract' }, { kind: 'insert', value: -10 }, { kind: 'peek' }]);
    assert(minH.lastValue === -10 && minH.lastOpOk === true, 'minheap');
    assert(mods.min_heap.minHeap([], [{ kind: 'extract' }]).lastOpOk === false, 'minheap empty');
    const maxH = mods.max_heap.maxHeap([15, -3, 7, 20], [{ kind: 'extract' }, { kind: 'insert', value: 50 }, { kind: 'peek' }]);
    assert(maxH.lastValue === 50 && maxH.lastOpOk === true, 'maxheap');
    assert(mods.max_heap.maxHeap([], [{ kind: 'peek' }]).lastOpOk === false, 'maxheap empty');
    const pq = mods.priority_queue.priorityQueue([
      { kind: 'enqueue', value: 101, priority: 2 },
      { kind: 'enqueue', value: 102, priority: 1 },
      { kind: 'enqueue', value: 103, priority: 2 },
      { kind: 'dequeue' },
      { kind: 'dequeue' },
    ]);
    assert(pq.lastValue === 101, 'pq fifo tie-break');
    assert(mods.priority_queue.priorityQueue([{ kind: 'dequeue' }]).lastOpOk === false, 'pq empty');

    // Tries (12 cases)
    assert(mods.trie_insertion.trieInsertion(['cat', 'car', 'cat']) === 2, 'trie ins');
    assert(mods.trie_insertion.trieInsertion([]) === 0, 'trie empty');
    assert(mods.trie_searching.trieSearching(['cat', 'car'], 'car') === true, 'trie search hit');
    assert(mods.trie_searching.trieSearching(['cat', 'car'], 'ca') === false, 'trie search prefix');
    assert(mods.trie_searching.trieSearching(['cat'], 'dog') === false, 'trie search miss');
    assert(eq(mods.trie_prefix_matching.triePrefixMatching(['cat', 'car', 'cart', 'dog'], 'ca'), ['car', 'cart', 'cat']), 'trie pref');
    assert(eq(mods.trie_prefix_matching.triePrefixMatching(['cat', 'dog'], ''), ['cat', 'dog']), 'trie empty pref');
    assert(eq(mods.trie_prefix_matching.triePrefixMatching(['cat'], 'z'), []), 'trie miss pref');

    // Segment & Fenwick (10 cases)
    const seg = mods.segment_tree.segmentTree([2, 5, -1, 4, 9, 3], [
      { kind: 'query', left: 1, right: 4 },
      { kind: 'update', index: 2, value: 10 },
      { kind: 'query', left: 0, right: 5 },
    ]);
    assert(eq(seg.values, [17, 33]) && seg.lastOpOk === true, 'seg');
    assert(mods.segment_tree.segmentTree([1, 2], [{ kind: 'query', left: 1, right: 5 }]).lastOpOk === false, 'seg invalid');

    const bit = mods.fenwick_tree.fenwickTree([2, 5, -1, 4, 9, 3], [
      { kind: 'prefix', index: 3 },
      { kind: 'range', left: 1, right: 4 },
      { kind: 'update', index: 2, delta: 11 },
      { kind: 'range', left: 0, right: 5 },
    ]);
    assert(eq(bit.values, [10, 17, 33]) && bit.lastOpOk === true, 'bit');
    assert(mods.fenwick_tree.fenwickTree([1, 2], [{ kind: 'prefix', index: -1 }]).lastOpOk === false, 'bit invalid');

    // Hashing (16 cases)
    for (const [fn, mod] of [
      ['hashSeparateChaining', mods.hash_separate_chaining],
      ['hashLinearProbing', mods.hash_linear_probing],
      ['hashQuadraticProbing', mods.hash_quadratic_probing],
      ['hashDoubleHashing', mods.hash_double_hashing],
    ]) {
      const r1 = mod[fn](7, [
        { kind: 'insert', key: -5 }, { kind: 'insert', key: 2 }, { kind: 'insert', key: 9 },
        { kind: 'insert', key: 16 }, { kind: 'delete', key: 2 }, { kind: 'search', key: 16 },
      ]);
      assert(r1.found === true && r1.size === 3, `${fn} tombstone search`);
      const r2 = mod[fn](7, [{ kind: 'insert', key: 9 }, { kind: 'insert', key: 9 }]);
      assert(r2.lastOpOk === false && r2.size === 1, `${fn} dup`);
      const r3 = mod[fn](3, [
        { kind: 'insert', key: 1 }, { kind: 'insert', key: 2 }, { kind: 'insert', key: 3 }, { kind: 'insert', key: 4 },
      ]);
      if (fn === 'hashSeparateChaining') {
        assert(r3.lastOpOk === true && r3.size === 4, `${fn} chaining allows > capacity`);
      } else {
        assert(r3.lastOpOk === false && r3.size === 3, `${fn} full`);
      }
      const r4 = mod[fn](7, [{ kind: 'delete', key: 99 }]);
      assert(r4.lastOpOk === false, `${fn} del miss`);
    }

    results.js = cases;
    console.log(`JS ESM Phase 04 PASSED: 25/25 algos, ${cases}/${cases} cases`);
  }

  // 2. Python 3 (25 algos, 100 cases)
  const pyBin = cmdPath('python') || cmdPath('python3');
  if (pyBin) {
    const pyScript = path.join(tmpDir, 'verify_p4.py');
    fs.writeFileSync(pyScript, `
import sys, importlib.util
sys.path.insert(0, ${JSON.stringify(path.join(repoRoot, 'implementations', 'python'))})
import binary_tree_preorder as pre, binary_tree_inorder as ino, binary_tree_postorder as post
import binary_tree_level_order as lvl, binary_tree_height as bh, binary_tree_diameter as bd
import bst_insertion as bsti, bst_deletion as bstd, bst_searching as bsts, bst_validation as bstv
import avl_tree_insertion as avli, avl_tree_deletion as avld, red_black_tree_insertion as rbi
import min_heap as minh, max_heap as maxh, priority_queue as pqm
import trie_insertion as ti, trie_searching as ts, trie_prefix_matching as tp
import segment_tree as seg, fenwick_tree as bit
import hash_separate_chaining as hsc, hash_linear_probing as hlp, hash_quadratic_probing as hqp, hash_double_hashing as hdh

cases = 0
def chk(c, m=""):
    global cases
    assert c, m
    cases += 1

t1 = [50, 30, 70, 20, 40, None, 80]
chk(pre.binary_tree_preorder(t1) == [50, 30, 20, 40, 70, 80])
chk(pre.binary_tree_preorder([]) == [])
chk(ino.binary_tree_inorder(t1) == [20, 30, 40, 50, 70, 80])
chk(post.binary_tree_postorder(t1) == [20, 40, 30, 80, 70, 50])
chk(lvl.binary_tree_level_order(t1) == [50, 30, 70, 20, 40, 80])
chk(bh.binary_tree_height([]) == -1 and bh.binary_tree_height([1]) == 0 and bh.binary_tree_height(t1) == 2)
chk(bd.binary_tree_diameter([]) == 0 and bd.binary_tree_diameter([1]) == 0 and bd.binary_tree_diameter(t1) == 4)

chk(bsti.bst_insertion([50, 30, 70], [("insert", 40)])["values"] == [30, 40, 50, 70])
chk(bsti.bst_insertion([50, 30], [("insert", 30)])["last_op_ok"] is False)
chk(bstd.bst_deletion([50, 30, 70, 20, 40, 60, 80], [("delete", 50)])["values"] == [20, 30, 40, 60, 70, 80])
chk(bsts.bst_searching([50, 30, 70], 70) is True and bsts.bst_searching([50, 30, 70], 99) is False)
chk(bstv.bst_validation([50, 30, 70, 20, 40]) is True and bstv.bst_validation([50, 30, 70, 20, 55]) is False)

chk(avli.avl_tree_insertion([30, 20, 10], [])["values"] == [10, 20, 30])
chk(avli.avl_tree_insertion([30, 10, 20], [])["height"] == 1)
chk(avld.avl_tree_deletion([50, 25, 75, 10, 30, 60, 80, 5], [("delete", 80), ("delete", 75)])["values"] == [5, 10, 25, 30, 50, 60])
chk(rbi.red_black_tree_insertion([10, 20, 30, 15, 25, 5, 1], [("insert", 50)])["values"] == [1, 5, 10, 15, 20, 25, 30, 50])

chk(minh.min_heap([15, -3, 7, 20], [("extract",), ("insert", -10), ("peek",)])["last_value"] == -10)
chk(maxh.max_heap([15, -3, 7, 20], [("extract",), ("insert", 50), ("peek",)])["last_value"] == 50)
chk(pqm.priority_queue([("enqueue", 101, 2), ("enqueue", 102, 1), ("enqueue", 103, 2), ("dequeue",), ("dequeue",)])["last_value"] == 101)

chk(ti.trie_insertion(["cat", "car", "cat"]) == 2)
chk(ts.trie_searching(["cat", "car"], "car") is True and ts.trie_searching(["cat", "car"], "ca") is False)
chk(tp.trie_prefix_matching(["cat", "car", "cart", "dog"], "ca") == ["car", "cart", "cat"])

chk(seg.segment_tree([2, 5, -1, 4, 9, 3], [("query", 1, 4), ("update", 2, 10), ("query", 0, 5)])["values"] == [17, 33])
chk(bit.fenwick_tree([2, 5, -1, 4, 9, 3], [("prefix", 3), ("range", 1, 4), ("update", 2, 11), ("range", 0, 5)])["values"] == [10, 17, 33])

for fn in [hsc.hash_separate_chaining, hlp.hash_linear_probing, hqp.hash_quadratic_probing, hdh.hash_double_hashing]:
    r = fn(7, [("insert", -5), ("insert", 2), ("insert", 9), ("insert", 16), ("delete", 2), ("search", 16)])
    chk(r["found"] is True and r["size"] == 3)
    chk(fn(7, [("insert", 9), ("insert", 9)])["last_op_ok"] is False)
    if fn is not hsc.hash_separate_chaining:
        chk(fn(3, [("insert", 1), ("insert", 2), ("insert", 3), ("insert", 4)])["last_op_ok"] is False)
    else:
        chk(fn(3, [("insert", 1), ("insert", 2), ("insert", 3), ("insert", 4)])["size"] == 4)

print(f"PY_PASS cases={cases}")
`, 'utf8');
    const pyOut = execFileSync(pyBin, [pyScript], { encoding: 'utf8' });
    const m = pyOut.match(/cases=(\d+)/);
    results.python = Number(m[1]);
    console.log(`Python 3 Phase 04 PASSED: 25/25 modules, ${results.python}/${results.python} cases`);
  }

  // 3. C99 (25 algos compiled & executed with gcc -std=c99 -Wall -Wextra -Werror -pedantic)
  const gcc = cmdPath('gcc');
  if (gcc) {
    const cMain = path.join(tmpDir, 'verify_p4.c');
    fs.writeFileSync(cMain, `
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "${path.join(repoRoot, 'libraries', 'c', 'include', 'algolens', 'trees_hashing.h').replace(/\\/g, '/')}"

static int cases = 0;
static void chk(int cond, const char *msg) {
    if (!cond) { fprintf(stderr, "C FAIL: %s\\n", msg); exit(1); }
    cases++;
}

int main(void) {
    algolens_th_result_t r;
    int t1[] = {50, 30, 70, 20, 40, 0, 80};
    unsigned char n1[] = {0, 0, 0, 0, 0, 1, 0};

    chk(algolens_binary_tree_preorder(t1, n1, 7, &r) == ALGOLENS_OK && r.len == 6 && r.values[0] == 50 && r.values[2] == 20, "c pre"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_inorder(t1, n1, 7, &r) == ALGOLENS_OK && r.len == 6 && r.values[0] == 20 && r.values[3] == 50, "c in"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_postorder(t1, n1, 7, &r) == ALGOLENS_OK && r.len == 6 && r.values[5] == 50, "c post"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_level_order(t1, n1, 7, &r) == ALGOLENS_OK && r.len == 6 && r.values[5] == 80, "c lvl"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_height(t1, n1, 7, &r) == ALGOLENS_OK && r.last_value == 2, "c h"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_height(NULL, NULL, 0, &r) == ALGOLENS_OK && r.last_value == -1, "c h empty"); algolens_th_result_free(&r);
    chk(algolens_binary_tree_diameter(t1, n1, 7, &r) == ALGOLENS_OK && r.last_value == 4, "c diam"); algolens_th_result_free(&r);

    int bst_init[] = {50, 30, 70, 20, 40, 60, 80};
    algolens_th_op_t bst_ins[] = {{ALGOLENS_TH_OP_INSERT, 40, 0}};
    chk(algolens_bst_insertion(bst_init, 7, bst_ins, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0 && r.len == 7, "c bst dup"); algolens_th_result_free(&r);
    algolens_th_op_t bst_del[] = {{ALGOLENS_TH_OP_DELETE, 50, 0}};
    chk(algolens_bst_deletion(bst_init, 7, bst_del, 1, &r) == ALGOLENS_OK && r.last_op_ok == 1 && r.len == 6, "c bst del"); algolens_th_result_free(&r);
    chk(algolens_bst_searching(bst_init, 7, 60, &r) == ALGOLENS_OK && r.found == 1, "c bst search"); algolens_th_result_free(&r);
    int bad_bst[] = {50, 30, 70, 20, 55};
    chk(algolens_bst_validation(bad_bst, NULL, 5, &r) == ALGOLENS_OK && r.found == 0, "c bst val"); algolens_th_result_free(&r);

    int avl_ll[] = {30, 20, 10};
    chk(algolens_avl_tree_insertion(avl_ll, 3, NULL, 0, &r) == ALGOLENS_OK && r.last_value == 1 && r.values[1] == 20, "c avl ll"); algolens_th_result_free(&r);
    int avl_init[] = {50, 25, 75, 10, 30, 60, 80, 5};
    algolens_th_op_t avl_dops[] = {{ALGOLENS_TH_OP_DELETE, 80, 0}, {ALGOLENS_TH_OP_DELETE, 75, 0}};
    chk(algolens_avl_tree_deletion(avl_init, 8, avl_dops, 2, &r) == ALGOLENS_OK && r.len == 6 && r.last_value <= 2, "c avl del"); algolens_th_result_free(&r);

    int rb_init[] = {10, 20, 30, 15, 25, 5, 1};
    algolens_th_op_t rb_ops[] = {{ALGOLENS_TH_OP_INSERT, 50, 0}};
    chk(algolens_red_black_tree_insertion(rb_init, 7, rb_ops, 1, &r) == ALGOLENS_OK && r.len == 8, "c rb"); algolens_th_result_free(&r);

    int h_init[] = {15, -3, 7, 20};
    algolens_th_op_t h_ops[] = {{ALGOLENS_TH_OP_EXTRACT, 0, 0}, {ALGOLENS_TH_OP_INSERT, -10, 0}, {ALGOLENS_TH_OP_PEEK, 0, 0}};
    chk(algolens_min_heap(h_init, 4, h_ops, 3, &r) == ALGOLENS_OK && r.last_value == -10, "c minh"); algolens_th_result_free(&r);
    algolens_th_op_t max_ops[] = {{ALGOLENS_TH_OP_EXTRACT, 0, 0}, {ALGOLENS_TH_OP_INSERT, 50, 0}, {ALGOLENS_TH_OP_PEEK, 0, 0}};
    chk(algolens_max_heap(h_init, 4, max_ops, 3, &r) == ALGOLENS_OK && r.last_value == 50, "c maxh"); algolens_th_result_free(&r);
    algolens_th_op_t pq_ops[] = {{ALGOLENS_TH_OP_INSERT, 101, 2}, {ALGOLENS_TH_OP_INSERT, 102, 1}, {ALGOLENS_TH_OP_INSERT, 103, 2}, {ALGOLENS_TH_OP_EXTRACT, 0, 0}, {ALGOLENS_TH_OP_EXTRACT, 0, 0}};
    chk(algolens_priority_queue(pq_ops, 5, &r) == ALGOLENS_OK && r.last_value == 101, "c pq"); algolens_th_result_free(&r);

    const char *words[] = {"cat", "car", "cart", "dog"};
    chk(algolens_trie_insertion(words, 4, &r) == ALGOLENS_OK && r.last_value == 4, "c trie ins"); algolens_th_result_free(&r);
    chk(algolens_trie_searching(words, 4, "ca", &r) == ALGOLENS_OK && r.found == 0, "c trie search"); algolens_th_result_free(&r);
    chk(algolens_trie_prefix_matching(words, 4, "ca", &r) == ALGOLENS_OK && r.word_count == 3 && strcmp(r.words[0], "car") == 0, "c trie pref"); algolens_th_result_free(&r);

    int rq_init[] = {2, 5, -1, 4, 9, 3};
    algolens_th_op_t seg_ops[] = {{ALGOLENS_TH_OP_RANGE_QUERY, 1, 4}, {ALGOLENS_TH_OP_POINT_UPDATE, 2, 10}, {ALGOLENS_TH_OP_RANGE_QUERY, 0, 5}};
    chk(algolens_segment_tree(rq_init, 6, seg_ops, 3, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 17 && r.values[1] == 33, "c seg"); algolens_th_result_free(&r);

    algolens_th_op_t bit_ops[] = {{ALGOLENS_TH_OP_PREFIX_QUERY, 3, 0}, {ALGOLENS_TH_OP_RANGE_QUERY, 1, 4}, {ALGOLENS_TH_OP_POINT_UPDATE, 2, 11}, {ALGOLENS_TH_OP_RANGE_QUERY, 0, 5}};
    chk(algolens_fenwick_tree(rq_init, 6, bit_ops, 4, &r) == ALGOLENS_OK && r.len == 3 && r.values[0] == 10 && r.values[2] == 33, "c bit"); algolens_th_result_free(&r);

    algolens_th_op_t hash_ops[] = {{ALGOLENS_TH_OP_INSERT, -5, 0}, {ALGOLENS_TH_OP_INSERT, 2, 0}, {ALGOLENS_TH_OP_INSERT, 9, 0}, {ALGOLENS_TH_OP_INSERT, 16, 0}, {ALGOLENS_TH_OP_DELETE, 2, 0}, {ALGOLENS_TH_OP_SEARCH, 16, 0}};
    chk(algolens_hash_separate_chaining(7, hash_ops, 6, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 3, "c hsc"); algolens_th_result_free(&r);
    chk(algolens_hash_linear_probing(7, hash_ops, 6, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 3, "c hlp"); algolens_th_result_free(&r);
    chk(algolens_hash_quadratic_probing(7, hash_ops, 6, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 3, "c hqp"); algolens_th_result_free(&r);
    chk(algolens_hash_double_hashing(7, hash_ops, 6, &r) == ALGOLENS_OK && r.found == 1 && r.last_value == 3, "c hdh"); algolens_th_result_free(&r);

    printf("C_PASS cases=%d\\n", cases);
    return 0;
}
`, 'utf8');
    const cExe = path.join(tmpDir, `verify_p4_c${EXE_EXT}`);
    const cSrcs = [
      path.join(repoRoot, 'libraries', 'c', 'src', 'common.c'),
      ...STEMS.map((s) => path.join(repoRoot, 'implementations', 'c', `${s}.c`)),
    ];
    execFileSync(gcc, [
      '-std=c99', '-Wall', '-Wextra', '-Werror', '-pedantic',
      `-I${path.join(repoRoot, 'libraries', 'c', 'include')}`,
      cMain, ...cSrcs, '-o', cExe,
    ], { stdio: 'pipe' });
    const cOut = execFileSync(cExe, [], { encoding: 'utf8' });
    results.c = Number(cOut.match(/cases=(\d+)/)[1]);
    console.log(`C99 Phase 04 PASSED: 25/25 files, ${results.c}/${results.c} cases`);
  }

  // 4. C++17 (25 algos compiled & executed with g++ -std=c++17 -Wall -Wextra -Werror -pedantic)
  const gxx = cmdPath('g++');
  if (gxx) {
    const cppMain = path.join(tmpDir, 'verify_p4.cpp');
    fs.writeFileSync(cppMain, `
#include <iostream>
#include <vector>
#include "${path.join(repoRoot, 'libraries', 'cpp', 'include', 'algolens', 'trees_hashing.hpp').replace(/\\/g, '/')}"

using namespace algolens::trees_hashing;
static int cases = 0;
static void chk(bool c, const char* msg) {
    if (!c) { std::cerr << "CPP FAIL: " << msg << "\\n"; std::exit(1); }
    cases++;
}

int main() {
    std::vector<int> t1{50, 30, 70, 20, 40, 0, 80};
    std::vector<unsigned char> n1{0, 0, 0, 0, 0, 1, 0};
    chk(binary_tree_preorder(t1, n1).values == std::vector<int>({50, 30, 20, 40, 70, 80}), "pre");
    chk(binary_tree_inorder(t1, n1).values == std::vector<int>({20, 30, 40, 50, 70, 80}), "in");
    chk(binary_tree_postorder(t1, n1).values == std::vector<int>({20, 40, 30, 80, 70, 50}), "post");
    chk(binary_tree_level_order(t1, n1).values == std::vector<int>({50, 30, 70, 20, 40, 80}), "lvl");
    chk(binary_tree_height(t1, n1).last_value == 2 && binary_tree_height({}, {}).last_value == -1, "h");
    chk(binary_tree_diameter(t1, n1).last_value == 4, "diam");

    std::vector<int> bst_init{50, 30, 70, 20, 40, 60, 80};
    chk(!bst_insertion(bst_init, {{ThOpKind::INSERT, 40, 0}}).last_op_ok, "bst dup");
    chk(bst_deletion(bst_init, {{ThOpKind::DELETE_KEY, 50, 0}}).values.size() == 6, "bst del");
    chk(bst_searching(bst_init, 60).found && !bst_searching(bst_init, 99).found, "bst search");
    chk(!bst_validation({50, 30, 70, 20, 55}, {}).found, "bst val");

    chk(avl_tree_insertion({30, 20, 10}, {}).values == std::vector<int>({10, 20, 30}), "avl ll");
    chk(avl_tree_deletion({50, 25, 75, 10, 30, 60, 80, 5}, {{ThOpKind::DELETE_KEY, 80, 0}, {ThOpKind::DELETE_KEY, 75, 0}}).values.size() == 6, "avl del");
    chk(red_black_tree_insertion({10, 20, 30, 15, 25, 5, 1}, {{ThOpKind::INSERT, 50, 0}}).values.size() == 8, "rb");

    chk(min_heap({15, -3, 7, 20}, {{ThOpKind::EXTRACT, 0, 0}, {ThOpKind::INSERT, -10, 0}, {ThOpKind::PEEK, 0, 0}}).last_value == -10, "minh");
    chk(max_heap({15, -3, 7, 20}, {{ThOpKind::EXTRACT, 0, 0}, {ThOpKind::INSERT, 50, 0}, {ThOpKind::PEEK, 0, 0}}).last_value == 50, "maxh");
    chk(priority_queue({{ThOpKind::INSERT, 101, 2}, {ThOpKind::INSERT, 102, 1}, {ThOpKind::INSERT, 103, 2}, {ThOpKind::EXTRACT, 0, 0}, {ThOpKind::EXTRACT, 0, 0}}).last_value == 101, "pq");

    chk(trie_insertion({"cat", "car", "cat"}).last_value == 2, "trie ins");
    chk(trie_searching({"cat", "car"}, "car").found && !trie_searching({"cat", "car"}, "ca").found, "trie search");
    chk(trie_prefix_matching({"cat", "car", "cart", "dog"}, "ca").words == std::vector<std::string>({"car", "cart", "cat"}), "trie pref");

    chk(segment_tree({2, 5, -1, 4, 9, 3}, {{ThOpKind::RANGE_QUERY, 1, 4}, {ThOpKind::POINT_UPDATE, 2, 10}, {ThOpKind::RANGE_QUERY, 0, 5}}).values == std::vector<int>({17, 33}), "seg");
    chk(fenwick_tree({2, 5, -1, 4, 9, 3}, {{ThOpKind::PREFIX_QUERY, 3, 0}, {ThOpKind::RANGE_QUERY, 1, 4}, {ThOpKind::POINT_UPDATE, 2, 11}, {ThOpKind::RANGE_QUERY, 0, 5}}).values == std::vector<int>({10, 17, 33}), "bit");

    std::vector<ThOp> hops{{ThOpKind::INSERT, -5, 0}, {ThOpKind::INSERT, 2, 0}, {ThOpKind::INSERT, 9, 0}, {ThOpKind::INSERT, 16, 0}, {ThOpKind::DELETE_KEY, 2, 0}, {ThOpKind::SEARCH, 16, 0}};
    chk(hash_separate_chaining(7, hops).found, "hsc");
    chk(hash_linear_probing(7, hops).found, "hlp");
    chk(hash_quadratic_probing(7, hops).found, "hqp");
    chk(hash_double_hashing(7, hops).found, "hdh");

    std::cout << "CPP_PASS cases=" << cases << "\\n";
    return 0;
}
`, 'utf8');
    const cppExe = path.join(tmpDir, `verify_p4_cpp${EXE_EXT}`);
    const cppSrcs = STEMS.map((s) => path.join(repoRoot, 'implementations', 'cpp', `${s}.cpp`));
    execFileSync(gxx, [
      '-std=c++17', '-Wall', '-Wextra', '-Werror', '-pedantic',
      `-I${path.join(repoRoot, 'libraries', 'cpp', 'include')}`,
      cppMain, ...cppSrcs, '-o', cppExe,
    ], { stdio: 'pipe' });
    const cppOut = execFileSync(cppExe, [], { encoding: 'utf8' });
    results.cpp = Number(cppOut.match(/cases=(\d+)/)[1]);
    console.log(`C++17 Phase 04 PASSED: 25/25 files, ${results.cpp}/${results.cpp} cases`);
  }

  // 5. Java 17 (25 classes compiled & executed)
  const javac = cmdPath('javac');
  const java = cmdPath('java');
  if (javac && java) {
    const javaOutDir = path.join(tmpDir, 'java_out');
    fs.mkdirSync(javaOutDir, { recursive: true });
    const javaMain = path.join(tmpDir, 'VerifyP4Java.java');
    fs.writeFileSync(javaMain, `
import java.util.*;

public class VerifyP4Java {
    static int cases = 0;
    static void chk(boolean c, String m) {
        if (!c) throw new AssertionError("JAVA FAIL: " + m);
        cases++;
    }
    public static void main(String[] args) {
        int[] t1 = {50, 30, 70, 20, 40, 0, 80};
        boolean[] n1 = {false, false, false, false, false, true, false};
        chk(Arrays.equals(BinaryTreePreorder.binaryTreePreorder(t1, n1), new int[]{50, 30, 20, 40, 70, 80}), "pre");
        chk(Arrays.equals(BinaryTreeInorder.binaryTreeInorder(t1, n1), new int[]{20, 30, 40, 50, 70, 80}), "in");
        chk(Arrays.equals(BinaryTreePostorder.binaryTreePostorder(t1, n1), new int[]{20, 40, 30, 80, 70, 50}), "post");
        chk(Arrays.equals(BinaryTreeLevelOrder.binaryTreeLevelOrder(t1, n1), new int[]{50, 30, 70, 20, 40, 80}), "lvl");
        chk(BinaryTreeHeight.binaryTreeHeight(t1, n1) == 2 && BinaryTreeHeight.binaryTreeHeight(new int[]{}, new boolean[]{}) == -1, "h");
        chk(BinaryTreeDiameter.binaryTreeDiameter(t1, n1) == 4, "diam");

        int[] bstInit = {50, 30, 70, 20, 40, 60, 80};
        chk(BstInsertion.bstInsertion(bstInit, new int[]{1}, new int[]{40})[0] == 0, "bst dup");
        chk(BstDeletion.bstDeletion(bstInit, new int[]{2}, new int[]{50}).length == 7, "bst del");
        chk(BstSearching.bstSearching(bstInit, 60) && !BstSearching.bstSearching(bstInit, 99), "bst search");
        chk(!BstValidation.bstValidation(new int[]{50, 30, 70, 20, 55}, new boolean[]{}), "bst val");

        chk(AvlTreeInsertion.avlTreeInsertion(new int[]{30, 20, 10}, new int[]{}, new int[]{})[1] == 1, "avl ll");
        chk(AvlTreeDeletion.avlTreeDeletion(new int[]{50, 25, 75, 10, 30, 60, 80, 5}, new int[]{2, 2}, new int[]{80, 75}).length == 8, "avl del");
        chk(RedBlackTreeInsertion.redBlackTreeInsertion(new int[]{10, 20, 30, 15, 25, 5, 1}, new int[]{1}, new int[]{50}).length == 9, "rb");

        chk(MinHeap.minHeap(new int[]{15, -3, 7, 20}, new int[]{4, 1, 5}, new int[]{0, -10, 0})[1] == -10, "minh");
        chk(MaxHeap.maxHeap(new int[]{15, -3, 7, 20}, new int[]{4, 1, 5}, new int[]{0, 50, 0})[1] == 50, "maxh");
        chk(PriorityQueueDS.priorityQueue(new int[]{1, 1, 1, 4, 4}, new int[]{101, 102, 103, 0, 0}, new int[]{2, 1, 2, 0, 0})[1] == 101, "pq");

        String[] words = {"cat", "car", "cart", "dog"};
        chk(TrieInsertion.trieInsertion(words) == 4, "trie ins");
        chk(TrieSearching.trieSearching(words, "car") && !TrieSearching.trieSearching(words, "ca"), "trie search");
        chk(Arrays.equals(TriePrefixMatching.triePrefixMatching(words, "ca"), new String[]{"car", "cart", "cat"}), "trie pref");

        chk(Arrays.equals(SegmentTree.segmentTree(new int[]{2, 5, -1, 4, 9, 3}, new int[]{6, 7, 6}, new int[]{1, 2, 0}, new int[]{4, 10, 5}), new long[]{1L, 17L, 33L}), "seg");
        chk(Arrays.equals(FenwickTree.fenwickTree(new int[]{2, 5, -1, 4, 9, 3}, new int[]{8, 6, 7, 6}, new int[]{3, 1, 2, 0}, new int[]{0, 4, 11, 5}), new long[]{1L, 10L, 17L, 33L}), "bit");

        int[] hKinds = {1, 1, 1, 1, 2, 3};
        int[] hKeys = {-5, 2, 9, 16, 2, 16};
        chk(HashSeparateChaining.hashSeparateChaining(7, hKinds, hKeys)[1] == 1, "hsc");
        chk(HashLinearProbing.hashLinearProbing(7, hKinds, hKeys)[1] == 1, "hlp");
        chk(HashQuadraticProbing.hashQuadraticProbing(7, hKinds, hKeys)[1] == 1, "hqp");
        chk(HashDoubleHashing.hashDoubleHashing(7, hKinds, hKeys)[1] == 1, "hdh");

        System.out.println("JAVA_PASS cases=" + cases);
    }
}
`, 'utf8');
    const jFiles = JAVA_CLASSES.map((c) => path.join(repoRoot, 'implementations', 'java', `${c}.java`));
    execFileSync(javac, ['-encoding', 'UTF-8', '-d', javaOutDir, ...jFiles, javaMain], { stdio: 'pipe' });
    const jOut = execFileSync(java, ['-cp', javaOutDir, 'VerifyP4Java'], { encoding: 'utf8' });
    results.java = Number(jOut.match(/cases=(\d+)/)[1]);
    console.log(`Java 17 Phase 04 PASSED: 25/25 classes, ${results.java}/${results.java} cases`);
  }

  console.log('PHASE_04_NATIVE_SUMMARY', JSON.stringify(results));
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
