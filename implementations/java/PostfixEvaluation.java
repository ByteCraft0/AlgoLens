import java.util.ArrayDeque;
import java.util.Deque;

public class PostfixEvaluation {
    public static int postfixEvaluation(String expr) {
        if (expr == null || expr.trim().isEmpty()) throw new IllegalArgumentException("Empty postfix expression");
        String[] tokens = expr.trim().split("\\s+");
        Deque<Long> stack = new ArrayDeque<>();

        for (String tok : tokens) {
            if (tok.equals("+") || tok.equals("-") || tok.equals("*") || tok.equals("/")) {
                if (stack.size() < 2) throw new IllegalArgumentException("Insufficient operands");
                long right = stack.pop();
                long left = stack.pop();
                long res;
                if (tok.equals("+")) res = left + right;
                else if (tok.equals("-")) res = left - right;
                else if (tok.equals("*")) res = left * right;
                else {
                    if (right == 0) throw new IllegalArgumentException("Division by zero");
                    if (left == Integer.MIN_VALUE && right == -1L) throw new ArithmeticException("Overflow");
                    res = left / right;
                }
                if (res < Integer.MIN_VALUE || res > Integer.MAX_VALUE) {
                    throw new ArithmeticException("32-bit signed integer overflow");
                }
                stack.push(res);
            } else {
                long val;
                try {
                    val = Long.parseLong(tok);
                } catch (NumberFormatException ex) {
                    throw new IllegalArgumentException("Invalid token: " + tok);
                }
                if (val < Integer.MIN_VALUE || val > Integer.MAX_VALUE) {
                    throw new ArithmeticException("Operand out of 32-bit signed range");
                }
                stack.push(val);
            }
        }
        if (stack.size() != 1) throw new IllegalArgumentException("Invalid postfix expression");
        return stack.pop().intValue();
    }
}
