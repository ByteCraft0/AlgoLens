export function activitySelection(activities) {
  const sorted = [...activities].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const accepted = [];
  let lastFinish = -Infinity;
  for (const [s, f] of sorted) {
    if (s >= lastFinish) { accepted.push([s, f]); lastFinish = f; }
  }
  return accepted;
}
