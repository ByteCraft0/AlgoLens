/**
 * @file adapter.js
 * Lazy-loaded source adapter for Phase 03 Data Structures.
 * Uses Vite import.meta.glob with ?raw so the 125 native sources stay out of the main bundle.
 */

import { getDataStructureById } from './catalogue.js';
import { createBoundedCache } from '../../utils/boundedCache.js';

const cSources = import.meta.glob(
  '../../../implementations/c/{singly_linked_list_traversal,singly_linked_list_insert_beginning,singly_linked_list_insert_end,singly_linked_list_insert_position,singly_linked_list_deletion,singly_linked_list_searching,doubly_linked_list_insertion,doubly_linked_list_deletion,doubly_linked_list_traversal,doubly_linked_list_reversal,circular_linked_list_insertion,circular_linked_list_deletion,circular_linked_list_traversal,array_stack,linked_stack,balanced_parentheses,postfix_evaluation,array_queue,linked_queue,circular_queue,queue_using_stacks,array_deque,linked_deque,floyd_cycle_detection,singly_linked_list_reversal}.c',
  { query: '?raw', import: 'default' }
);
const cppSources = import.meta.glob(
  '../../../implementations/cpp/{singly_linked_list_traversal,singly_linked_list_insert_beginning,singly_linked_list_insert_end,singly_linked_list_insert_position,singly_linked_list_deletion,singly_linked_list_searching,doubly_linked_list_insertion,doubly_linked_list_deletion,doubly_linked_list_traversal,doubly_linked_list_reversal,circular_linked_list_insertion,circular_linked_list_deletion,circular_linked_list_traversal,array_stack,linked_stack,balanced_parentheses,postfix_evaluation,array_queue,linked_queue,circular_queue,queue_using_stacks,array_deque,linked_deque,floyd_cycle_detection,singly_linked_list_reversal}.cpp',
  { query: '?raw', import: 'default' }
);
const pySources = import.meta.glob(
  '../../../implementations/python/{singly_linked_list_traversal,singly_linked_list_insert_beginning,singly_linked_list_insert_end,singly_linked_list_insert_position,singly_linked_list_deletion,singly_linked_list_searching,doubly_linked_list_insertion,doubly_linked_list_deletion,doubly_linked_list_traversal,doubly_linked_list_reversal,circular_linked_list_insertion,circular_linked_list_deletion,circular_linked_list_traversal,array_stack,linked_stack,balanced_parentheses,postfix_evaluation,array_queue,linked_queue,circular_queue,queue_using_stacks,array_deque,linked_deque,floyd_cycle_detection,singly_linked_list_reversal}.py',
  { query: '?raw', import: 'default' }
);
const jsSources = import.meta.glob(
  '../../../implementations/javascript/{singly_linked_list_traversal,singly_linked_list_insert_beginning,singly_linked_list_insert_end,singly_linked_list_insert_position,singly_linked_list_deletion,singly_linked_list_searching,doubly_linked_list_insertion,doubly_linked_list_deletion,doubly_linked_list_traversal,doubly_linked_list_reversal,circular_linked_list_insertion,circular_linked_list_deletion,circular_linked_list_traversal,array_stack,linked_stack,balanced_parentheses,postfix_evaluation,array_queue,linked_queue,circular_queue,queue_using_stacks,array_deque,linked_deque,floyd_cycle_detection,singly_linked_list_reversal}.js',
  { query: '?raw', import: 'default' }
);
const javaSources = import.meta.glob(
  '../../../implementations/java/{SinglyLinkedListTraversal,SinglyLinkedListInsertBeginning,SinglyLinkedListInsertEnd,SinglyLinkedListInsertPosition,SinglyLinkedListDeletion,SinglyLinkedListSearching,DoublyLinkedListInsertion,DoublyLinkedListDeletion,DoublyLinkedListTraversal,DoublyLinkedListReversal,CircularLinkedListInsertion,CircularLinkedListDeletion,CircularLinkedListTraversal,ArrayStack,LinkedStack,BalancedParentheses,PostfixEvaluation,ArrayQueue,LinkedQueue,CircularQueue,QueueUsingStacks,ArrayDequeDS,LinkedDeque,FloydCycleDetection,SinglyLinkedListReversal}.java',
  { query: '?raw', import: 'default' }
);

const adapterCache = createBoundedCache(16);

export function getCachedDataStructureAdapter(id) {
  return adapterCache.get(id) || null;
}

export async function loadDataStructureAdapter(id) {
  if (adapterCache.has(id)) return adapterCache.get(id);
  const meta = getDataStructureById(id);
  if (!meta) return null;

  const [c, cpp, python, javascript, java] = await Promise.all([
    cSources[`../../../implementations/c/${meta.stem}.c`]?.() ?? Promise.resolve(''),
    cppSources[`../../../implementations/cpp/${meta.stem}.cpp`]?.() ?? Promise.resolve(''),
    pySources[`../../../implementations/python/${meta.stem}.py`]?.() ?? Promise.resolve(''),
    jsSources[`../../../implementations/javascript/${meta.stem}.js`]?.() ?? Promise.resolve(''),
    javaSources[`../../../implementations/java/${meta.javaClass}.java`]?.() ?? Promise.resolve(''),
  ]);

  const adapter = {
    id: meta.id,
    name: meta.name,
    category: meta.category,
    meta,
    code: { c, cpp, python, javascript, java },
  };
  adapterCache.set(id, adapter);
  return adapter;
}
