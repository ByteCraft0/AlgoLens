import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header.jsx';
import { Sidebar } from './Sidebar.jsx';
import { SearchModal } from './SearchModal.jsx';
import { SettingsModal } from './SettingsModal.jsx';
import { recordRecentWorkspace } from '../../services/storageService.js';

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
  if (parts[0] !== 'workspace' || parts.length < 2) return null;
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const location = useLocation();
  const prevFocusRef = useRef(null);

  // Track recently visited workspace routes for dashboard quick-resume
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

  // Close mobile drawer on route navigation
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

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

  const openSearch = () => {
    prevFocusRef.current = document.activeElement;
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    const target = prevFocusRef.current;
    prevFocusRef.current = null;
    if (target && typeof target.focus === 'function') {
      requestAnimationFrame(() => target.focus());
    }
  };

  const openSettings = () => {
    prevFocusRef.current = document.activeElement;
    setSettingsOpen(true);
  };

  const closeSettings = () => {
    setSettingsOpen(false);
    const target = prevFocusRef.current;
    prevFocusRef.current = null;
    if (target && typeof target.focus === 'function') {
      requestAnimationFrame(() => target.focus());
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-slate-900 flex flex-col font-sans transition-colors">
      <Header
        onOpenSearch={openSearch}
        onOpenSettings={openSettings}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div className="flex-1 flex w-full">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenSettings={openSettings}
        />

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>

      <SearchModal
        isOpen={searchOpen}
        onClose={closeSearch}
        onOpenSettings={openSettings}
      />
      <SettingsModal isOpen={settingsOpen} onClose={closeSettings} />
    </div>
  );
}
