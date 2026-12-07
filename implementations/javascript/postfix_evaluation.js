const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;

export function postfixEvaluation(expr) {
  if (typeof expr !== 'string' || !expr.trim()) {
    throw new RangeError('Postfix expression cannot be empty');
  }
  const tokens = expr.trim().split(/\s+/);
  const stack = [];
  const ops = new Set(['+', '-', '*', '/']);

  for (const tok of tokens) {
    if (ops.has(tok)) {
      if (stack.length < 2) throw new RangeError('Insufficient operands');
      const right = stack.pop();
      const left = stack.pop();
      let res;
      if (tok === '+') res = left + right;
      else if (tok === '-') res = left - right;
      else if (tok === '*') res = left * right;
      else {
        if (right === 0) throw new RangeError('Division by zero');
        res = Math.trunc(left / right);
      }
      if (!Number.isSafeInteger(res) || res < INT32_MIN || res > INT32_MAX) {
        throw new RangeError('32-bit signed integer overflow');
      }
      stack.push(res);
    } else {
      if (!/^-?\d+$/.test(tok)) throw new RangeError(`Invalid token: ${tok}`);
      const val = Number(tok);
      if (!Number.isInteger(val) || val < INT32_MIN || val > INT32_MAX) {
        throw new RangeError('Operand out of 32-bit signed range');
      }
      stack.push(val);
    }
  }
  if (stack.length !== 1) throw new RangeError('Invalid postfix expression');
  return stack[0];
}
