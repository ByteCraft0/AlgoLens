// Track the ways a statement can complete. A loop consumes its own break and
// continue, and an abrupt finally supersedes earlier completions.
function sequence(statements) {
  const exits = new Set(['next']);
  for (const stmt of statements) {
    if (!exits.delete('next')) break;
    for (const exit of completions(stmt)) exits.add(exit);
  }
  return exits;
}

export function completions(node) {
  switch (node.type) {
    case 'BlockStatement': return sequence(node.body);
    case 'ReturnStatement': return new Set(['return']);
    case 'ThrowStatement': return new Set(['throw']);
    case 'BreakStatement': return new Set(['break']);
    case 'ContinueStatement': return new Set(['continue']);
    case 'IfStatement':
      return new Set([...completions(node.consequent), ...(node.alternate ? completions(node.alternate) : ['next'])]);
    case 'TryStatement': {
      const exits = new Set([...completions(node.block), ...node.handlers.flatMap(h => [...completions(h.body)])]);
      if (!node.finalizer) return exits;
      const final = completions(node.finalizer);
      if (final.delete('next')) for (const exit of exits) final.add(exit);
      return final;
    }
    case 'SwitchStatement': {
      const exits = new Set();
      let fallsThrough = true;
      for (let i = node.cases.length - 1; i >= 0; i--) {
        const branch = sequence(node.cases[i].consequent);
        fallsThrough = branch.delete('next') && fallsThrough;
        if (fallsThrough) exits.add('next');
        for (const exit of branch) exits.add(exit === 'break' ? 'next' : exit);
      }
      if (!node.cases.some(c => c.test === null)) exits.add('next');
      return exits;
    }
    case 'ForStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
    case 'EnhancedForStatement': {
      const exits = completions(node.body);
      const mayBreak = exits.delete('break');
      const continues = exits.delete('continue');
      const normal = exits.delete('next');
      const infinite = node.type !== 'EnhancedForStatement' && (!node.test || node.test.value === 'true');
      if (mayBreak || (!infinite && (node.type !== 'DoWhileStatement' || normal || continues))) exits.add('next');
      return exits;
    }
    default: return new Set(['next']);
  }
}
