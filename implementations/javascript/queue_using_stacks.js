export function queueUsingStacks(ops = []) {
  const inStack = [];
  const outStack = [];
  let lastValue = 0;
  let lastOpOk = true;

  for (const op of ops) {
    if (op.kind === 'enqueue') {
      inStack.push(op.value);
      lastValue = op.value;
      lastOpOk = true;
    } else if (op.kind === 'dequeue' || op.kind === 'peek') {
      if (inStack.length === 0 && outStack.length === 0) {
        lastOpOk = false;
        continue;
      }
      if (outStack.length === 0) {
        while (inStack.length > 0) outStack.push(inStack.pop());
      }
      if (op.kind === 'peek') {
        lastValue = outStack[outStack.length - 1];
      } else {
        lastValue = outStack.pop();
      }
      lastOpOk = true;
    }
  }

  const values = [...outStack].reverse().concat(inStack);
  return { values, lastValue, lastOpOk };
}
