export function minimumPlatforms(arrivals, departures) {
  const arr = [...arrivals].sort((a, b) => a - b);
  const dep = [...departures].sort((a, b) => a - b);
  let i = 0, j = 0, active = 0, best = 0;
  while (i < arr.length && j < dep.length) {
    if (arr[i] <= dep[j]) { active++; best = Math.max(best, active); i++; }
    else { active--; j++; }
  }
  return best;
}
