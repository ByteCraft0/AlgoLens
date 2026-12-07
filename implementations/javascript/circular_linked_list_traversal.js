class Node {
  constructor(data, next = null) {
    this.data = data;
    this.next = next;
  }
}

export function circularLinkedListTraversal(initial = []) {
  let head = null;
  let tail = null;
  for (const v of initial) {
    const node = new Node(v);
    if (!head) {
      head = node;
      tail = node;
      node.next = node;
    } else {
      tail.next = node;
      tail = node;
      tail.next = head;
    }
  }

  const values = [];
  if (head) {
    let p = head;
    for (let i = 0; i < initial.length; i++) {
      values.push(p.data);
      p = p.next;
    }
  }
  return { values };
}
