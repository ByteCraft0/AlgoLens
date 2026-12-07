def balanced_parentheses(expr):
    if not isinstance(expr, str):
        raise TypeError("Expression must be a string")
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    openers = set("([{")
    for ch in expr:
        if ch in openers:
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0
