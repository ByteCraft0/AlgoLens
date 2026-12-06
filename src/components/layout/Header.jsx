import { Search, Sun, Moon, Settings, Github, Menu, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

/**
 * Top navigation header component.
 */
export function Header({
  onOpenSearch,
  onOpenSettings,
  sidebarOpen,
  onToggleSidebar,
  repoUrl = null, // Set to valid URL when configured; disabled/hidden if null
}) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-white px-4 flex items-center justify-between transition-colors">
      {/* Left: Mobile Toggle & Brand Logo */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] md:hidden transition-colors"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <a href="#/" className="flex items-center space-x-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 group-hover:border-indigo-400 transition-colors">
            {/* AlgoLens Logo SVG glyph */}
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
              <path d="M8 11h6" />
              <path d="M11 8v6" />
            </svg>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="font-bold text-lg tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              Algo<span className="text-indigo-400">Lens</span>
            </span>
            <span className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              v1.5.0 Phase 02.5+QA
            </span>
          </div>
        </a>
        <a href="#/workspace/sliding-window/explorer" className="hidden lg:block text-sm text-indigo-400 hover:underline">Sliding Window</a>
        <a href="#/workspace/strings/explorer" className="hidden lg:block text-sm text-indigo-400 hover:underline">Strings</a>
      </div>

      {/* Middle: Global Search Trigger */}
      <div className="flex-1 max-w-md mx-4 hidden sm:block">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-[#8B949E] bg-[#161B22] dark:bg-[#161B22] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-md hover:border-indigo-500/50 transition-colors"
        >
          <span className="flex items-center space-x-2">
            <Search className="w-3.5 h-3.5 text-[#8B949E]" />
            <span>Search topics, algorithms, or concepts...</span>
          </span>
          <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#E1E4E8] rounded border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-1 sm:space-x-2">
        {/* Mobile Search Button */}
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search"
          className="p-2 rounded-md text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] sm:hidden transition-colors"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-md text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
        </button>

        {/* Settings Toggle */}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Application Settings"
          title="Settings"
          className="p-2 rounded-md text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* GitHub Repository Button */}
        {repoUrl ? (
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Repository"
            title="GitHub Repository"
            className="p-2 rounded-md text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] transition-colors"
          >
            <Github className="w-4 h-4" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            title="GitHub repository link will be activated upon publication."
            aria-label="GitHub Repository (Pending publication)"
            className="p-2 rounded-md text-[#8B949E]/40 cursor-not-allowed opacity-60"
          >
            <Github className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
