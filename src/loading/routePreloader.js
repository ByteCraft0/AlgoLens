/**
 * @file routePreloader.js
 * Selective, low-priority route preloader for P07.4 Adaptive Loading Engine.
 * Respects saveData, slow connections, hidden tabs, and NEVER preloads heavy runtimes
 * like Pyodide or Monaco without explicit user navigation/execution intent.
 */

const preloadedRoutes = new Set();

const ROUTE_IMPORTERS = {
  '/dashboard': () => import('../pages/OverviewPage.jsx'),
  '/algorithms': () => import('../pages/AlgorithmLibraryPage.jsx'),
  '/practice': () => import('../pages/PracticeArenaPage.jsx'),
  '/labs': () => import('../pages/LaboratoriesPage.jsx'),
  '/resources': () => import('../pages/LearningResourcesPage.jsx'),
};

export function canPreloadRoutes() {
  if (typeof document !== 'undefined' && document.hidden) {
    return false;
  }
  if (typeof navigator !== 'undefined' && navigator.connection) {
    if (navigator.connection.saveData) return false;
    const eff = navigator.connection.effectiveType;
    if (eff === 'slow-2g' || eff === '2g') return false;
  }
  return true;
}

export function scheduleRoutePreload(routePath) {
  if (!routePath || preloadedRoutes.has(routePath)) return false;
  const importer = ROUTE_IMPORTERS[routePath];
  if (!importer || !canPreloadRoutes()) return false;

  const run = () => {
    if (!canPreloadRoutes() || preloadedRoutes.has(routePath)) return;
    preloadedRoutes.add(routePath);
    Promise.resolve(importer()).catch(() => {
      preloadedRoutes.delete(routePath);
    });
  };

  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    setTimeout(run, 350);
  }
  return true;
}

export function getPreloadedRoutesCount() {
  return preloadedRoutes.size;
}

export function resetPreloadedRoutesForTest() {
  preloadedRoutes.clear();
}
