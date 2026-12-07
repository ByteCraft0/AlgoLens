#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <memory>
#include <vector>

namespace algolens { namespace data_structures {

namespace {
struct Node {
    int data;
    Node* prev = nullptr;
    Node* next = nullptr;
    explicit Node(int v) : data(v) {}
};
} // namespace

DsResult doubly_linked_list_reversal(const std::vector<int>& initial) {
    DsResult res;
    std::vector<std::unique_ptr<Node>> arena;
    Node* head = nullptr;
    Node* tail = nullptr;
    for (int v : initial) {
        arena.push_back(std::make_unique<Node>(v));
        Node* node = arena.back().get();
        node->prev = tail;
        if (!head) head = node;
        else tail->next = node;
        tail = node;
    }
    Node* curr = head;
    while (curr != nullptr) {
        Node* tmp = curr->next;
        curr->next = curr->prev;
        curr->prev = tmp;
        curr = tmp;
    }
    std::swap(head, tail);
    for (Node* p = head; p != nullptr; p = p->next) res.values.push_back(p->data);
    return res;
}

}} // namespace algolens::data_structures
