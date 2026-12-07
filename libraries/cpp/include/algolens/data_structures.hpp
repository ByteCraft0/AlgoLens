#ifndef ALGOLENS_CPP_DATA_STRUCTURES_HPP
#define ALGOLENS_CPP_DATA_STRUCTURES_HPP

#include <cstddef>
#include <vector>
#include <string>

namespace algolens {
namespace data_structures {

enum class DsOpKind {
    TRAVERSE = 1,
    TRAVERSE_BACKWARD = 2,
    INSERT_BEGINNING = 3,
    INSERT_END = 4,
    INSERT_POSITION = 5,
    DELETE_BEGINNING = 6,
    DELETE_END = 7,
    DELETE_POSITION = 8,
    DELETE_VALUE = 9,
    SEARCH = 10,
    REVERSE = 11,
    PUSH = 12,
    POP = 13,
    PEEK = 14,
    ENQUEUE = 15,
    DEQUEUE = 16,
    INSERT_FRONT = 17,
    INSERT_REAR = 18,
    DELETE_FRONT = 19,
    DELETE_REAR = 20,
    PEEK_FRONT = 21,
    PEEK_REAR = 22
};

struct DsOp {
    DsOpKind kind;
    int value = 0;
    int position = 0;
};

struct DsResult {
    std::vector<int> values;
    int last_value = 0;
    bool last_op_ok = true;
    bool found = false;
    int position = -1;
    bool has_cycle = false;
    int cycle_entry = -1;
    int cycle_length = 0;
};

DsResult singly_linked_list_traversal(const std::vector<int>& initial);
DsResult singly_linked_list_insert_beginning(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult singly_linked_list_insert_end(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult singly_linked_list_insert_position(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult singly_linked_list_deletion(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult singly_linked_list_searching(const std::vector<int>& initial, int target);

DsResult doubly_linked_list_insertion(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult doubly_linked_list_deletion(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult doubly_linked_list_traversal(const std::vector<int>& initial, bool backward);
DsResult doubly_linked_list_reversal(const std::vector<int>& initial);

DsResult circular_linked_list_insertion(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult circular_linked_list_deletion(const std::vector<int>& initial, const std::vector<DsOp>& ops);
DsResult circular_linked_list_traversal(const std::vector<int>& initial);

DsResult array_stack(std::size_t capacity, const std::vector<DsOp>& ops);
DsResult linked_stack(const std::vector<DsOp>& ops);
bool balanced_parentheses(const std::string& expr);
int postfix_evaluation(const std::string& expr);

DsResult array_queue(std::size_t capacity, const std::vector<DsOp>& ops);
DsResult linked_queue(const std::vector<DsOp>& ops);
DsResult circular_queue(std::size_t capacity, const std::vector<DsOp>& ops);
DsResult queue_using_stacks(const std::vector<DsOp>& ops);

DsResult array_deque(std::size_t capacity, const std::vector<DsOp>& ops);
DsResult linked_deque(const std::vector<DsOp>& ops);

DsResult floyd_cycle_detection(const std::vector<int>& values, int cycle_entry_index);
DsResult singly_linked_list_reversal(const std::vector<int>& initial);

} // namespace data_structures
} // namespace algolens

#endif
