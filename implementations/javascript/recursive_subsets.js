export function recursiveSubsets(items) {
  const res = [];
  const cur = [];
  function dfs(idx) {
    if (idx === items.length) { res.push([...cur]); return; }
    cur.push(items[idx]);
    dfs(idx + 1);
    cur.pop();
    dfs(idx + 1);
  }
  dfs(0);
  return res;
}
