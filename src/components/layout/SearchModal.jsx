import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, Layers, Sun, Moon, Settings, History, Compass, Terminal } from 'lucide-react';
import { getRecentWorkspaces } from '../../services/storageService.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { getStudioCommands, subscribeStudioCommands } from '../../codestudio/studioCommandRegistry.js';

export function SearchModal({ isOpen, onClose, onOpenSettings }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchFn, setSearchFn] = useState(null);
  const [studioCommands, setStudioCommands] = useState(() => getStudioCommands());

  useEffect(() => {
    return subscribeStudioCommands(setStudioCommands);
  }, []);
  const inputRef = useRef(null);
  const previousFocusRef = useRef(null);
  const wasOpenRef = useRef(false);
  const navigate = useNavigate();
  const { isDark, setTheme } = useTheme();

  useEffect(() => {
    if (!isOpen || searchFn) return undefined;
    let active = true;
    import('../../algorithms/registry.js').then((mod) => {
      if (active && typeof mod.searchRegistry === 'function') {
        setSearchFn(() => mod.searchRegistry);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, searchFn]);

  const commandActions = useMemo(
    () => [
      {
        id: 'action-toggle-theme',
        name: isDark ? 'Switch to Clean Light Theme' : 'Switch to Developer Dark Theme',
        categoryName: 'Action • Appearance',
        description: 'Toggle workbench color theme between Developer Dark and Clean Light.',
        icon: isDark ? Sun : Moon,
        run: () => setTheme(isDark ? 'light' : 'dark'),
      },
      {
        id: 'action-open-settings',
        name: 'Open Application Settings',
        categoryName: 'Action • Preferences',
        description: 'Configure theme, playback speed, motion intensity, editor font size, and execution mode.',
        icon: Settings,
        run: () => onOpenSettings?.(),
      },
      ...studioCommands.map((cmd) => ({
        ...cmd,
        categoryName: cmd.categoryName || 'Developer Studio',
        icon: cmd.icon || Terminal,
      })),
    ],
    [isDark, setTheme, onOpenSettings, studioCommands]
  );

  const defaultItems = useMemo(() => {
    if (!isOpen) return [];
    const recents = getRecentWorkspaces()
      .slice(0, 4)
      .map((r) => ({
        id: `recent-${r.path}`,
        name: r.title,
        path: r.path,
        categoryName: `Recent • ${r.category}`,
        description: 'Resume recently visited workspace',
        icon: History,
      }));
    const quickNav = [
      {
        id: 'quick-library',
        name: 'Browse All 184 Algorithms',
        path: '/library',
        categoryName: 'Navigation',
        description: 'Search and filter across all 10 curriculum hubs.',
        icon: Compass,
      },
      {
        id: 'quick-labs',
        name: 'Comparison Laboratories (All 9)',
        path: '/labs',
        categoryName: 'Navigation',
        description: 'Side-by-side execution and telemetry comparison.',
        icon: Layers,
      },
    ];
    return [...recents, ...quickNav, ...commandActions];
  }, [isOpen, commandActions]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return defaultItems;
    const registryMatches = searchFn ? searchFn(q) : [];
    const actionMatches = commandActions.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.categoryName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    );
    return [...registryMatches, ...actionMatches].slice(0, 40);
  }, [query, defaultItems, commandActions, searchFn]);

  const handleSelect = useCallback(
    (item) => {
      if (typeof item.run === 'function') {
        onClose();
        item.run();
        return;
      }
      navigate(item.path);
      onClose();
    },
    [navigate, onClose]
  );

  // Immediate focus on open and trigger focus restoration on close
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement;
      wasOpenRef.current = true;
      setQuery('');
      setSelectedIndex(0);
      inputRef.current?.focus();
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && typeof prev.focus === 'function' && prev.isConnected) {
        prev.focus();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Global keyboard listeners for Esc, Up, Down, Enter
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, handleSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command & Search Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-black/70 backdrop-blur-sm algolens-overlay-in"
    >
      <div
        role="presentation"
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl bg-[#161B22]/95 dark:bg-[#161B22]/95 light:bg-white/95 backdrop-blur-md border border-[#30363D] dark:border-[#30363D] light:border-slate-300 rounded-xl shadow-2xl overflow-hidden z-10 algolens-panel-in">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-[#30363D] dark:border-[#30363D] light:border-slate-200">
          <Search className="w-5 h-5 text-cyan-400 light:text-cyan-700 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 184 algorithms, aliases (KMP, DSU), labs, or actions..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm text-[#E6EDF3] dark:text-[#E6EDF3] light:text-slate-900 placeholder-[#8B949E] light:placeholder-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="p-1 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900 mr-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1C2128] dark:bg-[#1C2128] light:bg-slate-100 text-[#8B949E] light:text-slate-600 border border-[#30363D] light:border-slate-300">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2" role="listbox" aria-label="Search results">
          {query.trim() === '' && (
            <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
              Quick Jump &amp; Actions
            </div>
          )}

          {results.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8B949E] light:text-slate-600 space-y-1">
              <div className="font-medium text-[#E6EDF3] light:text-slate-900">
                No matching topics, algorithms, or actions for &quot;{query}&quot;
              </div>
              <div>Try searching &quot;Quick Sort&quot;, &quot;KMP&quot;, &quot;Dijkstra&quot;, or &quot;Theme&quot;.</div>
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const Icon = item.icon || Layers;
                return (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between transition-colors border ${
                      isSelected
                        ? 'bg-cyan-500/12 border-cyan-500/35 text-[#E6EDF3] dark:text-[#E6EDF3] light:bg-cyan-50 light:border-cyan-300 light:text-slate-900'
                        : 'border-transparent text-[#8B949E] light:text-slate-600 hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`p-1.5 rounded-md shrink-0 ${
                          isSelected
                            ? 'bg-cyan-500/20 text-cyan-300 light:bg-cyan-100 light:text-cyan-700'
                            : 'bg-[#1C2128] light:bg-slate-100 text-[#8B949E] light:text-slate-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-slate-900 flex items-center gap-2 flex-wrap">
                          <span className="truncate">{item.name}</span>
                          <span className="text-[10px] font-mono text-[#8B949E] light:text-slate-500 font-normal">
                            • {item.categoryName}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8B949E] light:text-slate-600 line-clamp-1">
                          {item.description}
                        </div>
                      </div>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 ml-2 transition-transform ${
                        isSelected
                          ? 'text-cyan-400 light:text-cyan-700 translate-x-0.5'
                          : 'text-[#8B949E]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-[#30363D] dark:border-[#30363D] light:border-slate-200 bg-[#0D1117] dark:bg-[#0D1117] light:bg-slate-50 flex items-center justify-between text-[11px] text-[#8B949E] light:text-slate-600">
          <span className="flex items-center space-x-2">
            <span>Navigate</span>
            <kbd className="px-1 py-0.5 rounded bg-[#1C2128] light:bg-white border border-[#30363D] light:border-slate-300">↑</kbd>
            <kbd className="px-1 py-0.5 rounded bg-[#1C2128] light:bg-white border border-[#30363D] light:border-slate-300">↓</kbd>
            <span>Select</span>
            <kbd className="px-1 py-0.5 rounded bg-[#1C2128] light:bg-white border border-[#30363D] light:border-slate-300">↵</kbd>
          </span>
          <span className="font-mono tabular-nums">{results.length} item(s)</span>
        </div>
      </div>
    </div>
  );
}
