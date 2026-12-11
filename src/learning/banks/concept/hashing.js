/**
 * @file hashing.js
 * Concept quiz bank for Hashing (4 algorithms × 3 = 12 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

const SPECS = [
  {
    id: 'hash-separate-chaining',
    name: 'Separate Chaining',
    behaviorQ: {
      obj: 'Understand how Separate Chaining resolves hash collisions.',
      q: 'In Separate Chaining, how are multiple keys that hash to the same bucket index stored?',
      options: [
        { id: 'a', label: 'In a per-bucket linked list or dynamic chain' },
        { id: 'b', label: 'By overwriting the older key' },
        { id: 'c', label: 'By probing linearly to the next empty slot' },
        { id: 'd', label: 'By doubling the table immediately on any collision' },
      ],
      correct: 'a',
      hints: [
        'Each bucket in the table holds a collection rather than a single item.',
        'Collisions are chained at that bucket.',
        'No probing into neighboring buckets is needed.',
        'Separate Chaining stores colliding keys in a per-bucket list/chain.',
      ],
      exp: 'Separate Chaining maintains a list (or bucket structure) at each table index to hold all colliding keys.',
    },
    complexityQ: {
      obj: 'Analyze expected lookup time under load factor alpha = n/m.',
      q: 'With uniform hashing and load factor α = n / m, what is the expected time complexity of a search in Separate Chaining?',
      options: [
        { id: 'a', label: 'O(1 + α)' },
        { id: 'b', label: 'O(log n)' },
        { id: 'c', label: 'O(n²)' },
        { id: 'd', label: 'O(m²)' },
      ],
      correct: 'a',
      hints: [
        'Computing the hash takes O(1).',
        'Scanning the bucket chain visits α elements on average.',
        'Total expected work combines hash + chain scan.',
        'Expected lookup time is O(1 + α).',
      ],
      exp: 'Hashing takes O(1) and the average chain length is α = n/m, giving O(1 + α) expected lookup.',
    },
    misconceptionQ: {
      obj: 'Recognize that Separate Chaining can operate with load factor alpha > 1.',
      q: 'True or False: Separate Chaining requires the load factor α to stay strictly below 1.0 to store more keys.',
      correctBool: false,
      hints: [
        'In open addressing, at most m keys fit in m slots.',
        'In Separate Chaining, each bucket can hold multiple nodes.',
        'Chains simply grow longer when n > m.',
        'False — α can exceed 1.0, though performance degrades linearly with α.',
      ],
      exp: 'False. Separate Chaining can store more than m keys (α > 1), unlike open addressing.',
    },
  },
  {
    id: 'hash-linear-probing',
    name: 'Linear Probing',
    behaviorQ: {
      obj: 'Understand probe sequence and deletion tombstones in Linear Probing.',
      q: 'Why must deletions in a Linear Probing hash table use a tombstone (deleted marker) instead of setting the slot directly to EMPTY?',
      options: [
        { id: 'a', label: 'Setting EMPTY prematurely breaks probe chains for keys inserted past that slot' },
        { id: 'b', label: 'EMPTY is not representable in C' },
        { id: 'c', label: 'Tombstones compress the table size' },
        { id: 'd', label: 'Tombstones eliminate all hash collisions' },
      ],
      correct: 'a',
      hints: [
        'Search stops when it encounters an EMPTY slot.',
        'If a key was displaced past the deleted slot, search would stop too early.',
        'A tombstone tells search to keep probing while allowing future inserts to reuse the slot.',
        'Without tombstones, lookup for displaced keys would falsely return not-found.',
      ],
      exp: 'Clearing a slot to EMPTY severs the probe chain for later keys that collided at that slot; tombstones preserve search correctness.',
    },
    complexityQ: {
      obj: 'Identify primary clustering in Linear Probing.',
      q: 'Which performance hazard specifically affects Linear Probing as load factor α approaches 1?',
      options: [
        { id: 'a', label: 'Primary clustering (long contiguous runs of occupied slots)' },
        { id: 'b', label: 'Stack overflow from recursion' },
        { id: 'c', label: 'Exponential memory allocation per key' },
        { id: 'd', label: 'Inability to hash integers' },
      ],
      correct: 'a',
      hints: [
        'Adjacent occupied slots coalesce into larger blocks.',
        'Any key hashing into a block extends the block at its end.',
        'This phenomenon is called primary clustering.',
        'Primary clustering degrades probe lengths sharply near α → 1.',
      ],
      exp: 'Linear Probing suffers from primary clustering: contiguous occupied runs grow and attract more collisions.',
    },
    misconceptionQ: {
      obj: 'Verify O(1) worst-case vs expected-case distinction in open addressing.',
      q: 'True or False: Linear Probing guarantees O(1) worst-case lookup time even if all keys collide.',
      correctBool: false,
      hints: [
        'What if every key hashes to index 0?',
        'Probing steps through slots 0, 1, 2, ..., n - 1.',
        'That is a linear scan of occupied slots.',
        'False — worst-case lookup is O(n).',
      ],
      exp: 'False. If all keys collide or cluster, Linear Probing degrades to O(n) worst-case lookup.',
    },
  },
  {
    id: 'hash-quadratic-probing',
    name: 'Quadratic Probing',
    behaviorQ: {
      obj: 'Understand quadratic probe offset sequence.',
      q: 'In Quadratic Probing with initial bucket h, which slot sequence is inspected for probe i = 0, 1, 2, 3?',
      options: [
        { id: 'a', label: '(h + 0) % m, (h + 1) % m, (h + 4) % m, (h + 9) % m' },
        { id: 'b', label: '(h + 0) % m, (h + 1) % m, (h + 2) % m, (h + 3) % m' },
        { id: 'c', label: '(h * 1) % m, (h * 2) % m, (h * 4) % m, (h * 8) % m' },
        { id: 'd', label: '(h + 1) % m, (h + 3) % m, (h + 5) % m, (h + 7) % m' },
      ],
      correct: 'a',
      hints: [
        'Quadratic probing adds i² at step i.',
        'Compute 0², 1², 2², 3².',
        '0, 1, 4, 9.',
        'Slots are (h + i²) % m: h, h+1, h+4, h+9.',
      ],
      exp: 'Standard Quadratic Probing uses (h + i²) % m, giving offsets 0, 1, 4, 9, ...',
    },
    complexityQ: {
      obj: 'Distinguish primary clustering from secondary clustering.',
      q: 'Select all true statements about Quadratic Probing compared to Linear Probing.',
      options: [
        { id: 'a', label: 'It eliminates primary clustering of contiguous runs' },
        { id: 'b', label: 'Keys with the same initial hash still follow the same probe sequence (secondary clustering)' },
        { id: 'c', label: 'It guarantees visiting every slot for any composite table size m' },
        { id: 'd', label: 'It requires O(n) extra pointer memory per element' },
      ],
      multiCorrect: ['a', 'b'],
      hints: [
        'Non-unit step sizes break up contiguous runs.',
        'However, the offset i² depends only on i, not on the key.',
        'So two keys with identical h(k) probe the exact same sequence.',
        'Statements a and b are true; c is false unless m is prime and α < 0.5.',
      ],
      exp: 'Quadratic Probing avoids primary clustering but still exhibits secondary clustering for keys sharing the same initial hash.',
    },
    misconceptionQ: {
      obj: 'Know table-size precondition for Quadratic Probing.',
      q: 'True or False: If table size m is prime and load factor α < 0.5, Quadratic Probing is guaranteed to find an empty slot.',
      correctBool: true,
      hints: [
        'Consider residues i² mod m for 0 ≤ i < m/2 when m is prime.',
        'The first ⌊m/2⌋ quadratic offsets are distinct modulo prime m.',
        'When α < 0.5, at least half the table is empty.',
        'True — at least one of those ⌈m/2⌉ distinct slots must be empty.',
      ],
      exp: 'True. For prime m and α < 0.5, the first ⌈m/2⌉ probes hit distinct indices, guaranteeing insertion succeeds.',
    },
  },
  {
    id: 'hash-double-hashing',
    name: 'Double Hashing',
    behaviorQ: {
      obj: 'Understand why Double Hashing uses a second hash function.',
      q: 'What is the primary advantage of Double Hashing over Linear and Quadratic Probing?',
      options: [
        { id: 'a', label: 'Probe step size depends on the key, avoiding both primary and secondary clustering' },
        { id: 'b', label: 'It never has any hash collisions' },
        { id: 'c', label: 'It stores elements in sorted order' },
        { id: 'd', label: 'It uses O(1) space regardless of n' },
      ],
      correct: 'a',
      hints: [
        'Linear and quadratic probing use key-independent offsets.',
        'Double hashing computes (h1(k) + i * h2(k)) % m.',
        'Different keys with the same h1(k) get different step sizes h2(k).',
        'This eliminates both primary and secondary clustering.',
      ],
      exp: 'Because step size h2(k) depends on the key, keys colliding at h1(k) diverge along different probe sequences.',
    },
    complexityQ: {
      obj: 'Identify requirements on h2(k) and table size m.',
      q: 'To ensure Double Hashing can probe every slot in a table of size m, what must hold for step size h2(k)?',
      options: [
        { id: 'a', label: 'h2(k) must be non-zero and coprime to m' },
        { id: 'b', label: 'h2(k) must equal 0 for prime keys' },
        { id: 'c', label: 'h2(k) must be even when m is even' },
        { id: 'd', label: 'h2(k) must equal h1(k)' },
      ],
      correct: 'a',
      hints: [
        'If h2(k) == 0, every probe hits h1(k).',
        'If gcd(h2(k), m) > 1, probing cycles through a proper subset of slots.',
        'Prime m with 1 ≤ h2(k) < m guarantees gcd(h2(k), m) = 1.',
        'h2(k) must be non-zero and coprime to m.',
      ],
      exp: 'If gcd(h2(k), m) = 1 and h2(k) > 0, the arithmetic progression (h1 + i·h2) mod m visits all m slots.',
    },
    misconceptionQ: {
      obj: 'Understand cache-locality trade-off vs Linear Probing.',
      q: 'True or False: Double Hashing always has better CPU cache locality than Linear Probing at low load factors.',
      correctBool: false,
      hints: [
        'Linear Probing accesses consecutive memory addresses.',
        'Double Hashing jumps by stride h2(k) across the table.',
        'Sequential accesses fit in the same cache line.',
        'False — Linear Probing has superior spatial cache locality at low α.',
      ],
      exp: 'False. Linear Probing inspects adjacent slots within the same cache line, whereas Double Hashing jumps across memory.',
    },
  },
];

export const HASHING_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('hashing', s));
