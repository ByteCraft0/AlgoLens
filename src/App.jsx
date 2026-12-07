import { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { TreeStudioProvider } from './context/TreeStudioContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';

import { OverviewPage } from './pages/OverviewPage.jsx';
import { RoadmapPage } from './pages/RoadmapPage.jsx';
import { ComplexityPage } from './pages/ComplexityPage.jsx';
import { ProgressPage } from './pages/ProgressPage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { PlannedModulePage } from './pages/PlannedModulePage.jsx';

import { AlgorithmWorkspace } from './components/workspace/AlgorithmWorkspace.jsx';
import { LazySortingWorkspace } from './components/workspace/LazySortingWorkspace.jsx';
import { engineDemoAdapter } from './algorithms/arrays/engineDemoAdapter.js';
import { bubbleSortAdapter } from './algorithms/sorting/bubbleSortAdapter.js';
import { selectionSortAdapter } from './algorithms/sorting/selectionSortAdapter.js';
import { insertionSortAdapter } from './algorithms/sorting/insertionSortAdapter.js';
import { mergeSortAdapter } from './algorithms/sorting/mergeSortAdapter.js';
import { quickSortLomutoAdapter } from './algorithms/sorting/quickSortLomutoAdapter.js';
import { quickSortHoareAdapter } from './algorithms/sorting/quickSortHoareAdapter.js';
import { heapSortAdapter } from './algorithms/sorting/heapSortAdapter.js';

const SortingExplorerPage = lazy(() =>
  import('./pages/SortingExplorerPage.jsx').then((m) => ({ default: m.SortingExplorerPage }))
);
const SortingComparisonPage = lazy(() =>
  import('./pages/SortingComparisonPage.jsx').then((m) => ({ default: m.SortingComparisonPage }))
);
const LazySearchingWorkspace = lazy(() =>
  import('./components/workspace/LazySearchingWorkspace.jsx').then((m) => ({
    default: m.LazySearchingWorkspace,
  }))
);
const SearchingExplorerPage = lazy(() =>
  import('./pages/SearchingExplorerPage.jsx').then((m) => ({ default: m.SearchingExplorerPage }))
);
const SearchingComparisonPage = lazy(() =>
  import('./pages/SearchingComparisonPage.jsx').then((m) => ({ default: m.SearchingComparisonPage }))
);
const LazyTwoPointerWorkspace = lazy(() =>
  import('./components/workspace/LazyTwoPointerWorkspace.jsx').then((m) => ({
    default: m.LazyTwoPointerWorkspace,
  }))
);
const TwoPointerExplorerPage = lazy(() =>
  import('./pages/TwoPointerExplorerPage.jsx').then((m) => ({ default: m.TwoPointerExplorerPage }))
);
const TwoPointerComparisonPage = lazy(() =>
  import('./pages/TwoPointerComparisonPage.jsx').then((m) => ({
    default: m.TwoPointerComparisonPage,
  }))
);

const SlidingWindowPage = lazy(() => import('./pages/SlidingWindowPage.jsx'));
const StringExplorerPage = lazy(() =>
  import('./pages/StringExplorerPage.jsx').then((m) => ({ default: m.StringExplorerPage }))
);
const StringWorkspacePage = lazy(() =>
  import('./pages/StringWorkspacePage.jsx').then((m) => ({ default: m.StringWorkspacePage }))
);
const StringLaboratoryPage = lazy(() =>
  import('./pages/StringLaboratoryPage.jsx').then((m) => ({ default: m.StringLaboratoryPage }))
);
const DataStructuresExplorerPage = lazy(() =>
  import('./pages/DataStructuresExplorerPage.jsx').then((m) => ({ default: m.DataStructuresExplorerPage }))
);
const DataStructureWorkspacePage = lazy(() =>
  import('./pages/DataStructureWorkspacePage.jsx').then((m) => ({ default: m.DataStructureWorkspacePage }))
);
const DataStructureLaboratoryPage = lazy(() =>
  import('./pages/DataStructureLaboratoryPage.jsx').then((m) => ({ default: m.DataStructureLaboratoryPage }))
);
const TreeHashExplorerPage = lazy(() =>
  import('./pages/TreeHashExplorerPage.jsx').then((m) => ({ default: m.TreeHashExplorerPage }))
);
const TreeHashWorkspacePage = lazy(() =>
  import('./pages/TreeHashWorkspacePage.jsx').then((m) => ({ default: m.TreeHashWorkspacePage }))
);
const TreeHashLaboratoryPage = lazy(() =>
  import('./pages/TreeHashLaboratoryPage.jsx').then((m) => ({ default: m.TreeHashLaboratoryPage }))
);

export function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <TreeStudioProvider>
          <HashRouter>
          <Routes>
            <Route element={<AppShell />}>
              {/* Workspace Root & Overview */}
              <Route path="/" element={<OverviewPage />} />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/workspace/sliding-window/:algorithmId?" element={<Suspense fallback={<p>Loading sliding windows…</p>}><SlidingWindowPage /></Suspense>} />

              {/* Fundamentals */}
              <Route
                path="/workspace/arrays"
                element={<AlgorithmWorkspace adapter={engineDemoAdapter} />}
              />
              <Route
                path="/workspace/strings"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Explorer...</div>}>
                    <StringExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/strings/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Explorer...</div>}>
                    <StringExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/strings/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Laboratory...</div>}>
                    <StringLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/strings/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Laboratory...</div>}>
                    <StringLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/strings/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Workspace...</div>}>
                    <StringWorkspacePage />
                  </Suspense>
                }
              />
              <Route
                path="/strings"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Explorer...</div>}>
                    <StringExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/strings/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Laboratory...</div>}>
                    <StringLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/strings/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading String Workspace...</div>}>
                    <StringWorkspacePage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/searching"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Searching Workspace...</div>}>
                    <LazySearchingWorkspace algorithmId="linear-search" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/searching/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Searching Explorer...</div>}>
                    <SearchingExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/searching/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Searching Comparison Laboratory...</div>}>
                    <SearchingComparisonPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/searching/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Searching Workspace...</div>}>
                    <LazySearchingWorkspace />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/two-pointers"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Two-Pointer Workspace...</div>}>
                    <LazyTwoPointerWorkspace algorithmId="pair-with-target-sum" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/two-pointers/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Two-Pointer Explorer...</div>}>
                    <TwoPointerExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/two-pointers/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Two-Pointer Technique Lab...</div>}>
                    <TwoPointerComparisonPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/two-pointers/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Two-Pointer Workspace...</div>}>
                    <LazyTwoPointerWorkspace />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/sorting"
                element={<AlgorithmWorkspace adapter={bubbleSortAdapter} />}
              />
              <Route
                path="/workspace/sorting/bubble-sort"
                element={<AlgorithmWorkspace adapter={bubbleSortAdapter} />}
              />
              <Route
                path="/workspace/sorting/selection-sort"
                element={<AlgorithmWorkspace adapter={selectionSortAdapter} />}
              />
              <Route
                path="/workspace/sorting/insertion-sort"
                element={<AlgorithmWorkspace adapter={insertionSortAdapter} />}
              />
              <Route
                path="/workspace/sorting/merge-sort"
                element={<AlgorithmWorkspace adapter={mergeSortAdapter} />}
              />
              <Route
                path="/workspace/sorting/quick-sort-lomuto"
                element={<AlgorithmWorkspace adapter={quickSortLomutoAdapter} />}
              />
              <Route
                path="/workspace/sorting/quick-sort-hoare"
                element={<AlgorithmWorkspace adapter={quickSortHoareAdapter} />}
              />
              <Route
                path="/workspace/sorting/heap-sort"
                element={<AlgorithmWorkspace adapter={heapSortAdapter} />}
              />
              <Route
                path="/workspace/sorting/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Sorting Explorer...</div>}>
                    <SortingExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/sorting/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Comparison Laboratory...</div>}>
                    <SortingComparisonPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/sorting/:algorithmId"
                element={<LazySortingWorkspace />}
              />

              {/* Linear Data Structures (Phase 03) */}
              <Route
                path="/workspace/data-structures"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Data Structures Explorer...</div>}>
                    <DataStructuresExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/data-structures/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Data Structures Explorer...</div>}>
                    <DataStructuresExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/data-structures/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Data Structure Laboratory...</div>}>
                    <DataStructureLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/data-structures/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Data Structure Laboratory...</div>}>
                    <DataStructureLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/data-structures/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Data Structure Workspace...</div>}>
                    <DataStructureWorkspacePage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/linked-lists"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Data Structures Explorer...</div>}>
                    <DataStructuresExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/stacks"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Stack Workspace...</div>}>
                    <DataStructureWorkspacePage algorithmId="array-stack" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/queues"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Queue Workspace...</div>}>
                    <DataStructureWorkspacePage algorithmId="array-queue" />
                  </Suspense>
                }
              />

              {/* Non-Linear Data Structures */}
              <Route
                path="/workspace/trees"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Tree Studio...</div>}>
                    <TreeHashWorkspacePage algorithmId="binary-tree-preorder" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/trees/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Trees &amp; Hashing Explorer...</div>}>
                    <TreeHashExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/trees/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Trees &amp; Hashing Laboratory...</div>}>
                    <TreeHashLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/trees/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Trees &amp; Hashing Laboratory...</div>}>
                    <TreeHashLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/trees/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Tree Studio...</div>}>
                    <TreeHashWorkspacePage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/graphs"
                element={
                  <PlannedModulePage
                    category="Non-Linear Data Structures"
                    title="Graphs & Network Topologies"
                    description="Adjacency representations, Breadth-First Search (BFS), Depth-First Search (DFS), and shortest path algorithms."
                    plannedAlgorithms={['BFS Traversal', 'DFS Traversal', "Dijkstra's Algorithm", "Kruskal's MST"]}
                    targetPhase="Phase 05: Graphs & Networks"
                  />
                }
              />
              <Route
                path="/workspace/hashing"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Hashing Studio...</div>}>
                    <TreeHashWorkspacePage algorithmId="hash-separate-chaining" defaultGroup="hashing" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/hashing/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Hashing Explorer...</div>}>
                    <TreeHashExplorerPage defaultGroup="hashing" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/hashing/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Hashing Laboratory...</div>}>
                    <TreeHashLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/hashing/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Hashing Studio...</div>}>
                    <TreeHashWorkspacePage defaultGroup="hashing" />
                  </Suspense>
                }
              />

              {/* Advanced Algorithms */}
              <Route
                path="/workspace/recursion"
                element={
                  <PlannedModulePage
                    category="Advanced Algorithms"
                    title="Recursion & Call Stack Dynamics"
                    description="Call stack execution, stack frame activation records, base case termination, and recursion trees."
                    plannedAlgorithms={['Call Stack Visualizer', 'Tower of Hanoi', 'Recursive Tree']}
                    targetPhase="Phase 06: Advanced Paradigms"
                  />
                }
              />
              <Route
                path="/workspace/backtracking"
                element={
                  <PlannedModulePage
                    category="Advanced Algorithms"
                    title="Backtracking & Constraint Satisfaction"
                    description="Systematic exploration of state space trees with intelligent pruning and rollbacks."
                    plannedAlgorithms={['N-Queens Problem', 'Sudoku Solver', 'Maze Pathfinding']}
                    targetPhase="Phase 06: Advanced Paradigms"
                  />
                }
              />
              <Route
                path="/workspace/greedy"
                element={
                  <PlannedModulePage
                    category="Advanced Algorithms"
                    title="Greedy Algorithms"
                    description="Making locally optimal choices at each stage to discover global optimum solutions."
                    plannedAlgorithms={['Fractional Knapsack', 'Huffman Coding', 'Activity Selection']}
                    targetPhase="Phase 06: Advanced Paradigms"
                  />
                }
              />
              <Route
                path="/workspace/dp"
                element={
                  <PlannedModulePage
                    category="Advanced Algorithms"
                    title="Dynamic Programming"
                    description="Overlapping subproblems, optimal substructure, memoization caches, and bottom-up tabulation matrices."
                    plannedAlgorithms={['0/1 Knapsack', 'Longest Common Subsequence', 'Coin Change Table']}
                    targetPhase="Phase 06: Advanced Paradigms"
                  />
                }
              />

              {/* Educational Resources */}
              <Route path="/complexity" element={<ComplexityPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/about" element={<AboutPage />} />

              {/* Catch-all fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
        </TreeStudioProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

export default App;
