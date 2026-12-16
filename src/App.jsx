import { Suspense, lazy, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { AuthProvider } from './auth/AuthProvider.jsx';
import { useOptionalAuth } from './hooks/useAuth.js';
import { parseAuthCallbackFromUrl } from './auth/authConfig.js';
import { TreeStudioProvider } from './context/TreeStudioContext.jsx';
import { GraphStudioProvider } from './context/GraphStudioContext.jsx';
import { AdvancedStudioProvider } from './context/AdvancedStudioContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.jsx';
import { AppInitializationLoader } from './components/loading/AlgorithmLoadingAnimation.jsx';
import {
  ContextualRouteLoader,
  NavigationLoadingProvider,
} from './components/loading/ContextualLoaders.jsx';
import { AdaptiveLoadingProvider } from './loading/AdaptiveLoadingContext.jsx';
import { scheduleRoutePreload } from './loading/routePreloader.js';

// Lazy Authenticated Platform Pages (protected behind ProtectedRoute)
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage.jsx').then((m) => ({ default: m.OverviewPage }))
);
const RoadmapPage = lazy(() =>
  import('./pages/RoadmapPage.jsx').then((m) => ({ default: m.RoadmapPage }))
);
const ComplexityPage = lazy(() =>
  import('./pages/ComplexityPage.jsx').then((m) => ({ default: m.ComplexityPage }))
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage.jsx').then((m) => ({ default: m.ProgressPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage }))
);
const AlgorithmLibraryPage = lazy(() =>
  import('./pages/AlgorithmLibraryPage.jsx').then((m) => ({ default: m.AlgorithmLibraryPage }))
);
const CategoryExplorerPage = lazy(() =>
  import('./pages/CategoryExplorerPage.jsx').then((m) => ({ default: m.CategoryExplorerPage }))
);
const LearningResourcesPage = lazy(() =>
  import('./pages/LearningResourcesPage.jsx').then((m) => ({ default: m.LearningResourcesPage }))
);
const ResourceDetailPage = lazy(() =>
  import('./pages/ResourceDetailPage.jsx').then((m) => ({ default: m.ResourceDetailPage }))
);
const ComparisonArenaPage = lazy(() =>
  import('./pages/ComparisonArenaPage.jsx').then((m) => ({ default: m.ComparisonArenaPage }))
);
const RaceArenaPage = lazy(() =>
  import('./pages/RaceArenaPage.jsx').then((m) => ({ default: m.RaceArenaPage }))
);
const StressTestPage = lazy(() =>
  import('./pages/StressTestPage.jsx').then((m) => ({ default: m.StressTestPage }))
);
const CodeStudioPage = lazy(() =>
  import('./pages/CodeStudioPage.jsx').then((m) => ({ default: m.CodeStudioPage }))
);
const LaboratoriesPage = lazy(() =>
  import('./pages/LaboratoriesPage.jsx').then((m) => ({ default: m.LaboratoriesPage }))
);
const MemoryLayoutLabPage = lazy(() => import('./pages/MemoryLayoutLabPage.jsx'));
const StackHeapLabPage = lazy(() => import('./pages/StackHeapLabPage.jsx'));
const CpuCacheLabPage = lazy(() => import('./pages/CpuCacheLabPage.jsx'));
const PracticeArenaPage = lazy(() => import('./pages/PracticeArenaPage.jsx'));
const AutocompleteLabPage = lazy(() => import('./pages/labs/AutocompleteLabPage.jsx'));
const PathfindingLabPage = lazy(() => import('./pages/labs/PathfindingLabPage.jsx'));
const ConsistentHashingLabPage = lazy(() => import('./pages/labs/ConsistentHashingLabPage.jsx'));
const LruCacheLabPage = lazy(() => import('./pages/labs/LruCacheLabPage.jsx'));
const CustomVisualizerPage = lazy(() => import('./pages/labs/CustomVisualizerPage.jsx'));
const CrossLanguageBenchmarkPage = lazy(() => import('./pages/labs/CrossLanguageBenchmarkPage.jsx'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx'));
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

// Public Authentication & Privacy Pages + Protected Personal Pages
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
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage.jsx').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage.jsx').then((m) => ({ default: m.TermsPage }))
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

const LAB_REDIRECT_MAP = {
  sorting: '/workspace/sorting/compare',
  'sorting-lab': '/workspace/sorting/compare',
  searching: '/workspace/searching/compare',
  'searching-lab': '/workspace/searching/compare',
  'two-pointers': '/workspace/two-pointers/compare',
  'two-pointer-lab': '/workspace/two-pointers/compare',
  'sliding-window': '/workspace/sliding-window/compare',
  'sliding-window-lab': '/workspace/sliding-window/compare',
  strings: '/workspace/strings/compare',
  'string-lab': '/workspace/strings/compare',
  'data-structures': '/workspace/data-structures/compare',
  'ds-lab': '/workspace/data-structures/compare',
  trees: '/workspace/trees/laboratory',
  hashing: '/workspace/trees/laboratory',
  'tree-hash-lab': '/workspace/trees/laboratory',
  graphs: '/workspace/graphs/compare',
  'graph-lab': '/workspace/graphs/compare',
  advanced: '/workspace/advanced/compare',
  'advanced-lab': '/workspace/advanced/compare',
};

function AlgorithmWorkspaceRedirect() {
  const { category, algorithm } = useParams();
  return <Navigate to={`/workspace/${category}/${algorithm}`} replace />;
}

function LabRouteRedirect() {
  const { lab } = useParams();
  const target = LAB_REDIRECT_MAP[String(lab || '').toLowerCase()] || '/labs';
  return <Navigate to={target} replace />;
}

function RouteSuspense({ variant = null, children }) {
  return (
    <Suspense fallback={<ContextualRouteLoader variant={variant} />}>
      {children}
    </Suspense>
  );
}

function AuthRouteCoordinator({ children }) {
  const navigate = useNavigate();
  const { isInitializing, isAuthenticated, callbackOutcome, clearCallbackOutcome } = useOptionalAuth();
  const pendingUrlCallback = parseAuthCallbackFromUrl().hasCallback;

  useEffect(() => {
    if (!isInitializing && isAuthenticated && import.meta.env?.MODE !== 'test') {
      scheduleRoutePreload('/algorithms');
      scheduleRoutePreload('/practice');
    }
  }, [isInitializing, isAuthenticated]);

  useEffect(() => {
    if (!isInitializing && callbackOutcome?.nextRoute) {
      const target = callbackOutcome.nextRoute;
      clearCallbackOutcome();
      navigate(target, { replace: true });
    }
  }, [isInitializing, callbackOutcome, clearCallbackOutcome, navigate]);

  if (isInitializing && pendingUrlCallback) {
    return (
      <AppInitializationLoader
        status="Initializing AlgoLens"
        detail="Completing authentication callback..."
      />
    );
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
                  <AdaptiveLoadingProvider>
                    <NavigationLoadingProvider>
                      <AuthRouteCoordinator>
                      <Routes>
                        {/* Public Authentication & Support Routes (never mount AppShell or curriculum) */}
                        <Route
                          path="/login"
                          element={
                            <Suspense fallback={<AppInitializationLoader status="Preparing Sign In" detail="Loading authentication interface..." />}>
                              <LoginPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/signup"
                          element={
                            <Suspense fallback={<AppInitializationLoader status="Preparing Registration" detail="Loading account interface..." />}>
                              <SignupPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/verify"
                          element={
                            <Suspense fallback={<AppInitializationLoader status="Preparing Verification" detail="Loading verification screen..." />}>
                              <VerifyPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/forgot-password"
                          element={
                            <Suspense fallback={<AppInitializationLoader status="Preparing Recovery" detail="Loading password recovery..." />}>
                              <ForgotPasswordPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/reset-password"
                          element={
                            <Suspense fallback={<AppInitializationLoader status="Preparing Reset" detail="Loading password reset..." />}>
                              <ResetPasswordPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/auth/callback"
                          element={
                            <Suspense fallback={<AppInitializationLoader status="Completing Sign In" detail="Verifying authentication callback..." />}>
                              <AuthCallbackPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/privacy"
                          element={
                            <Suspense fallback={<ContextualRouteLoader variant="content" />}>
                              <PrivacyPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/terms"
                          element={
                            <Suspense fallback={<ContextualRouteLoader variant="content" />}>
                              <TermsPage />
                            </Suspense>
                          }
                        />
                        <Route
                          path="/support"
                          element={
                            <Suspense fallback={<ContextualRouteLoader variant="content" />}>
                              <PrivacyPage />
                            </Suspense>
                          }
                        />

                        {/* Mandatory Authenticated Application Shell */}
                        <Route
                          element={
                            <ProtectedRoute>
                              <AppShell />
                            </ProtectedRoute>
                          }
                        >
                          {/* Personal Dashboard & Primary Dedicated Navigation */}
                          <Route path="/" element={<Navigate to="/dashboard" replace />} />
                          <Route
                            path="/dashboard"
                            element={
                              <RouteSuspense variant="dashboard">
                                <OverviewPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/algorithms"
                            element={
                              <RouteSuspense variant="content">
                                <AlgorithmLibraryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/algorithms/:category"
                            element={
                              <RouteSuspense variant="content">
                                <CategoryExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/algorithms/:category/:algorithm"
                            element={<AlgorithmWorkspaceRedirect />}
                          />
                          <Route
                            path="/library"
                            element={
                              <RouteSuspense variant="content">
                                <AlgorithmLibraryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/learning"
                            element={
                              <RouteSuspense variant="content">
                                <ProgressPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/progress"
                            element={
                              <RouteSuspense variant="content">
                                <ProgressPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/resources"
                            element={
                              <RouteSuspense variant="resources">
                                <LearningResourcesPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/resources/:resource"
                            element={
                              <RouteSuspense variant="resources">
                                <ResourceDetailPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/roadmap"
                            element={
                              <RouteSuspense variant="resources">
                                <RoadmapPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/complexity"
                            element={
                              <RouteSuspense variant="resources">
                                <ComplexityPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs"
                            element={
                              <RouteSuspense variant="labs">
                                <LaboratoriesPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/memory-layout"
                            element={
                              <RouteSuspense variant="hardware-lab">
                                <MemoryLayoutLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/stack-heap"
                            element={
                              <RouteSuspense variant="hardware-lab">
                                <StackHeapLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/cpu-cache"
                            element={
                              <RouteSuspense variant="hardware-lab">
                                <CpuCacheLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route path="/labs/:lab" element={<LabRouteRedirect />} />
                          <Route
                            path="/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <ComparisonArenaPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/race"
                            element={
                              <RouteSuspense variant="labs">
                                <RaceArenaPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/stress-test"
                            element={
                              <RouteSuspense variant="labs">
                                <StressTestPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/code-studio"
                            element={
                              <RouteSuspense variant="content">
                                <CodeStudioPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/saved"
                            element={
                              <RouteSuspense variant="content">
                                <SavedAlgorithmsPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/settings"
                            element={
                              <RouteSuspense variant="content">
                                <AccountSettingsPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/account/settings"
                            element={
                              <RouteSuspense variant="content">
                                <AccountSettingsPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/account/security"
                            element={
                              <RouteSuspense variant="content">
                                <AccountSecurityPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/profile"
                            element={
                              <RouteSuspense variant="content">
                                <ProfilePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/help"
                            element={
                              <RouteSuspense variant="content">
                                <AboutPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/about"
                            element={
                              <RouteSuspense variant="content">
                                <AboutPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/practice"
                            element={
                              <RouteSuspense variant="practice">
                                <PracticeArenaPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/autocomplete"
                            element={
                              <RouteSuspense variant="systems-autocomplete">
                                <AutocompleteLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/pathfinding"
                            element={
                              <RouteSuspense variant="systems-pathfinding">
                                <PathfindingLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/consistent-hashing"
                            element={
                              <RouteSuspense variant="systems-hashing">
                                <ConsistentHashingLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/lru-cache"
                            element={
                              <RouteSuspense variant="systems-lru">
                                <LruCacheLabPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/custom-visualizer"
                            element={
                              <RouteSuspense variant="studio">
                                <CustomVisualizerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/labs/cross-language-benchmark"
                            element={
                              <RouteSuspense variant="studio">
                                <CrossLanguageBenchmarkPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/analytics"
                            element={
                              <RouteSuspense variant="overview">
                                <AnalyticsPage />
                              </RouteSuspense>
                            }
                          />

                          {/* Preserved 185 Workspace Routes */}
                          <Route
                            path="/workspace/sliding-window/:algorithmId?"
                            element={
                              <RouteSuspense variant="sliding-window">
                                <SlidingWindowPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/arrays"
                            element={
                              <RouteSuspense variant="sorting">
                                <LazyArrayDemoWorkspace />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/strings"
                            element={
                              <RouteSuspense variant="strings">
                                <StringExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/strings/explorer"
                            element={
                              <RouteSuspense variant="strings">
                                <StringExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/strings/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <StringLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/strings/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <StringLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/strings/:algorithmId"
                            element={
                              <RouteSuspense variant="strings">
                                <StringWorkspacePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/strings"
                            element={
                              <RouteSuspense variant="strings">
                                <StringExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/strings/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <StringLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/strings/:algorithmId"
                            element={
                              <RouteSuspense variant="strings">
                                <StringWorkspacePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/searching"
                            element={
                              <RouteSuspense variant="searching">
                                <LazySearchingWorkspace algorithmId="linear-search" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/searching/explorer"
                            element={
                              <RouteSuspense variant="searching">
                                <SearchingExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/searching/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <SearchingComparisonPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/searching/:algorithmId"
                            element={
                              <RouteSuspense variant="searching">
                                <LazySearchingWorkspace />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/two-pointers"
                            element={
                              <RouteSuspense variant="two-pointers">
                                <LazyTwoPointerWorkspace algorithmId="pair-with-target-sum" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/two-pointers/explorer"
                            element={
                              <RouteSuspense variant="two-pointers">
                                <TwoPointerExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/two-pointers/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <TwoPointerComparisonPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/two-pointers/:algorithmId"
                            element={
                              <RouteSuspense variant="two-pointers">
                                <LazyTwoPointerWorkspace />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/sorting"
                            element={
                              <RouteSuspense variant="sorting">
                                <LazySortingWorkspace algorithmId="bubble-sort" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/sorting/explorer"
                            element={
                              <RouteSuspense variant="sorting">
                                <SortingExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/sorting/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <SortingComparisonPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/sorting/:algorithmId"
                            element={
                              <RouteSuspense variant="sorting">
                                <LazySortingWorkspace />
                              </RouteSuspense>
                            }
                          />

                          {/* Linear Data Structures */}
                          <Route
                            path="/workspace/data-structures"
                            element={
                              <RouteSuspense variant="data-structures">
                                <DataStructuresExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/data-structures/explorer"
                            element={
                              <RouteSuspense variant="data-structures">
                                <DataStructuresExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/data-structures/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <DataStructureLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/data-structures/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <DataStructureLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/data-structures/:algorithmId"
                            element={
                              <RouteSuspense variant="data-structures">
                                <DataStructureWorkspacePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/linked-lists"
                            element={
                              <RouteSuspense variant="data-structures">
                                <DataStructuresExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/stacks"
                            element={
                              <RouteSuspense variant="data-structures">
                                <DataStructureWorkspacePage algorithmId="array-stack" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/queues"
                            element={
                              <RouteSuspense variant="data-structures">
                                <DataStructureWorkspacePage algorithmId="array-queue" />
                              </RouteSuspense>
                            }
                          />

                          {/* Non-Linear Data Structures */}
                          <Route
                            path="/workspace/trees"
                            element={
                              <RouteSuspense variant="trees">
                                <TreeHashWorkspacePage algorithmId="binary-tree-preorder" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/trees/explorer"
                            element={
                              <RouteSuspense variant="trees">
                                <TreeHashExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/trees/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <TreeHashLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/trees/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <TreeHashLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/trees/:algorithmId"
                            element={
                              <RouteSuspense variant="trees">
                                <TreeHashWorkspacePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/graphs"
                            element={
                              <RouteSuspense variant="graphs">
                                <GraphWorkspacePage algorithmId="graph-bfs" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/graphs/explorer"
                            element={
                              <RouteSuspense variant="graphs">
                                <GraphExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/graphs/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <GraphLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/graphs/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <GraphLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/graphs/:algorithmId"
                            element={
                              <RouteSuspense variant="graphs">
                                <GraphWorkspacePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/hashing"
                            element={
                              <RouteSuspense variant="hashing">
                                <TreeHashWorkspacePage algorithmId="hash-separate-chaining" defaultGroup="hashing" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/hashing/explorer"
                            element={
                              <RouteSuspense variant="hashing">
                                <TreeHashExplorerPage defaultGroup="hashing" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/hashing/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <TreeHashLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/hashing/:algorithmId"
                            element={
                              <RouteSuspense variant="hashing">
                                <TreeHashWorkspacePage defaultGroup="hashing" />
                              </RouteSuspense>
                            }
                          />

                          {/* Advanced Algorithms */}
                          <Route
                            path="/workspace/advanced"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedWorkspacePage algorithmId="fibonacci-recursion" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/advanced/explorer"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedExplorerPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/advanced/compare"
                            element={
                              <RouteSuspense variant="labs">
                                <AdvancedLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/advanced/laboratory"
                            element={
                              <RouteSuspense variant="labs">
                                <AdvancedLaboratoryPage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/advanced/:algorithmId"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedWorkspacePage />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/recursion"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedWorkspacePage algorithmId="fibonacci-recursion" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/backtracking"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedWorkspacePage algorithmId="n-queens" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/greedy"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedWorkspacePage algorithmId="activity-selection" />
                              </RouteSuspense>
                            }
                          />
                          <Route
                            path="/workspace/dp"
                            element={
                              <RouteSuspense variant="advanced">
                                <AdvancedWorkspacePage algorithmId="fibonacci-dp" />
                              </RouteSuspense>
                            }
                          />

                          <Route path="*" element={<Navigate to="/dashboard" replace />} />
                        </Route>
                      </Routes>
                    </AuthRouteCoordinator>
                  </NavigationLoadingProvider>
                </AdaptiveLoadingProvider>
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
