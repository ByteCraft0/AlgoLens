export function towerOfHanoi(disks) {
  if (!Number.isInteger(disks) || disks < 1) throw new RangeError('disks must be >= 1');
  const moves = [];
  function solve(n, from, to, aux) {
    if (n === 0) return;
    solve(n - 1, from, aux, to);
    moves.push([from, to]);
    solve(n - 1, aux, to, from);
  }
  solve(disks, 'A', 'C', 'B');
  return moves;
}
