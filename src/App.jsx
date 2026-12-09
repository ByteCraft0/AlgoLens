import { Suspense, lazy, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { AuthProvider } from './auth/AuthProvider.jsx';
import { useOptionalAuth } from './hooks/useAuth.js';
import { parseAuthCallbackFromUrl } from './auth/authConfig.js';
import { TreeStudioProvider } from './context/TreeStudioContext.jsx';
import { GraphStudioProvider } from './context/GraphStudioContext.jsx';
import { AdvancedStudioProvider } from './context/AdvancedStudioContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';

import { OverviewPage } from './pages/OverviewPage.jsx';
import { RoadmapPage } from './pages/RoadmapPage.jsx';
import { ComplexityPage } from './pages/ComplexityPage.jsx';
import { ProgressPage } from './pages/ProgressPage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { WorkspaceSkeleton } from './components/ui/MotionPrimitives.jsx';

const AlgorithmLibraryPage = lazy(() =>
  import('./pages/AlgorithmLibraryPage.jsx').then((m) => ({ default: m.AlgorithmLibraryPage }))
);
const LaboratoriesPage = lazy(() =>
  import('./pages/LaboratoriesPage.jsx').then((m) => ({ default: m.LaboratoriesPage }))
);
const LazyArrayDemoWorkspace = lazy(() =>
  Promise.all([
    import('./components/workspace/AlgorithmWorkspace.jsx'),
    import('./algorithms/arrays/engineDemoAdapter.js'),
  ]).then(([ws, ad]) => ({
    default: function ArrayDemoRoute() {
      const Workspace = ws.AlgorithmWorkspace;
      return <Workspace adapter={ad.engineDemoAdapter} />;
    },
  }))
);
const LazySortingWorkspace = lazy(() =>
  import('./components/workspace/LazySortingWorkspace.jsx').then((m) => ({
    default: m.LazySortingWorkspace,
  }))
);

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

const GraphWorkspacePage = lazy(() => import('./pages/GraphWorkspacePage.jsx'));
const GraphExplorerPage = lazy(() => import('./pages/GraphExplorerPage.jsx'));
const GraphLaboratoryPage = lazy(() => import('./pages/GraphLaboratoryPage.jsx'));
const AdvancedWorkspacePage = lazy(() => import('./pages/AdvancedWorkspacePage.jsx'));
const AdvancedExplorerPage = lazy(() => import('./pages/AdvancedExplorerPage.jsx'));
const AdvancedLaboratoryPage = lazy(() => import('./pages/AdvancedLaboratoryPage.jsx'));

// Lazy Authentication, Profile, Account & Saved Algorithms Routes (zero initial Guest bundle impact)
const LoginPage = lazy(() =>
  import('./pages/LoginPage.jsx').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('./pages/SignupPage.jsx').then((m) => ({ default: m.SignupPage }))
);
const VerifyPage = lazy(() =>
  import('./pages/VerifyPage.jsx').then((m) => ({ default: m.VerifyPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage.jsx').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage.jsx').then((m) => ({ default: m.ResetPasswordPage }))
);
const AuthCallbackPage = lazy(() =>
  import('./pages/AuthCallbackPage.jsx').then((m) => ({ default: m.AuthCallbackPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage.jsx').then((m) => ({ default: m.ProfilePage }))
);
const AccountSettingsPage = lazy(() =>
  import('./pages/AccountSettingsPage.jsx').then((m) => ({ default: m.AccountSettingsPage }))
);
const AccountSecurityPage = lazy(() =>
  import('./pages/AccountSecurityPage.jsx').then((m) => ({ default: m.AccountSecurityPage }))
);
const SavedAlgorithmsPage = lazy(() =>
  import('./pages/SavedAlgorithmsPage.jsx').then((m) => ({ default: m.SavedAlgorithmsPage }))
);

function AuthRouteCoordinator({ children }) {
  const navigate = useNavigate();
  const { isInitializing, callbackOutcome, clearCallbackOutcome } = useOptionalAuth();
  const pendingUrlCallback = parseAuthCallbackFromUrl().hasCallback;

  useEffect(() => {
    if (!isInitializing && callbackOutcome?.nextRoute) {
      const target = callbackOutcome.nextRoute;
      clearCallbackOutcome();
      navigate(target, { replace: true });
    }
  }, [isInitializing, callbackOutcome, clearCallbackOutcome, navigate]);

  if (isInitializing && pendingUrlCallback) {
    return <WorkspaceSkeleton />;
  }

  return children;
}

export function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
        <TreeStudioProvider>
          <GraphStudioProvider>
            <AdvancedStudioProvider>
              <HashRouter>
              <AuthRouteCoordinator>
          <Routes>
            <Route element={<AppShell />}>
              {/* Workspace Root & Overview */}
              <Route path="/" element={<OverviewPage />} />
              <Route
                path="/library"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <AlgorithmLibraryPage />
                  </Suspense>
                }
              />
              <Route
                path="/labs"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <LaboratoriesPage />
                  </Suspense>
                }
              />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/workspace/sliding-window/:algorithmId?" element={<Suspense fallback={<WorkspaceSkeleton />}><SlidingWindowPage /></Suspense>} />

              {/* Fundamentals */}
              <Route
                path="/workspace/arrays"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <LazyArrayDemoWorkspace />
                  </Suspense>
                }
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
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <LazySortingWorkspace algorithmId="bubble-sort" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/sorting/explorer"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <SortingExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/sorting/compare"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <SortingComparisonPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/sorting/:algorithmId"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <LazySortingWorkspace />
                  </Suspense>
                }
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
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Graph Studio...</div>}>
                    <GraphWorkspacePage algorithmId="graph-bfs" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/graphs/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Graph Explorer...</div>}>
                    <GraphExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/graphs/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Graph Comparison Lab...</div>}>
                    <GraphLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/graphs/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Graph Comparison Lab...</div>}>
                    <GraphLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/graphs/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Graph Studio...</div>}>
                    <GraphWorkspacePage />
                  </Suspense>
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
                path="/workspace/advanced"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Advanced Studio...</div>}>
                    <AdvancedWorkspacePage algorithmId="fibonacci-recursion" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/advanced/explorer"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Advanced Explorer...</div>}>
                    <AdvancedExplorerPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/advanced/compare"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Advanced Comparison Lab...</div>}>
                    <AdvancedLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/advanced/laboratory"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Advanced Comparison Lab...</div>}>
                    <AdvancedLaboratoryPage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/advanced/:algorithmId"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Advanced Studio...</div>}>
                    <AdvancedWorkspacePage />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/recursion"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Recursion Studio...</div>}>
                    <AdvancedWorkspacePage algorithmId="fibonacci-recursion" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/backtracking"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Backtracking Studio...</div>}>
                    <AdvancedWorkspacePage algorithmId="n-queens" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/greedy"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading Greedy Studio...</div>}>
                    <AdvancedWorkspacePage algorithmId="activity-selection" />
                  </Suspense>
                }
              />
              <Route
                path="/workspace/dp"
                element={
                  <Suspense fallback={<div className="p-8 text-xs font-mono text-[#8B949E]">Loading DP Studio...</div>}>
                    <AdvancedWorkspacePage algorithmId="fibonacci-dp" />
                  </Suspense>
                }
              />

              {/* Educational Resources */}
              <Route path="/complexity" element={<ComplexityPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/about" element={<AboutPage />} />

              {/* Authentication & Personalized Account Routes (Lazy) */}
              <Route
                path="/login"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <LoginPage />
                  </Suspense>
                }
              />
              <Route
                path="/signup"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <SignupPage />
                  </Suspense>
                }
              />
              <Route
                path="/verify"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <VerifyPage />
                  </Suspense>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <ForgotPasswordPage />
                  </Suspense>
                }
              />
              <Route
                path="/reset-password"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <ResetPasswordPage />
                  </Suspense>
                }
              />
              <Route
                path="/auth/callback"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <AuthCallbackPage />
                  </Suspense>
                }
              />
              <Route
                path="/profile"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <ProfilePage />
                  </Suspense>
                }
              />
              <Route
                path="/saved"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <SavedAlgorithmsPage />
                  </Suspense>
                }
              />
              <Route
                path="/account/settings"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <AccountSettingsPage />
                  </Suspense>
                }
              />
              <Route
                path="/account/security"
                element={
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    <AccountSecurityPage />
                  </Suspense>
                }
              />

              {/* Catch-all fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
              </AuthRouteCoordinator>
        </HashRouter>
        </AdvancedStudioProvider>
        </GraphStudioProvider>
        </TreeStudioProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

export default App;
