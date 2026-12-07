INT32_MIN = -2147483648
INT32_MAX = 2147483647


def postfix_evaluation(expr):
    if not isinstance(expr, str) or not expr.strip():
        raise ValueError("Postfix expression cannot be empty")
    tokens = expr.strip().split()
    stack = []
    ops = {"+", "-", "*", "/"}

    for tok in tokens:
        if tok in ops:
            if len(stack) < 2:
                raise ValueError("Insufficient operands")
            right = stack.pop()
            left = stack.pop()
            if tok == "+":
                res = left + right
            elif tok == "-":
                res = left - right
            elif tok == "*":
                res = left * right
            else:
                if right == 0:
                    raise ZeroDivisionError("Division by zero")
                res = int(left / right)
            if res < INT32_MIN or res > INT32_MAX:
                raise OverflowError("32-bit signed integer overflow")
            stack.append(res)
        else:
            s = tok[1:] if tok.startswith("-") else tok
            if not s.isdigit():
                raise ValueError(f"Invalid token: {tok}")
            val = int(tok)
            if val < INT32_MIN or val > INT32_MAX:
                raise OverflowError("Operand out of 32-bit signed range")
            stack.append(val)

    if len(stack) != 1:
        raise ValueError("Invalid postfix expression")
    return stack[0]
