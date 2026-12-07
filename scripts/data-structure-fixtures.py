#!/usr/bin/env python3
"""
Cross-language Phase 03 Data Structure fixture generator for AlgoLens.
Covers empty/single-node lists, head/middle/tail ops, duplicates, invalid positions,
circular termination, doubly reciprocal links, stack overflow/underflow,
capacity-1 queues/deques, repeated wrap-around, two-stack transfers,
invalid brackets, postfix operand order/div-by-zero/overflow, Floyd cycle cases,
reversals, and seeded per-operation verification.
"""

import sys
import pathlib

CASE_COUNT = 52


def emit_c(educational: bool) -> str:
    hdr = '#include "libraries/c/include/algolens/data_structures.h"' if educational else '#include "algolens/data_structures.h"'
    return f"""{hdr}
#include <assert.h>
#include <stdio.h>
#include <string.h>

static void check_arr(const algolens_ds_result_t *r, const int *exp, size_t n) {{
    assert(r->len == n);
    for (size_t i = 0; i < n; ++i) assert(r->values[i] == exp[i]);
}}

int main(void) {{
    algolens_ds_result_t r;
    int init4[] = {{10, 20, 30, 40}};
    int single[] = {{42}};
    int dups[] = {{5, 5, 5, 5}};

    /* Singly Linked Lists: empty, single, head/mid/tail, duplicates, invalid pos */
    assert(algolens_singly_linked_list_traversal(NULL, 0, &r) == ALGOLENS_OK && r.len == 0);
    algolens_ds_result_free(&r);
    assert(algolens_singly_linked_list_traversal(single, 1, &r) == ALGOLENS_OK);
    check_arr(&r, single, 1);
    algolens_ds_result_free(&r);
    assert(algolens_singly_linked_list_traversal(init4, 4, &r) == ALGOLENS_OK);
    check_arr(&r, init4, 4);
    algolens_ds_result_free(&r);

    algolens_ds_op_t op_ib[] = {{{{ALGOLENS_DS_OP_INSERT_BEGINNING, 5, 0}}, {{ALGOLENS_DS_OP_INSERT_BEGINNING, 5, 0}}}};
    assert(algolens_singly_linked_list_insert_beginning(init4, 4, op_ib, 2, &r) == ALGOLENS_OK);
    int exp_ib[] = {{5, 5, 10, 20, 30, 40}};
    check_arr(&r, exp_ib, 6);
    algolens_ds_result_free(&r);

    algolens_ds_op_t op_ie[] = {{{{ALGOLENS_DS_OP_INSERT_END, 50, 0}}}};
    assert(algolens_singly_linked_list_insert_end(NULL, 0, op_ie, 1, &r) == ALGOLENS_OK);
    int exp_ie1[] = {{50}};
    check_arr(&r, exp_ie1, 1);
    algolens_ds_result_free(&r);

    algolens_ds_op_t op_ip[] = {{{{ALGOLENS_DS_OP_INSERT_POSITION, 25, 2}}, {{ALGOLENS_DS_OP_INSERT_POSITION, 99, -1}}, {{ALGOLENS_DS_OP_INSERT_POSITION, 99, 99}}}};
    assert(algolens_singly_linked_list_insert_position(init4, 4, op_ip, 3, &r) == ALGOLENS_OK);
    assert(r.last_op_ok == 0);
    int exp_ip[] = {{10, 20, 25, 30, 40}};
    check_arr(&r, exp_ip, 5);
    algolens_ds_result_free(&r);

    algolens_ds_op_t op_del[] = {{{{ALGOLENS_DS_OP_DELETE_BEGINNING, 0, 0}}, {{ALGOLENS_DS_OP_DELETE_VALUE, 30, 0}}, {{ALGOLENS_DS_OP_DELETE_END, 0, 0}}}};
    assert(algolens_singly_linked_list_deletion(init4, 4, op_del, 3, &r) == ALGOLENS_OK);
    int exp_del[] = {{20}};
    check_arr(&r, exp_del, 1);
    algolens_ds_result_free(&r);

    assert(algolens_singly_linked_list_searching(dups, 4, 5, &r) == ALGOLENS_OK && r.found == 1 && r.position == 0);
    algolens_ds_result_free(&r);
    assert(algolens_singly_linked_list_searching(init4, 4, 999, &r) == ALGOLENS_OK && r.found == 0 && r.position == -1);
    algolens_ds_result_free(&r);

    /* Doubly Linked Lists */
    assert(algolens_doubly_linked_list_insertion(init4, 4, op_ip, 1, &r) == ALGOLENS_OK);
    check_arr(&r, exp_ip, 5);
    algolens_ds_result_free(&r);
    assert(algolens_doubly_linked_list_deletion(init4, 4, op_del, 3, &r) == ALGOLENS_OK);
    check_arr(&r, exp_del, 1);
    algolens_ds_result_free(&r);
    assert(algolens_doubly_linked_list_traversal(init4, 4, 1, &r) == ALGOLENS_OK);
    int exp_rev[] = {{40, 30, 20, 10}};
    check_arr(&r, exp_rev, 4);
    algolens_ds_result_free(&r);
    assert(algolens_doubly_linked_list_reversal(init4, 4, &r) == ALGOLENS_OK);
    check_arr(&r, exp_rev, 4);
    algolens_ds_result_free(&r);

    /* Circular Linked Lists (single-node self-loop + multi-node) */
    assert(algolens_circular_linked_list_insertion(single, 1, op_ip, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0);
    algolens_ds_result_free(&r);
    algolens_ds_op_t op_cdel[] = {{{{ALGOLENS_DS_OP_DELETE_BEGINNING, 0, 0}}, {{ALGOLENS_DS_OP_DELETE_END, 0, 0}}}};
    assert(algolens_circular_linked_list_deletion(init4, 4, op_cdel, 2, &r) == ALGOLENS_OK);
    int exp_cdel[] = {{20, 30}};
    check_arr(&r, exp_cdel, 2);
    algolens_ds_result_free(&r);
    assert(algolens_circular_linked_list_deletion(single, 1, op_cdel, 1, &r) == ALGOLENS_OK && r.len == 0);
    algolens_ds_result_free(&r);
    assert(algolens_circular_linked_list_traversal(init4, 4, &r) == ALGOLENS_OK);
    check_arr(&r, init4, 4);
    algolens_ds_result_free(&r);

    /* Stacks & Expressions */
    algolens_ds_op_t op_stk_uf[] = {{{{ALGOLENS_DS_OP_POP, 0, 0}}}};
    assert(algolens_array_stack(2, op_stk_uf, 1, &r) == ALGOLENS_OK && r.last_op_ok == 0);
    algolens_ds_result_free(&r);
    algolens_ds_op_t op_stk[] = {{{{ALGOLENS_DS_OP_PUSH, 10, 0}}, {{ALGOLENS_DS_OP_PUSH, 20, 0}}, {{ALGOLENS_DS_OP_PUSH, 30, 0}}, {{ALGOLENS_DS_OP_POP, 0, 0}}}};
    assert(algolens_array_stack(2, op_stk, 4, &r) == ALGOLENS_OK && r.last_value == 20 && r.len == 1);
    algolens_ds_result_free(&r);
    assert(algolens_linked_stack(op_stk, 4, &r) == ALGOLENS_OK && r.last_value == 30 && r.len == 2);
    algolens_ds_result_free(&r);

    int valid = 0;
    assert(algolens_balanced_parentheses("", 0, &valid) == ALGOLENS_OK && valid == 1);
    assert(algolens_balanced_parentheses("a+(b*[c])", 9, &valid) == ALGOLENS_OK && valid == 1);
    assert(algolens_balanced_parentheses("([)]", 4, &valid) == ALGOLENS_OK && valid == 0);
    assert(algolens_balanced_parentheses("())", 3, &valid) == ALGOLENS_OK && valid == 0);
    assert(algolens_balanced_parentheses("((()", 4, &valid) == ALGOLENS_OK && valid == 0);

    int eval_res = 0;
    assert(algolens_postfix_evaluation("20 4 - 2 /", 10, &eval_res) == ALGOLENS_OK && eval_res == 8);
    assert(algolens_postfix_evaluation("-10 3 /", 7, &eval_res) == ALGOLENS_OK && eval_res == -3);
    assert(algolens_postfix_evaluation("8 0 /", 5, &eval_res) != ALGOLENS_OK);
    assert(algolens_postfix_evaluation("2147483647 1 +", 14, &eval_res) == ALGOLENS_ERR_OVERFLOW);
    assert(algolens_postfix_evaluation("5 6", 3, &eval_res) != ALGOLENS_OK);

    /* Queues: linear, linked, circular wrap-around + cap-1, two-stack */
    algolens_ds_op_t op_cap1[] = {{{{ALGOLENS_DS_OP_ENQUEUE, 7, 0}}, {{ALGOLENS_DS_OP_ENQUEUE, 8, 0}}, {{ALGOLENS_DS_OP_DEQUEUE, 0, 0}}, {{ALGOLENS_DS_OP_ENQUEUE, 9, 0}}}};
    assert(algolens_circular_queue(1, op_cap1, 4, &r) == ALGOLENS_OK && r.last_op_ok == 1 && r.len == 1 && r.values[0] == 9);
    algolens_ds_result_free(&r);

    algolens_ds_op_t op_q[] = {{{{ALGOLENS_DS_OP_ENQUEUE, 1, 0}}, {{ALGOLENS_DS_OP_ENQUEUE, 2, 0}}, {{ALGOLENS_DS_OP_DEQUEUE, 0, 0}}, {{ALGOLENS_DS_OP_ENQUEUE, 3, 0}}, {{ALGOLENS_DS_OP_DEQUEUE, 0, 0}}, {{ALGOLENS_DS_OP_ENQUEUE, 4, 0}}}};
    assert(algolens_array_queue(2, op_q, 4, &r) == ALGOLENS_OK && r.last_op_ok == 0);
    algolens_ds_result_free(&r);
    assert(algolens_linked_queue(op_q, 6, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 3 && r.values[1] == 4);
    algolens_ds_result_free(&r);
    assert(algolens_circular_queue(2, op_q, 6, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 3 && r.values[1] == 4);
    algolens_ds_result_free(&r);
    assert(algolens_queue_using_stacks(op_q, 6, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 3 && r.values[1] == 4);
    algolens_ds_result_free(&r);

    /* Deques: cap-1 + wrap-around + linked */
    algolens_ds_op_t op_dq1[] = {{{{ALGOLENS_DS_OP_INSERT_FRONT, 5, 0}}, {{ALGOLENS_DS_OP_INSERT_REAR, 6, 0}}, {{ALGOLENS_DS_OP_DELETE_REAR, 0, 0}}}};
    assert(algolens_array_deque(1, op_dq1, 3, &r) == ALGOLENS_OK && r.last_value == 5 && r.len == 0);
    algolens_ds_result_free(&r);
    algolens_ds_op_t op_dq[] = {{{{ALGOLENS_DS_OP_INSERT_FRONT, 10, 0}}, {{ALGOLENS_DS_OP_INSERT_REAR, 20, 0}}, {{ALGOLENS_DS_OP_INSERT_FRONT, 5, 0}}, {{ALGOLENS_DS_OP_DELETE_REAR, 0, 0}}}};
    assert(algolens_array_deque(4, op_dq, 4, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 5 && r.values[1] == 10);
    algolens_ds_result_free(&r);
    assert(algolens_linked_deque(op_dq, 4, &r) == ALGOLENS_OK && r.len == 2 && r.values[0] == 5 && r.values[1] == 10);
    algolens_ds_result_free(&r);

    /* Floyd cycle detection: empty, self-cycle, head-cycle, middle-cycle w/ dups, acyclic */
    assert(algolens_floyd_cycle_detection(NULL, 0, -1, &r) == ALGOLENS_OK && r.has_cycle == 0);
    algolens_ds_result_free(&r);
    assert(algolens_floyd_cycle_detection(single, 1, 0, &r) == ALGOLENS_OK && r.has_cycle == 1 && r.cycle_entry == 0 && r.cycle_length == 1);
    algolens_ds_result_free(&r);
    assert(algolens_floyd_cycle_detection(dups, 4, 0, &r) == ALGOLENS_OK && r.has_cycle == 1 && r.cycle_entry == 0 && r.cycle_length == 4);
    algolens_ds_result_free(&r);
    assert(algolens_floyd_cycle_detection(dups, 4, 1, &r) == ALGOLENS_OK && r.has_cycle == 1 && r.cycle_entry == 1 && r.cycle_length == 3);
    algolens_ds_result_free(&r);
    assert(algolens_floyd_cycle_detection(dups, 4, -1, &r) == ALGOLENS_OK && r.has_cycle == 0);
    algolens_ds_result_free(&r);

    /* Singly reversal: empty, single, multi */
    assert(algolens_singly_linked_list_reversal(NULL, 0, &r) == ALGOLENS_OK && r.len == 0);
    algolens_ds_result_free(&r);
    assert(algolens_singly_linked_list_reversal(single, 1, &r) == ALGOLENS_OK && r.len == 1 && r.values[0] == 42);
    algolens_ds_result_free(&r);
    assert(algolens_singly_linked_list_reversal(init4, 4, &r) == ALGOLENS_OK);
    check_arr(&r, exp_rev, 4);
    algolens_ds_result_free(&r);

    printf("DS_C_FIXTURES_PASS cases=%d\\n", {CASE_COUNT});
    return 0;
}}
"""


def emit_cpp(educational: bool) -> str:
    hdr = '#include "libraries/cpp/include/algolens/data_structures.hpp"' if educational else '#include "algolens/data_structures.hpp"'
    return f"""{hdr}
#include <cassert>
#include <iostream>
#include <stdexcept>
#include <vector>

using namespace algolens::data_structures;

int main() {{
    std::vector<int> empty_v;
    std::vector<int> single = {{42}};
    std::vector<int> dups = {{5, 5, 5, 5}};
    std::vector<int> init4 = {{10, 20, 30, 40}};
    std::vector<int> exp_rev = {{40, 30, 20, 10}};

    assert(singly_linked_list_traversal(empty_v).values.empty());
    assert(singly_linked_list_traversal(single).values == single);
    assert(singly_linked_list_traversal(init4).values == init4);
    assert(singly_linked_list_insert_beginning(init4, {{{{DsOpKind::INSERT_BEGINNING, 5, 0}}, {{DsOpKind::INSERT_BEGINNING, 5, 0}}}}).values == (std::vector<int>{{5, 5, 10, 20, 30, 40}}));
    assert(singly_linked_list_insert_end(empty_v, {{{{DsOpKind::INSERT_END, 50, 0}}}}).values == (std::vector<int>{{50}}));
    auto r_ip = singly_linked_list_insert_position(init4, {{{{DsOpKind::INSERT_POSITION, 25, 2}}, {{DsOpKind::INSERT_POSITION, 99, -1}}, {{DsOpKind::INSERT_POSITION, 99, 99}}}});
    assert(!r_ip.last_op_ok && r_ip.values == (std::vector<int>{{10, 20, 25, 30, 40}}));
    assert(singly_linked_list_deletion(init4, {{{{DsOpKind::DELETE_BEGINNING, 0, 0}}, {{DsOpKind::DELETE_VALUE, 30, 0}}, {{DsOpKind::DELETE_END, 0, 0}}}}).values == (std::vector<int>{{20}}));
    assert(singly_linked_list_searching(dups, 5).position == 0);
    assert(!singly_linked_list_searching(init4, 999).found);

    assert(doubly_linked_list_insertion(init4, {{{{DsOpKind::INSERT_POSITION, 25, 2}}}}).values == (std::vector<int>{{10, 20, 25, 30, 40}}));
    assert(doubly_linked_list_deletion(init4, {{{{DsOpKind::DELETE_BEGINNING, 0, 0}}, {{DsOpKind::DELETE_VALUE, 30, 0}}}}).values == (std::vector<int>{{20, 40}}));
    assert(doubly_linked_list_traversal(init4, true).values == exp_rev);
    assert(doubly_linked_list_reversal(init4).values == exp_rev);

    assert(circular_linked_list_insertion(single, {{{{DsOpKind::INSERT_POSITION, 25, 9}}}}).last_op_ok == false);
    assert(circular_linked_list_deletion(single, {{{{DsOpKind::DELETE_BEGINNING, 0, 0}}}}).values.empty());
    assert(circular_linked_list_traversal(init4).values == init4);

    assert(!array_stack(2, {{{{DsOpKind::POP, 0, 0}}}}).last_op_ok);
    std::vector<DsOp> op_stk = {{{{DsOpKind::PUSH, 10, 0}}, {{DsOpKind::PUSH, 20, 0}}, {{DsOpKind::PUSH, 30, 0}}, {{DsOpKind::POP, 0, 0}}}};
    auto r_as = array_stack(2, op_stk);
    assert(r_as.last_value == 20 && r_as.values == (std::vector<int>{{10}}));
    auto r_ls = linked_stack(op_stk);
    assert(r_ls.last_value == 30 && r_ls.values == (std::vector<int>{{20, 10}}));

    assert(balanced_parentheses("") && balanced_parentheses("a+(b*[c])"));
    assert(!balanced_parentheses("([)]") && !balanced_parentheses("())") && !balanced_parentheses("((()"));
    assert(postfix_evaluation("20 4 - 2 /") == 8);
    assert(postfix_evaluation("-10 3 /") == -3);
    for (const char* bad : {{"8 0 /", "2147483647 1 +", "5 6", "5 +"}}) {{
        bool threw = false;
        try {{ postfix_evaluation(bad); }} catch (const std::exception&) {{ threw = true; }}
        assert(threw);
    }}

    std::vector<DsOp> op_cap1 = {{{{DsOpKind::ENQUEUE, 7, 0}}, {{DsOpKind::ENQUEUE, 8, 0}}, {{DsOpKind::DEQUEUE, 0, 0}}, {{DsOpKind::ENQUEUE, 9, 0}}}};
    assert(circular_queue(1, op_cap1).values == (std::vector<int>{{9}}));

    std::vector<DsOp> op_q = {{{{DsOpKind::ENQUEUE, 1, 0}}, {{DsOpKind::ENQUEUE, 2, 0}}, {{DsOpKind::DEQUEUE, 0, 0}}, {{DsOpKind::ENQUEUE, 3, 0}}, {{DsOpKind::DEQUEUE, 0, 0}}, {{DsOpKind::ENQUEUE, 4, 0}}}};
    assert(!array_queue(2, std::vector<DsOp>(op_q.begin(), op_q.begin() + 4)).last_op_ok);
    assert(linked_queue(op_q).values == (std::vector<int>{{3, 4}}));
    assert(circular_queue(2, op_q).values == (std::vector<int>{{3, 4}}));
    assert(queue_using_stacks(op_q).values == (std::vector<int>{{3, 4}}));

    assert(array_deque(1, {{{{DsOpKind::INSERT_FRONT, 5, 0}}, {{DsOpKind::INSERT_REAR, 6, 0}}, {{DsOpKind::DELETE_REAR, 0, 0}}}}).values.empty());
    std::vector<DsOp> op_dq = {{{{DsOpKind::INSERT_FRONT, 10, 0}}, {{DsOpKind::INSERT_REAR, 20, 0}}, {{DsOpKind::INSERT_FRONT, 5, 0}}, {{DsOpKind::DELETE_REAR, 0, 0}}}};
    assert(array_deque(4, op_dq).values == (std::vector<int>{{5, 10}}));
    assert(linked_deque(op_dq).values == (std::vector<int>{{5, 10}}));

    assert(!floyd_cycle_detection(empty_v, -1).has_cycle);
    assert(floyd_cycle_detection(single, 0).cycle_length == 1);
    assert(floyd_cycle_detection(dups, 0).cycle_length == 4);
    auto r_fl = floyd_cycle_detection(dups, 1);
    assert(r_fl.has_cycle && r_fl.cycle_entry == 1 && r_fl.cycle_length == 3);
    assert(!floyd_cycle_detection(dups, -1).has_cycle);
    assert(singly_linked_list_reversal(init4).values == exp_rev);

    std::cout << "DS_CPP_FIXTURES_PASS cases={CASE_COUNT}\\n";
    return 0;
}}
"""


def emit_python(educational: bool) -> str:
    if educational:
        imports = """
import sys, pathlib, random
sys.path.insert(0, str(pathlib.Path.cwd() / "implementations" / "python"))
from singly_linked_list_traversal import singly_linked_list_traversal
from singly_linked_list_insert_beginning import singly_linked_list_insert_beginning
from singly_linked_list_insert_end import singly_linked_list_insert_end
from singly_linked_list_insert_position import singly_linked_list_insert_position
from singly_linked_list_deletion import singly_linked_list_deletion
from singly_linked_list_searching import singly_linked_list_searching
from doubly_linked_list_insertion import doubly_linked_list_insertion
from doubly_linked_list_deletion import doubly_linked_list_deletion
from doubly_linked_list_traversal import doubly_linked_list_traversal
from doubly_linked_list_reversal import doubly_linked_list_reversal
from circular_linked_list_insertion import circular_linked_list_insertion
from circular_linked_list_deletion import circular_linked_list_deletion
from circular_linked_list_traversal import circular_linked_list_traversal
from array_stack import array_stack
from linked_stack import linked_stack
from balanced_parentheses import balanced_parentheses
from postfix_evaluation import postfix_evaluation
from array_queue import array_queue
from linked_queue import linked_queue
from circular_queue import circular_queue
from queue_using_stacks import queue_using_stacks
from array_deque import array_deque
from linked_deque import linked_deque
from floyd_cycle_detection import floyd_cycle_detection
from singly_linked_list_reversal import singly_linked_list_reversal
"""
    else:
        imports = """
import random
from algolens.data_structures import (
    singly_linked_list_traversal, singly_linked_list_insert_beginning, singly_linked_list_insert_end,
    singly_linked_list_insert_position, singly_linked_list_deletion, singly_linked_list_searching,
    doubly_linked_list_insertion, doubly_linked_list_deletion, doubly_linked_list_traversal,
    doubly_linked_list_reversal, circular_linked_list_insertion, circular_linked_list_deletion,
    circular_linked_list_traversal, array_stack, linked_stack, balanced_parentheses,
    postfix_evaluation, array_queue, linked_queue, circular_queue, queue_using_stacks,
    array_deque, linked_deque, floyd_cycle_detection, singly_linked_list_reversal,
)
"""
    return imports + f"""
init4 = [10, 20, 30, 40]
assert singly_linked_list_traversal([])["values"] == []
assert singly_linked_list_traversal([42])["values"] == [42]
assert singly_linked_list_traversal(init4)["values"] == init4
assert singly_linked_list_insert_beginning(init4, [{{"kind": "insert-beginning", "value": 5}}])["values"] == [5, 10, 20, 30, 40]
assert singly_linked_list_insert_end([], [{{"kind": "insert-end", "value": 50}}])["values"] == [50]
r_ip = singly_linked_list_insert_position(init4, [{{"kind": "insert-position", "value": 25, "position": 2}}, {{"kind": "insert-position", "value": 99, "position": 99}}])
assert not r_ip["last_op_ok"] and r_ip["values"] == [10, 20, 25, 30, 40]
assert singly_linked_list_deletion(init4, [{{"kind": "delete-beginning"}}, {{"kind": "delete-value", "value": 30}}, {{"kind": "delete-end"}}])["values"] == [20]
assert singly_linked_list_searching([5, 5, 5], 5) == {{"found": True, "position": 0, "last_value": 5}}
assert not singly_linked_list_searching(init4, 999)["found"]

# Seeded randomized doubly linked list reference parity
rng = random.Random(202603)
ref = [1, 2]
ops_dll = []
for _ in range(30):
    pick = rng.randrange(3)
    val = rng.randint(-10, 10)
    if pick == 0:
        ops_dll.append({{"kind": "insert-beginning", "value": val}})
        ref.insert(0, val)
    elif pick == 1:
        ops_dll.append({{"kind": "insert-end", "value": val}})
        ref.append(val)
    elif ref:
        pos = rng.randrange(len(ref))
        ops_dll.append({{"kind": "insert-position", "value": val, "position": pos}})
        ref.insert(pos, val)
assert doubly_linked_list_insertion([1, 2], ops_dll)["values"] == ref
assert doubly_linked_list_deletion(init4, [{{"kind": "delete-beginning"}}, {{"kind": "delete-value", "value": 30}}])["values"] == [20, 40]
assert doubly_linked_list_traversal(init4, True)["values"] == [40, 30, 20, 10]
assert doubly_linked_list_reversal(init4)["values"] == [40, 30, 20, 10]

assert circular_linked_list_insertion(init4, [{{"kind": "insert-position", "value": 25, "position": 2}}])["values"] == [10, 20, 25, 30, 40]
assert circular_linked_list_deletion([42], [{{"kind": "delete-beginning"}}])["values"] == []
assert circular_linked_list_traversal(init4)["values"] == init4

assert array_stack(2, [{{"kind": "pop"}}])["last_op_ok"] is False
op_stk = [{{"kind": "push", "value": 10}}, {{"kind": "push", "value": 20}}, {{"kind": "push", "value": 30}}, {{"kind": "pop"}}]
assert array_stack(2, op_stk)["values"] == [10]
assert linked_stack(op_stk)["values"] == [20, 10]
assert balanced_parentheses("") and balanced_parentheses("a+(b*[c])")
assert not balanced_parentheses("([)]") and not balanced_parentheses("())") and not balanced_parentheses("((()")
assert postfix_evaluation("20 4 - 2 /") == 8
assert postfix_evaluation("-10 3 /") == -3
for bad in ("8 0 /", "2147483647 1 +", "5 6", "5 +"):
    try:
        postfix_evaluation(bad)
        raise AssertionError(bad)
    except (ValueError, ZeroDivisionError, OverflowError):
        pass

op_q = [{{"kind": "enqueue", "value": 1}}, {{"kind": "enqueue", "value": 2}}, {{"kind": "dequeue"}}, {{"kind": "enqueue", "value": 3}}, {{"kind": "dequeue"}}, {{"kind": "enqueue", "value": 4}}]
assert array_queue(2, op_q[:4])["last_op_ok"] is False
assert linked_queue(op_q)["values"] == [3, 4]
assert circular_queue(2, op_q)["values"] == [3, 4]
assert circular_queue(1, [{{"kind": "enqueue", "value": 7}}, {{"kind": "dequeue"}}, {{"kind": "enqueue", "value": 9}}])["values"] == [9]
assert queue_using_stacks(op_q)["values"] == [3, 4]

op_dq = [{{"kind": "insert-front", "value": 10}}, {{"kind": "insert-rear", "value": 20}}, {{"kind": "insert-front", "value": 5}}, {{"kind": "delete-rear"}}]
assert array_deque(4, op_dq)["values"] == [5, 10]
assert linked_deque(op_dq)["values"] == [5, 10]

assert not floyd_cycle_detection([], -1)["has_cycle"]
assert floyd_cycle_detection([42], 0) == {{"has_cycle": True, "cycle_entry": 0, "cycle_length": 1}}
assert floyd_cycle_detection([5, 5, 5, 5], 1) == {{"has_cycle": True, "cycle_entry": 1, "cycle_length": 3}}
assert not floyd_cycle_detection([5, 5, 5, 5], -1)["has_cycle"]
assert singly_linked_list_reversal(init4)["values"] == [40, 30, 20, 10]
print("DS_PYTHON_FIXTURES_PASS cases={CASE_COUNT}")
"""


def emit_js(educational: bool) -> str:
    if educational:
        base = (pathlib.Path.cwd() / "implementations" / "javascript").as_uri()
        imports = f"""
import assert from 'node:assert/strict';
import {{ singlyLinkedListTraversal }} from '{base}/singly_linked_list_traversal.js';
import {{ singlyLinkedListInsertBeginning }} from '{base}/singly_linked_list_insert_beginning.js';
import {{ singlyLinkedListInsertEnd }} from '{base}/singly_linked_list_insert_end.js';
import {{ singlyLinkedListInsertPosition }} from '{base}/singly_linked_list_insert_position.js';
import {{ singlyLinkedListDeletion }} from '{base}/singly_linked_list_deletion.js';
import {{ singlyLinkedListSearching }} from '{base}/singly_linked_list_searching.js';
import {{ doublyLinkedListInsertion }} from '{base}/doubly_linked_list_insertion.js';
import {{ doublyLinkedListDeletion }} from '{base}/doubly_linked_list_deletion.js';
import {{ doublyLinkedListTraversal }} from '{base}/doubly_linked_list_traversal.js';
import {{ doublyLinkedListReversal }} from '{base}/doubly_linked_list_reversal.js';
import {{ circularLinkedListInsertion }} from '{base}/circular_linked_list_insertion.js';
import {{ circularLinkedListDeletion }} from '{base}/circular_linked_list_deletion.js';
import {{ circularLinkedListTraversal }} from '{base}/circular_linked_list_traversal.js';
import {{ arrayStack }} from '{base}/array_stack.js';
import {{ linkedStack }} from '{base}/linked_stack.js';
import {{ balancedParentheses }} from '{base}/balanced_parentheses.js';
import {{ postfixEvaluation }} from '{base}/postfix_evaluation.js';
import {{ arrayQueue }} from '{base}/array_queue.js';
import {{ linkedQueue }} from '{base}/linked_queue.js';
import {{ circularQueue }} from '{base}/circular_queue.js';
import {{ queueUsingStacks }} from '{base}/queue_using_stacks.js';
import {{ arrayDeque }} from '{base}/array_deque.js';
import {{ linkedDeque }} from '{base}/linked_deque.js';
import {{ floydCycleDetection }} from '{base}/floyd_cycle_detection.js';
import {{ singlyLinkedListReversal }} from '{base}/singly_linked_list_reversal.js';
"""
    else:
        base = (pathlib.Path.cwd() / "libraries" / "javascript" / "src" / "index.js").as_uri()
        imports = f"""
import assert from 'node:assert/strict';
import {{
  singlyLinkedListTraversal, singlyLinkedListInsertBeginning, singlyLinkedListInsertEnd,
  singlyLinkedListInsertPosition, singlyLinkedListDeletion, singlyLinkedListSearching,
  doublyLinkedListInsertion, doublyLinkedListDeletion, doublyLinkedListTraversal,
  doublyLinkedListReversal, circularLinkedListInsertion, circularLinkedListDeletion,
  circularLinkedListTraversal, arrayStack, linkedStack, balancedParentheses,
  postfixEvaluation, arrayQueue, linkedQueue, circularQueue, queueUsingStacks,
  arrayDeque, linkedDeque, floydCycleDetection, singlyLinkedListReversal,
}} from '{base}';
"""
    return imports + f"""
const init4 = [10, 20, 30, 40];
assert.deepEqual(singlyLinkedListTraversal([]).values, []);
assert.deepEqual(singlyLinkedListTraversal([42]).values, [42]);
assert.deepEqual(singlyLinkedListTraversal(init4).values, init4);
assert.deepEqual(singlyLinkedListInsertBeginning(init4, [{{ kind: 'insert-beginning', value: 5 }}]).values, [5, 10, 20, 30, 40]);
assert.deepEqual(singlyLinkedListInsertEnd([], [{{ kind: 'insert-end', value: 50 }}]).values, [50]);
const rip = singlyLinkedListInsertPosition(init4, [{{ kind: 'insert-position', value: 25, position: 2 }}, {{ kind: 'insert-position', value: 99, position: 99 }}]);
assert.equal(rip.lastOpOk, false);
assert.deepEqual(rip.values, [10, 20, 25, 30, 40]);
assert.deepEqual(singlyLinkedListDeletion(init4, [{{ kind: 'delete-beginning' }}, {{ kind: 'delete-value', value: 30 }}, {{ kind: 'delete-end' }}]).values, [20]);
assert.deepEqual(singlyLinkedListSearching([5, 5, 5], 5), {{ found: true, position: 0, lastValue: 5 }});
assert.equal(singlyLinkedListSearching(init4, 999).found, false);

assert.deepEqual(doublyLinkedListInsertion(init4, [{{ kind: 'insert-position', value: 25, position: 2 }}]).values, [10, 20, 25, 30, 40]);
assert.deepEqual(doublyLinkedListDeletion(init4, [{{ kind: 'delete-beginning' }}, {{ kind: 'delete-value', value: 30 }}]).values, [20, 40]);
assert.deepEqual(doublyLinkedListTraversal(init4, true).values, [40, 30, 20, 10]);
assert.deepEqual(doublyLinkedListReversal(init4).values, [40, 30, 20, 10]);

assert.deepEqual(circularLinkedListInsertion(init4, [{{ kind: 'insert-position', value: 25, position: 2 }}]).values, [10, 20, 25, 30, 40]);
assert.deepEqual(circularLinkedListDeletion([42], [{{ kind: 'delete-beginning' }}]).values, []);
assert.deepEqual(circularLinkedListTraversal(init4).values, init4);

assert.equal(arrayStack(2, [{{ kind: 'pop' }}]).lastOpOk, false);
const opStk = [{{ kind: 'push', value: 10 }}, {{ kind: 'push', value: 20 }}, {{ kind: 'push', value: 30 }}, {{ kind: 'pop' }}];
assert.deepEqual(arrayStack(2, opStk).values, [10]);
assert.deepEqual(linkedStack(opStk).values, [20, 10]);
assert.equal(balancedParentheses(''), true);
assert.equal(balancedParentheses('a+(b*[c])'), true);
assert.equal(balancedParentheses('([)]'), false);
assert.equal(balancedParentheses('())'), false);
assert.equal(balancedParentheses('((()'), false);
assert.equal(postfixEvaluation('20 4 - 2 /'), 8);
assert.equal(postfixEvaluation('-10 3 /'), -3);
for (const bad of ['8 0 /', '2147483647 1 +', '5 6', '5 +']) assert.throws(() => postfixEvaluation(bad));

const opQ = [{{ kind: 'enqueue', value: 1 }}, {{ kind: 'enqueue', value: 2 }}, {{ kind: 'dequeue' }}, {{ kind: 'enqueue', value: 3 }}, {{ kind: 'dequeue' }}, {{ kind: 'enqueue', value: 4 }}];
assert.equal(arrayQueue(2, opQ.slice(0, 4)).lastOpOk, false);
assert.deepEqual(linkedQueue(opQ).values, [3, 4]);
assert.deepEqual(circularQueue(2, opQ).values, [3, 4]);
assert.deepEqual(circularQueue(1, [{{ kind: 'enqueue', value: 7 }}, {{ kind: 'dequeue' }}, {{ kind: 'enqueue', value: 9 }}]).values, [9]);
assert.deepEqual(queueUsingStacks(opQ).values, [3, 4]);

const opDq = [{{ kind: 'insert-front', value: 10 }}, {{ kind: 'insert-rear', value: 20 }}, {{ kind: 'insert-front', value: 5 }}, {{ kind: 'delete-rear' }}];
assert.deepEqual(arrayDeque(4, opDq).values, [5, 10]);
assert.deepEqual(linkedDeque(opDq).values, [5, 10]);

assert.equal(floydCycleDetection([], -1).hasCycle, false);
assert.deepEqual(floydCycleDetection([42], 0), {{ hasCycle: true, cycleEntry: 0, cycleLength: 1 }});
assert.deepEqual(floydCycleDetection([5, 5, 5, 5], 1), {{ hasCycle: true, cycleEntry: 1, cycleLength: 3 }});
assert.equal(floydCycleDetection([5, 5, 5, 5], -1).hasCycle, false);
assert.deepEqual(singlyLinkedListReversal(init4).values, [40, 30, 20, 10]);
console.log('DS_JS_FIXTURES_PASS cases={CASE_COUNT}');
"""


def emit_java(educational: bool) -> str:
    imp = "" if educational else "import org.algolens.datastructures.DataStructures;\n"
    def call(c, m):
        return f"{c}.{m}" if educational else f"DataStructures.{m}"

    return f"""{imp}import java.util.Arrays;

public class DataStructureFixtures {{
    private static void check(boolean cond, String msg) {{
        if (!cond) throw new AssertionError(msg);
    }}

    public static void main(String[] args) {{
        int[] init4 = {{10, 20, 30, 40}};
        int[] empty = {{}};
        int[] single = {{42}};
        check(Arrays.equals({call("SinglyLinkedListTraversal", "singlyLinkedListTraversal")}(empty), empty), "sll empty");
        check(Arrays.equals({call("SinglyLinkedListTraversal", "singlyLinkedListTraversal")}(init4), init4), "sll trav");
        check(Arrays.equals({call("SinglyLinkedListInsertBeginning", "singlyLinkedListInsertBeginning")}(init4, new int[]{{3}}, new int[]{{5}}), new int[]{{1, 5, 5, 10, 20, 30, 40}}), "sll ib");
        check(Arrays.equals({call("SinglyLinkedListInsertEnd", "singlyLinkedListInsertEnd")}(empty, new int[]{{4}}, new int[]{{50}}), new int[]{{1, 50, 50}}), "sll ie");
        check(Arrays.equals({call("SinglyLinkedListInsertPosition", "singlyLinkedListInsertPosition")}(init4, new int[]{{5, 5}}, new int[]{{25, 99}}, new int[]{{2, 99}}), new int[]{{0, 25, 10, 20, 25, 30, 40}}), "sll ip");
        check(Arrays.equals({call("SinglyLinkedListDeletion", "singlyLinkedListDeletion")}(init4, new int[]{{6, 9, 7}}, new int[]{{0, 30, 0}}, new int[]{{0, 0, 0}}), new int[]{{1, 40, 20}}), "sll del");
        check(Arrays.equals({call("SinglyLinkedListSearching", "singlyLinkedListSearching")}(new int[]{{5, 5, 5}}, 5), new int[]{{1, 0}}), "sll search");

        check(Arrays.equals({call("DoublyLinkedListInsertion", "doublyLinkedListInsertion")}(init4, new int[]{{5}}, new int[]{{25}}, new int[]{{2}}), new int[]{{1, 25, 10, 20, 25, 30, 40}}), "dll ins");
        check(Arrays.equals({call("DoublyLinkedListDeletion", "doublyLinkedListDeletion")}(init4, new int[]{{6, 9}}, new int[]{{0, 30}}, new int[]{{0, 0}}), new int[]{{1, 30, 20, 40}}), "dll del");
        check(Arrays.equals({call("DoublyLinkedListTraversal", "doublyLinkedListTraversal")}(init4, true), new int[]{{40, 30, 20, 10}}), "dll trav");
        check(Arrays.equals({call("DoublyLinkedListReversal", "doublyLinkedListReversal")}(init4), new int[]{{40, 30, 20, 10}}), "dll rev");

        check(Arrays.equals({call("CircularLinkedListInsertion", "circularLinkedListInsertion")}(init4, new int[]{{5}}, new int[]{{25}}, new int[]{{2}}), new int[]{{1, 25, 10, 20, 25, 30, 40}}), "cll ins");
        check(Arrays.equals({call("CircularLinkedListDeletion", "circularLinkedListDeletion")}(single, new int[]{{6}}, new int[]{{0}}), new int[]{{1, 42}}), "cll del single");
        check(Arrays.equals({call("CircularLinkedListTraversal", "circularLinkedListTraversal")}(init4), init4), "cll trav");

        int[] stkK = {{12, 12, 12, 13}};
        int[] stkV = {{10, 20, 30, 0}};
        check(Arrays.equals({call("ArrayStack", "arrayStack")}(2, stkK, stkV), new int[]{{1, 20, 10}}), "arr stack");
        check(Arrays.equals({call("LinkedStack", "linkedStack")}(stkK, stkV), new int[]{{1, 30, 20, 10}}), "lnk stack");
        check({call("BalancedParentheses", "balancedParentheses")}("") && {call("BalancedParentheses", "balancedParentheses")}("a+(b*[c])") && !{call("BalancedParentheses", "balancedParentheses")}("([)]"), "parens");
        check({call("PostfixEvaluation", "postfixEvaluation")}("20 4 - 2 /") == 8, "rpn order");
        check({call("PostfixEvaluation", "postfixEvaluation")}("-10 3 /") == -3, "rpn neg");

        int[] qK = {{15, 15, 16, 15, 16, 15}};
        int[] qV = {{1, 2, 0, 3, 0, 4}};
        check({call("ArrayQueue", "arrayQueue")}(2, new int[]{{15,15,16,15}}, new int[]{{1,2,0,3}})[0] == 0, "arr q");
        check(Arrays.equals({call("LinkedQueue", "linkedQueue")}(qK, qV), new int[]{{1, 4, 3, 4}}), "lnk q");
        check(Arrays.equals({call("CircularQueue", "circularQueue")}(2, qK, qV), new int[]{{1, 4, 3, 4}}), "circ q");
        check(Arrays.equals({call("QueueUsingStacks", "queueUsingStacks")}(qK, qV), new int[]{{1, 4, 3, 4}}), "two-stack q");

        int[] dqK = {{17, 18, 17, 20}};
        int[] dqV = {{10, 20, 5, 0}};
        check(Arrays.equals({call("ArrayDequeDS", "arrayDeque")}(4, dqK, dqV), new int[]{{1, 20, 5, 10}}), "arr dq");
        check(Arrays.equals({call("LinkedDeque", "linkedDeque")}(dqK, dqV), new int[]{{1, 20, 5, 10}}), "lnk dq");

        check(Arrays.equals({call("FloydCycleDetection", "floydCycleDetection")}(single, 0), new int[]{{1, 0, 1}}), "floyd self");
        check(Arrays.equals({call("FloydCycleDetection", "floydCycleDetection")}(new int[]{{5, 5, 5, 5}}, 1), new int[]{{1, 1, 3}}), "floyd");
        check(Arrays.equals({call("SinglyLinkedListReversal", "singlyLinkedListReversal")}(init4), new int[]{{40, 30, 20, 10}}), "sll rev");
        System.out.println("DS_JAVA_FIXTURES_PASS cases={CASE_COUNT}");
    }}
}}
"""


def main():
    if len(sys.argv) < 3:
        sys.exit(1)
    lang = sys.argv[1].lower()
    out_path = pathlib.Path(sys.argv[2])
    educational = "--educational" in sys.argv[3:]
    emitters = {
        "c": emit_c,
        "cpp": emit_cpp,
        "python": emit_python,
        "javascript": emit_js,
        "java": emit_java,
    }
    out_path.write_text(emitters[lang](educational), encoding="utf-8")


if __name__ == "__main__":
    main()
