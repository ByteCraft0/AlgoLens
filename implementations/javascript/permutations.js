export function uniquePermutations(items) {
  const sorted = [...items].sort((a, b) => a - b);
  const used = Array(sorted.length).fill(false);
  const cur = [];
  const out = [];
  function dfs() {
    if (cur.length === sorted.length) { out.push([...cur]); return; }
    for (let i = 0; i < sorted.length; i++) {
      if (used[i] || (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1])) continue;
      used[i] = true;
      cur.push(sorted[i]);
      dfs();
      cur.pop();
      used[i] = false;
    }
  }
  dfs();
  return out;
}
