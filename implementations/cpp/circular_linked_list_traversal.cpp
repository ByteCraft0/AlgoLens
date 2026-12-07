#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>
#include <vector>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    Node* next = nullptr;
    explicit Node(int v) : data(v) {}
};
} // namespace

DsResult circular_linked_list_traversal(const std::vector<int>& initial) {
    DsResult res;
    std::vector<std::unique_ptr<Node>> arena;
    Node* head = nullptr;
    Node* tail = nullptr;
    for (int v : initial) {
        arena.push_back(std::make_unique<Node>(v));
        Node* p = arena.back().get();
        if (!head) { head = p; tail = p; p->next = p; }
        else { tail->next = p; tail = p; tail->next = head; }
    }
    if (head) {
        Node* p = head;
        std::size_t count = 0;
        do {
            res.values.push_back(p->data);
            p = p->next;
            count++;
        } while (p != head && count < initial.size());
    }
    return res;
}

}} // namespace algolens::data_structures
