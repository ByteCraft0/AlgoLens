#include "../../libraries/cpp/include/algolens/data_structures.hpp"
#include <cctype>
#include <limits>
#include <sstream>
#include <stdexcept>
#include <vector>

namespace algolens { namespace data_structures {

int postfix_evaluation(const std::string& expr) {
    std::istringstream iss(expr);
    std::string tok;
    std::vector<long long> stack;
    constexpr long long I_MIN = std::numeric_limits<int>::min();
    constexpr long long I_MAX = std::numeric_limits<int>::max();

    while (iss >> tok) {
        if (tok.size() == 1 && (tok[0] == '+' || tok[0] == '-' || tok[0] == '*' || tok[0] == '/')) {
            if (stack.size() < 2) throw std::invalid_argument("Insufficient operands");
            long long right = stack.back(); stack.pop_back();
            long long left = stack.back(); stack.pop_back();
            long long res = 0;
            if (tok[0] == '+') res = left + right;
            else if (tok[0] == '-') res = left - right;
            else if (tok[0] == '*') res = left * right;
            else {
                if (right == 0) throw std::invalid_argument("Division by zero");
                if (left == I_MIN && right == -1) throw std::overflow_error("Integer overflow");
                res = left / right;
            }
            if (res < I_MIN || res > I_MAX) throw std::overflow_error("Integer overflow");
            stack.push_back(res);
        } else {
            std::size_t idx = (tok[0] == '-') ? 1 : 0;
            if (idx >= tok.size()) throw std::invalid_argument("Invalid token");
            long long val = 0;
            for (; idx < tok.size(); ++idx) {
                if (!std::isdigit(static_cast<unsigned char>(tok[idx]))) {
                    throw std::invalid_argument("Invalid token");
                }
                val = val * 10 + (tok[idx] - '0');
                if ((tok[0] != '-' && val > I_MAX) || (tok[0] == '-' && -val < I_MIN)) {
                    throw std::overflow_error("Operand out of range");
                }
            }
            stack.push_back(tok[0] == '-' ? -val : val);
        }
    }
    if (stack.size() != 1) throw std::invalid_argument("Invalid postfix expression");
    return static_cast<int>(stack.back());
}

}} // namespace algolens::data_structures
