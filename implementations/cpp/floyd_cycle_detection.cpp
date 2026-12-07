#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>
#include <stdexcept>
#include <vector>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    Node* next = nullptr;
    explicit Node(int v) : data(v) {}
};
} // namespace

DsResult floyd_cycle_detection(const std::vector<int>& values, int cycle_entry_index) {
    DsResult res;
    if (values.empty()) return res;
    if (cycle_entry_index >= static_cast<int>(values.size())) {
        throw std::invalid_argument("Invalid cycle entry index");
    }
    std::vector<std::unique_ptr<Node>> pool;
    pool.reserve(values.size());
    for (std::size_t i = 0; i < values.size(); ++i) {
        pool.push_back(std::make_unique<Node>(values[i]));
        if (i > 0) pool[i - 1]->next = pool[i].get();
    }
    if (cycle_entry_index >= 0) {
        pool.back()->next = pool[static_cast<std::size_t>(cycle_entry_index)].get();
    }

    Node* head = pool[0].get();
    Node* slow = head;
    Node* fast = head;
    bool met = false;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) { met = true; break; }
    }
    if (met) {
        res.has_cycle = true;
        Node* entry = head;
        int entry_pos = 0;
        while (entry != slow) {
            entry = entry->next;
            slow = slow->next;
            entry_pos++;
        }
        res.cycle_entry = entry_pos;
        int clen = 1;
        for (Node* w = entry->next; w != entry; w = w->next) clen++;
        res.cycle_length = clen;
    }
    return res;
}

}} // namespace algolens::data_structures
