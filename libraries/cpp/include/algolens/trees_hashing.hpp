#ifndef ALGOLENS_CPP_TREES_HASHING_HPP
#define ALGOLENS_CPP_TREES_HASHING_HPP

#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace algolens {
namespace trees_hashing {

enum class ThOpKind {
    INSERT = 1,
    DELETE_KEY = 2,
    SEARCH = 3,
    EXTRACT = 4,
    PEEK = 5,
    RANGE_QUERY = 6,
    POINT_UPDATE = 7,
    PREFIX_QUERY = 8
};

struct ThOp {
    ThOpKind kind;
    int value = 0;
    int arg2 = 0;
};

struct ThResult {
    std::vector<int> values;
    int last_value = 0;
    bool last_op_ok = true;
    bool found = false;
    std::int64_t sum_value = 0;
    std::vector<std::string> words;
};

// A. Binary Trees (6)
ThResult binary_tree_preorder(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);
ThResult binary_tree_inorder(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);
ThResult binary_tree_postorder(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);
ThResult binary_tree_level_order(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);
ThResult binary_tree_height(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);
ThResult binary_tree_diameter(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);

// B. Binary Search Trees (4)
ThResult bst_insertion(const std::vector<int>& initial, const std::vector<ThOp>& ops);
ThResult bst_deletion(const std::vector<int>& initial, const std::vector<ThOp>& ops);
ThResult bst_searching(const std::vector<int>& initial, int target);
ThResult bst_validation(const std::vector<int>& tokens, const std::vector<unsigned char>& is_null);

// C. AVL Trees (2)
ThResult avl_tree_insertion(const std::vector<int>& initial, const std::vector<ThOp>& ops);
ThResult avl_tree_deletion(const std::vector<int>& initial, const std::vector<ThOp>& ops);

// D. Red-Black Trees (1)
ThResult red_black_tree_insertion(const std::vector<int>& initial, const std::vector<ThOp>& ops);

// E. Heaps (3)
ThResult min_heap(const std::vector<int>& initial, const std::vector<ThOp>& ops);
ThResult max_heap(const std::vector<int>& initial, const std::vector<ThOp>& ops);
ThResult priority_queue(const std::vector<ThOp>& ops);

// F. Tries (3)
ThResult trie_insertion(const std::vector<std::string>& words);
ThResult trie_searching(const std::vector<std::string>& words, const std::string& query);
ThResult trie_prefix_matching(const std::vector<std::string>& words, const std::string& prefix);

// G. Advanced Trees (2)
ThResult segment_tree(const std::vector<int>& initial, const std::vector<ThOp>& ops);
ThResult fenwick_tree(const std::vector<int>& initial, const std::vector<ThOp>& ops);

// H. Hashing (4)
ThResult hash_separate_chaining(std::size_t capacity, const std::vector<ThOp>& ops);
ThResult hash_linear_probing(std::size_t capacity, const std::vector<ThOp>& ops);
ThResult hash_quadratic_probing(std::size_t capacity, const std::vector<ThOp>& ops);
ThResult hash_double_hashing(std::size_t capacity, const std::vector<ThOp>& ops);

} // namespace trees_hashing
} // namespace algolens

#endif // ALGOLENS_CPP_TREES_HASHING_HPP
