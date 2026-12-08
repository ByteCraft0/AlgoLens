export function combinationSum(candidates, target) {
  if (target < 0) return [];
  const cands = [...new Set(candidates)].sort((a, b) => a - b);
  const out = [], cur = [];
  function dfs(start, rem) {
    if (rem === 0) { out.push([...cur]); return; }
    for (let i = start; i < cands.length; i++) {
      if (cands[i] > rem) break;
      cur.push(cands[i]);
      dfs(i, rem - cands[i]);
      cur.pop();
    }
  }
  dfs(0, target);
  return out;
}
