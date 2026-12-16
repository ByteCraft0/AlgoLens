import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Settings, Github, ChevronRight } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { AnimatedIcon, AnimatedLogo } from '../ui/MotionPrimitives.jsx';
import { AccountMenu } from '../auth/AccountMenu.jsx';
import { NavigationProgress } from '../loading/ContextualLoaders.jsx';
import { ConnectivityStatusBar } from '../offline/ConnectivityStatusBar.jsx';

const ROUTE_LABELS = {
  dashboard: 'Dashboard',
  algorithms: 'Explore Algorithms',
  learning: 'My Learning',
  resources: 'Learning Resources',
  compare: 'Comparison Arena',
  help: 'Help & About',
  library: 'Explore Algorithms',
  labs: 'Laboratories',
  roadmap: 'DSA Learning Roadmap',
  progress: 'My Learning',
  saved: 'Saved Algorithms',
  profile: 'Profile',
  account: 'Account',
  settings: 'Settings',
  security: 'Security & Sessions',
  login: 'Sign In',
  signup: 'Create Account',
  verify: 'Verify Contact',
  'forgot-password': 'Forgot Password',
  'reset-password': 'Reset Password',
  privacy: 'Privacy & Support',
  terms: 'Terms of Use',
  support: 'Support & Privacy',
  complexity: 'Complexity Reference',
  about: 'About',
  patterns: 'Problem-Solving Patterns',
  languages: 'Multi-Language Reference',
  'data-structures-guide': 'Data Structure Reference',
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
  arrays: 'Array Engine Demo',
  explorer: 'Explorer',
  laboratory: 'Laboratory',
  recursion: 'Recursion',
  backtracking: 'Backtracking',
  greedy: 'Greedy',
  dp: 'Dynamic Programming',
};

function formatSegment(seg) {
  if (ROUTE_LABELS[seg]) return ROUTE_LABELS[seg];
  return seg
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function shouldAnimateBrandOnce() {
  try {
    if (typeof sessionStorage === 'undefined') return false;
    if (sessionStorage.getItem('algolens_brand_intro') === '1') return false;
    sessionStorage.setItem('algolens_brand_intro', '1');
    return true;
  } catch {
    return false;
  }
}

/**
 * Persistent top navigation header (#010409) with breadcrumbs, search, theme, settings,
 * account menu, and non-blocking NavigationProgress bar.
 */
export function Header({
  onOpenSearch,
  onOpenSettings,
  sidebarOpen,
  onToggleSidebar,
  repoUrl = 'https://github.com/ByteCraft0/AlgoLens',
}) {
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const [animateBrand] = useState(shouldAnimateBrandOnce);

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length === 0 || (parts.length === 1 && parts[0] === 'dashboard')) {
      return [{ label: 'Dashboard', to: '/dashboard' }];
    }
    if ((parts[0] === 'workspace' || parts[0] === 'algorithms') && parts.length > 1) {
      const crumbs = [{ label: 'Explore Algorithms', to: '/algorithms' }];
      const category = parts[1];
      crumbs.push({
        label: formatSegment(category),
        to: parts[2] ? `/algorithms/${category}` : null,
      });
      if (parts[2]) {
        crumbs.push({ label: formatSegment(parts[2]), to: null });
      }
      return crumbs;
    }
    if (parts[0] === 'resources' && parts.length > 1) {
      return [
        { label: 'Learning Resources', to: '/resources' },
        { label: formatSegment(parts[1]), to: null },
      ];
    }
    if (parts[0] === 'labs' && parts.length > 1) {
      return [
        { label: 'Laboratories', to: '/labs' },
        { label: formatSegment(parts[1]), to: null },
      ];
    }
    if (parts[0] === 'strings') {
      const crumbs = [
        { label: 'Explore Algorithms', to: '/algorithms' },
        { label: 'Strings', to: '/algorithms/strings' },
      ];
      if (parts[1]) crumbs.push({ label: formatSegment(parts[1]), to: null });
      return crumbs;
    }
    return [{ label: formatSegment(parts[0]), to: null }];
  }, [location.pathname]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      const leaf = breadcrumbs[breadcrumbs.length - 1]?.label || 'Dashboard';
      document.title = `${leaf} — AlgoLens`;
    }
  }, [breadcrumbs]);

  return (
    <header className="relative shrink-0 z-30 h-14 border-b border-[#30363D] dark:border-[#30363D] light:border-slate-200 bg-[#010409] dark:bg-[#010409] light:bg-white/95 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-3 transition-colors">
      {/* Left: Mobile Toggle, Brand & Contextual Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          aria-expanded={sidebarOpen}
          className="p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100 md:hidden algolens-press"
        >
          <AnimatedIcon variant="menu" active={sidebarOpen} className="w-5 h-5" />
        </button>

        <Link to="/dashboard" className="flex items-center gap-2.5 group shrink-0">
          <AnimatedLogo size="sm" animate={animateBrand} />
          <span className="font-bold text-base sm:text-lg tracking-tight text-[#E6EDF3] light:text-slate-900">
            Algo<span className="text-cyan-400 light:text-cyan-700">Lens</span>
          </span>
        </Link>

        {/* Contextual Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="hidden lg:flex items-center gap-1.5 pl-3 ml-1 border-l border-[#30363D] light:border-slate-200 text-xs min-w-0"
        >
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <span key={`${crumb.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-400 shrink-0" />}
                {crumb.to && !isLast ? (
                  <Link
                    to={crumb.to}
                    className="text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 truncate transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-medium text-[#E6EDF3] light:text-slate-900 truncate">
                    {crumb.label}
                  </span>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      {/* Middle: Global Search Trigger */}
      <div className="flex-1 max-w-md mx-2 hidden sm:block">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-[#8B949E] light:text-slate-600 bg-[#161B22] light:bg-slate-100 border border-[#30363D] light:border-slate-200 rounded-lg hover:border-[#3D444D] hover:bg-[#212830] light:hover:border-cyan-500 algolens-press"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-500 shrink-0" />
            <span className="truncate">Search 184 algorithms, labs, or actions...</span>
          </span>
          <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[#212830] light:bg-white text-[#8B949E] light:text-slate-600 rounded border border-[#30363D] light:border-slate-300 shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <ConnectivityStatusBar />
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search"
          className="p-2 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100 sm:hidden algolens-press"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-md text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100 algolens-press"
        >
          <AnimatedIcon variant="theme" active={isDark} className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Application Settings"
          title="Settings"
          className="p-2 rounded-md text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100 algolens-press"
        >
          <Settings className="w-4 h-4" />
        </button>

        {repoUrl && (
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Repository"
            title="GitHub Repository"
            className="hidden sm:inline-flex p-2 rounded-md text-[#8B949E] light:text-slate-700 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100 algolens-press"
          >
            <Github className="w-4 h-4" />
          </a>
        )}

        <AccountMenu />
      </div>

      <NavigationProgress />
    </header>
  );
}
