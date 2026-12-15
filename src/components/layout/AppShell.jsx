import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { Header } from './Header.jsx';
import { Sidebar } from './Sidebar.jsx';
import { recordRecentWorkspace } from '../../services/storageService.js';
import { LoadingErrorBoundary } from '../loading/ContextualLoaders.jsx';
import { RouteTransitionLayer } from '../loading/RouteTransitionLayer.jsx';
import { useCompanionPreferences } from '../../hooks/useCompanionPreferences.js';

const loadSearchModal = () =>
  import('./SearchModal.jsx').then((m) => ({ default: m.SearchModal }));
const loadSettingsModal = () =>
  import('./SettingsModal.jsx').then((m) => ({ default: m.SettingsModal }));
const loadCompanionHost = () =>
  import('../companions/CompanionHost.jsx').then((m) => ({ default: m.CompanionHost }));
const loadMascotExitHost = () =>
  import('../../codestudio/mascot/MascotExitHost.jsx').then((m) => ({ default: m.MascotExitHost }));

const LazySearchModal = lazy(loadSearchModal);
const LazySettingsModal = lazy(loadSettingsModal);
const LazyCompanionHost = lazy(loadCompanionHost);
const LazyMascotExitHost = lazy(loadMascotExitHost);

const WORKSPACE_CATEGORY_LABELS = {
  sorting: 'Sorting',
  searching: 'Searching',
  'two-pointers': 'Two Pointers',
  'sliding-window': 'Sliding Window',
  strings: 'Strings',
  'data-structures': 'Linked Structures',
  trees: 'Trees',
  hashing: 'Hashing',
  graphs: 'Graphs',
  advanced: 'Advanced Algorithms',
  arrays: 'Arrays',
};

function formatWorkspaceTitle(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if ((parts[0] !== 'workspace' && parts[0] !== 'algorithms') || parts.length < 2) return null;
  if (parts[0] === 'algorithms' && parts.length < 3) return null;
  const categorySlug = parts[1];
  const category = WORKSPACE_CATEGORY_LABELS[categorySlug] || categorySlug;
  const sub = parts[2];

  if (!sub && categorySlug === 'arrays') {
    return { category, title: 'Array Engine Demo', kind: 'tool' };
  }
  if (!sub) {
    return { category, title: `${category} Workspace`, kind: 'algorithm' };
  }
  if (sub === 'explorer') {
    return { category, title: `${category} Explorer`, kind: 'tool' };
  }
  if (sub === 'compare' || sub === 'laboratory') {
    return { category, title: `${category} Comparison Lab`, kind: 'tool' };
  }
  const formattedSub = sub
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return { category, title: formattedSub, kind: 'algorithm' };
}

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [studioZenMode, setStudioZenMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [retrySeq, setRetrySeq] = useState(0);
  const location = useLocation();
  const isCodeStudio = location.pathname.startsWith('/code-studio');
  const { spidyEnabled } = useCompanionPreferences();

  // Preload Spidy/WebByte artwork when enabled so Code Studio entrance is lag-free
  useEffect(() => {
    if (!spidyEnabled || import.meta.env?.MODE === 'test') return undefined;
    const id = setTimeout(() => {
      import('../../codestudio/mascot/MascotStage.jsx').catch(() => {});
    }, 120);
    return () => clearTimeout(id);
  }, [spidyEnabled]);
  const navigationType = useNavigationType();
  const prevFocusRef = useRef(null);
  const mainRef = useRef(null);
  const scrollPositionsRef = useRef(new Map());

  // Track recently visited workspace routes for Continue Learning
  useEffect(() => {
    const info = formatWorkspaceTitle(location.pathname);
    if (info) {
      recordRecentWorkspace({
        path: location.pathname,
        title: info.title,
        category: info.category,
        kind: info.kind,
      });
    }
  }, [location.pathname]);

  // Save & restore scroll positions cleanly on main content container
  useLayoutEffect(() => {
    const el = mainRef.current;
    const positions = scrollPositionsRef.current;
    if (!el) return undefined;

    if (navigationType === 'POP' && positions.has(location.key)) {
      el.scrollTop = positions.get(location.key) || 0;
    } else {
      el.scrollTop = 0;
    }

    const currentKey = location.key;
    return () => {
      if (positions.size > 40) {
        const oldest = positions.keys().next().value;
        positions.delete(oldest);
      }
      positions.set(currentKey, el.scrollTop);
    };
  }, [location.key, location.pathname, navigationType]);

  // Close mobile drawer & reset Zen mode on route navigation
  useEffect(() => {
    setSidebarOpen(false);
    if (!isCodeStudio) {
      setStudioZenMode(false);
    }
  }, [location.pathname, isCodeStudio]);

  useEffect(() => {
    const onZenEvent = (e) => {
      setStudioZenMode(Boolean(e?.detail?.zenMode));
    };
    window.addEventListener('algolens:studio-zen', onZenEvent);
    return () => window.removeEventListener('algolens:studio-zen', onZenEvent);
  }, []);

  // Global Ctrl+K / Cmd+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!searchOpen) {
          prevFocusRef.current = document.activeElement;
        }
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

  const openSearch = useCallback(() => {
    prevFocusRef.current = document.activeElement;
    loadSearchModal();
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    const target = prevFocusRef.current;
    prevFocusRef.current = null;
    if (target && typeof target.focus === 'function') {
      requestAnimationFrame(() => target.focus());
    }
  }, []);

  const openSettings = useCallback(() => {
    prevFocusRef.current = document.activeElement;
    loadSettingsModal();
    setSettingsOpen(true);
  }, []);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    const target = prevFocusRef.current;
    prevFocusRef.current = null;
    if (target && typeof target.focus === 'function') {
      requestAnimationFrame(() => target.focus());
    }
  }, []);

  const [hasOpenedSearch, setHasOpenedSearch] = useState(false);
  const [hasOpenedSettings, setHasOpenedSettings] = useState(false);

  useEffect(() => {
    if (searchOpen) setHasOpenedSearch(true);
  }, [searchOpen]);

  useEffect(() => {
    if (settingsOpen) setHasOpenedSettings(true);
  }, [settingsOpen]);

  return (
    <div className="h-dvh h-screen overflow-hidden bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-slate-900 flex flex-col font-sans transition-colors">
      <Header
        onOpenSearch={openSearch}
        onOpenSettings={openSettings}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div className="flex-1 min-h-0 flex w-full overflow-hidden">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          forceCollapsed={isCodeStudio}
          zenMode={isCodeStudio && studioZenMode}
        />

        <main
          ref={mainRef}
          tabIndex={-1}
          className={`flex-1 min-w-0 h-full ${
            isCodeStudio ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'
          } focus:outline-none`}
        >
          <LoadingErrorBoundary key={`${location.pathname}:${retrySeq}`} onRetry={() => setRetrySeq((s) => s + 1)}>
            <RouteTransitionLayer>
              <Outlet />
            </RouteTransitionLayer>
          </LoadingErrorBoundary>
        </main>
      </div>

      {(searchOpen || hasOpenedSearch) && (
        <Suspense fallback={null}>
          <LazySearchModal
            isOpen={searchOpen}
            onClose={closeSearch}
            onOpenSettings={openSettings}
          />
        </Suspense>
      )}
      {(settingsOpen || hasOpenedSettings) && (
        <Suspense fallback={null}>
          <LazySettingsModal isOpen={settingsOpen} onClose={closeSettings} />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <LazyCompanionHost global />
        <LazyMascotExitHost />
      </Suspense>
    </div>
  );
}
