class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function floydCycleDetection(values = [], cycleEntryIndex = -1) {
  if (values.length === 0) {
    return { hasCycle: false, cycleEntry: -1, cycleLength: 0 };
  }
  if (cycleEntryIndex >= values.length) {
    throw new RangeError('Invalid cycle entry index');
  }
  const pool = values.map((v) => new Node(v));
  for (let i = 1; i < pool.length; i++) pool[i - 1].next = pool[i];
  if (cycleEntryIndex >= 0) pool[pool.length - 1].next = pool[cycleEntryIndex];

  const head = pool[0];
  let slow = head;
  let fast = head;
  let met = false;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      met = true;
      break;
    }
  }
  if (!met) return { hasCycle: false, cycleEntry: -1, cycleLength: 0 };

  let entry = head;
  let entryPos = 0;
  while (entry !== slow) {
    entry = entry.next;
    slow = slow.next;
    entryPos++;
  }
  let cycleLength = 1;
  let walker = entry.next;
  while (walker !== entry) {
    walker = walker.next;
    cycleLength++;
  }
  return { hasCycle: true, cycleEntry: entryPos, cycleLength };
}
