#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <vector>

namespace algolens { namespace data_structures {

bool balanced_parentheses(const std::string& expr) {
    std::vector<char> stack;
    for (char ch : expr) {
        if (ch == '(' || ch == '[' || ch == '{') {
            stack.push_back(ch);
        } else if (ch == ')' || ch == ']' || ch == '}') {
            if (stack.empty()) return false;
            char open = stack.back();
            stack.pop_back();
            if ((ch == ')' && open != '(') ||
                (ch == ']' && open != '[') ||
                (ch == '}' && open != '{')) {
                return false;
            }
        }
    }
    return stack.empty();
}

}} // namespace algolens::data_structures
