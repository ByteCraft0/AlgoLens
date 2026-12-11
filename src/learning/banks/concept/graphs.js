/**
 * @file graphs.js
 * Concept quiz bank for Graphs (20 algorithms × 3 = 60 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function graphSpec(id, name, { time, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the core traversal or optimization invariant of ${name}.`,
      q: `Which statement accurately describes ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It requires the graph to be a complete bipartite graph.' },
        { id: 'c', label: 'It sorts vertices by ASCII name and returns immediately.' },
        { id: 'd', label: 'It always runs in O(1) time regardless of V and E.' },
      ],
      correct: 'a',
      hints: [
        `Recall how ${name} explores vertices/edges or relaxes paths.`,
        'Rule out options inventing impossible O(1) or arbitrary graph constraints.',
        `Focus on the defining invariant of ${name}.`,
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Identify time and space complexity of ${name}.`,
      q: `With adjacency list representation (V vertices, E edges), what are the time and space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Space ${space}` },
        { id: 'b', label: 'Time O(2^V), Space O(V!)' },
        { id: 'c', label: 'Time O(1), Space O(E²)' },
      ],
      correct: 'a',
      hints: [
        'Consider how many times vertices and edges are visited or relaxed.',
        'Check auxiliary structures (visited array, queue/stack, heap, or DP matrix).',
        'Compare against exponential/factorial distractors.',
        `Time ${time}, Space ${space}.`,
      ],
      exp: `${name}: ${time} time, ${space} space.`,
    },
    misconceptionQ: {
      obj: `Verify preconditions and limitations of ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        'Consider directed vs undirected graphs, negative weights, and disconnected components.',
        'Check if the precondition or guarantee is universally true.',
        'Test against a small counterexample.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  graphSpec('graph-bfs', 'Breadth-First Search (BFS)', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Explores vertices in increasing order of hop distance from source using a FIFO queue.',
    misconception: 'True or False: BFS guarantees shortest paths in graphs with arbitrary positive edge weights.',
    correctBool: false,
  }),
  graphSpec('graph-dfs', 'Depth-First Search (DFS)', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Explores as deep as possible along each branch before backtracking, recording discovery and finish times.',
    misconception: 'True or False: DFS always discovers the shortest-hop path from source to every reachable vertex.',
    correctBool: false,
  }),
  graphSpec('connected-components', 'Connected Components', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Launches BFS/DFS from every unvisited vertex to partition an undirected graph into maximal connected subgraphs.',
    misconception: 'True or False: A single BFS/DFS from vertex 0 always visits every vertex in a disconnected graph.',
    correctBool: false,
  }),
  graphSpec('bipartite-graph-checking', 'Bipartite Graph Checking', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Attempts a 2-coloring via BFS/DFS; a conflict where an edge joins same-colored vertices proves an odd cycle.',
    misconception: 'True or False: A graph is bipartite if and only if it contains no odd-length cycles.',
    correctBool: true,
  }),
  graphSpec('undirected-cycle-detection', 'Undirected Cycle Detection', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Tracks the parent vertex during DFS (or uses Union-Find); encountering a visited neighbor other than parent indicates a cycle.',
    misconception: 'True or False: In an undirected graph, seeing an edge back to the immediate parent counts as a cycle.',
    correctBool: false,
  }),
  graphSpec('directed-cycle-detection', 'Directed Cycle Detection', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Uses 3-color DFS states (unvisited, visiting/on-stack, visited); an edge to a currently visiting vertex indicates a back-edge cycle.',
    misconception: 'True or False: In a directed graph, reaching any already-visited vertex (even one already finished) proves a cycle exists.',
    correctBool: false,
  }),
  graphSpec('topological-sort-kahn', "Topological Sort (Kahn's Algorithm)", {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Repeatedly dequeues zero-indegree vertices and decrements outgoing neighbors’ indegrees.',
    misconception: 'True or False: If Kahn’s algorithm finishes with fewer than V vertices emitted, the directed graph contains a cycle.',
    correctBool: true,
  }),
  graphSpec('topological-sort-dfs', 'Topological Sort (DFS Post-Order)', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Records vertices on DFS finish (post-order) and reverses the sequence so every edge u → v has u before v.',
    misconception: 'True or False: A Directed Acyclic Graph (DAG) always has a unique topological ordering.',
    correctBool: false,
  }),
  graphSpec('unweighted-shortest-path', 'Unweighted Shortest Path', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Runs BFS from source, setting dist[v] = dist[u] + 1 the first time v is discovered.',
    misconception: 'True or False: For unit-weight graphs, BFS finds shortest paths in O(V + E) without needing a priority queue.',
    correctBool: true,
  }),
  graphSpec('dijkstra', "Dijkstra's Shortest Path", {
    time: 'O((V + E) log V)', space: 'O(V)',
    keyIdea: 'Greedily extracts the minimum tentative-distance vertex from a priority queue and relaxes its outgoing edges.',
    misconception: "True or False: Standard Dijkstra's algorithm is guaranteed to be optimal on graphs containing negative edge weights.",
    correctBool: false,
  }),
  graphSpec('bellman-ford', 'Bellman-Ford Shortest Path', {
    time: 'O(V · E)', space: 'O(V)',
    keyIdea: 'Relaxes all E edges V - 1 times, then runs one extra pass to detect reachable negative-weight cycles.',
    misconception: 'True or False: Bellman-Ford can handle negative edge weights and detect negative-weight cycles reachable from source.',
    correctBool: true,
  }),
  graphSpec('floyd-warshall', 'Floyd-Warshall All-Pairs Shortest Path', {
    time: 'O(V³)', space: 'O(V²)',
    keyIdea: 'Dynamic programming over intermediate vertex k: dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]).',
    misconception: 'True or False: In Floyd-Warshall, a negative diagonal entry dist[i][i] < 0 after completion indicates a negative cycle.',
    correctBool: true,
  }),
  graphSpec('dag-shortest-path', 'DAG Shortest Path', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Topologically sorts the DAG and relaxes outgoing edges of each vertex in topological order.',
    misconception: 'True or False: DAG Shortest Path works even with negative edge weights because DAGs have no cycles.',
    correctBool: true,
  }),
  graphSpec('prim', "Prim's Minimum Spanning Tree", {
    time: 'O((V + E) log V)', space: 'O(V)',
    keyIdea: 'Grows a single MST from a start vertex by repeatedly adding the minimum-weight edge crossing the cut to unvisited vertices.',
    misconception: "True or False: Prim's algorithm maintains a single connected tree throughout execution, unlike Kruskal's.",
    correctBool: true,
  }),
  graphSpec('kruskal', "Kruskal's Minimum Spanning Tree", {
    time: 'O(E log E)', space: 'O(V + E)',
    keyIdea: 'Sorts all edges by weight ascending and greedily adds edges whose endpoints are in different Union-Find components.',
    misconception: "True or False: Kruskal's algorithm can produce a Minimum Spanning Forest if the input graph is disconnected.",
    correctBool: true,
  }),
  graphSpec('kosaraju', "Kosaraju's Strongly Connected Components", {
    time: 'O(V + E)', space: 'O(V + E)',
    keyIdea: 'Runs DFS to order vertices by finish time, then runs DFS on the transposed (reversed-edge) graph in reverse finish order.',
    misconception: "True or False: Kosaraju's algorithm requires reversing all edges (building the transpose graph).",
    correctBool: true,
  }),
  graphSpec('tarjan-scc', "Tarjan's Strongly Connected Components", {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Finds all SCCs in a single DFS pass using discovery indices, low-link values, and an active component stack.',
    misconception: "True or False: Tarjan's SCC algorithm requires two separate graph passes like Kosaraju's.",
    correctBool: false,
  }),
  graphSpec('graph-bridges', 'Bridges in Graphs', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'An undirected tree edge (u, v) is a bridge iff low[v] > disc[u] (no back-edge from v’s subtree reaches u or above).',
    misconception: 'True or False: Removing a bridge increases the number of connected components in the graph.',
    correctBool: true,
  }),
  graphSpec('articulation-points', 'Articulation Points (Cut Vertices)', {
    time: 'O(V + E)', space: 'O(V)',
    keyIdea: 'Root is an articulation point if it has >= 2 DFS children; non-root u is one if any child v satisfies low[v] >= disc[u].',
    misconception: 'True or False: The root of the DFS tree uses the exact same low[v] >= disc[u] rule without checking child count.',
    correctBool: false,
  }),
  graphSpec('disjoint-set-union', 'Disjoint Set Union (Union-Find)', {
    time: 'O(α(n)) amortized', space: 'O(V)',
    keyIdea: 'Tracks connected components using path compression in find() and union by rank/size.',
    misconception: 'True or False: Combining path compression and union by rank gives inverse-Ackermann O(α(n)) amortized time per operation.',
    correctBool: true,
  }),
];

export const GRAPHS_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('graphs', s));
