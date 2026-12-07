class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function singlyLinkedListSearching(initial = [], target) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new Node(v);
    if (!head) head = node;
    else tail.next = node;
    tail = node;
  }

  let p = head;
  let idx = 0;
  while (p !== null) {
    if (p.data === target) {
      return { found: true, position: idx, lastValue: target };
    }
    p = p.next;
    idx++;
  }
  return { found: false, position: -1, lastValue: 0 };
}
