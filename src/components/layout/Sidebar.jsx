import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Library,
  CheckCircle2,
  BookOpen,
  Wrench,
  GitCompare,
  Bookmark,
  Settings,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Target,
  Flag,
  Activity,
  Code2,
  BarChart3,
} from 'lucide-react';
import { getSidebarCollapsed, saveSidebarCollapsed } from '../../services/storageService.js';
import { useOptionalAuth } from '../../hooks/useAuth.js';
import { UserAvatar } from '../profile/UserAvatar.jsx';
import { maskEmail } from '../../auth/authValidation.js';

/**
 * Fixed application sidebar (#0D1117) anchored alongside the independently scrollable main region.
 * Organized into LEARN, PRACTICE, PERSONAL, and a pinned bottom Account section.
 */
export function Sidebar({ isOpen, onClose, forceCollapsed = false, zenMode = false }) {
  const [collapsed, setCollapsed] = useState(getSidebarCollapsed);
  const effectiveCollapsed = forceCollapsed || collapsed;
  const closeRef = useRef(null);
  const navigate = useNavigate();
  const { user, displayName, avatarUrl, signOut } = useOptionalAuth();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  };

  const handleLogout = async () => {
    onClose?.();
    await signOut({ scope: 'local' });
    navigate('/login', { replace: true });
  };

  const getLinkClass = ({ isActive }) => {
    const base = `flex items-center ${
      effectiveCollapsed ? 'md:justify-center md:px-2' : 'justify-between px-3'
    } gap-2.5 h-9 rounded-lg text-xs font-medium transition-colors`;

    if (isActive) {
      return `${base} bg-[#212830] text-cyan-300 border border-[#3D444D] font-semibold light:bg-cyan-50 light:text-cyan-800 light:border-cyan-200`;
    }
    return `${base} text-[#8B949E] light:text-slate-600 border border-transparent hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100`;
  };

  const sections = [
    {
      heading: 'LEARN',
      items: [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, iconColor: 'text-cyan-400 light:text-cyan-700' },
        { label: 'Explore Algorithms', to: '/algorithms', icon: Library, iconColor: 'text-sky-400 light:text-sky-700' },
        { label: 'My Learning', to: '/learning', icon: CheckCircle2, iconColor: 'text-emerald-400 light:text-emerald-700' },
        { label: 'Learning Resources', to: '/resources', icon: BookOpen, iconColor: 'text-teal-400 light:text-teal-700' },
      ],
    },
    {
      heading: 'PRACTICE',
      items: [
        { label: 'Practice Arena', to: '/practice', icon: Target, iconColor: 'text-emerald-400 light:text-emerald-700' },
        { label: 'Laboratories', to: '/labs', icon: Wrench, iconColor: 'text-amber-400 light:text-amber-700' },
        { label: 'Comparison Arena', to: '/compare', icon: GitCompare, iconColor: 'text-sky-400 light:text-sky-700' },
        { label: 'Race Arena', to: '/race', icon: Flag, iconColor: 'text-cyan-400 light:text-cyan-700' },
        { label: 'Stress Testing', to: '/stress-test', icon: Activity, iconColor: 'text-amber-400 light:text-amber-700' },
        { label: 'Code Studio', to: '/code-studio', icon: Code2, iconColor: 'text-sky-400 light:text-sky-700' },
      ],
    },
    {
      heading: 'PERSONAL',
      items: [
        { label: 'Saved Algorithms', to: '/saved', icon: Bookmark, iconColor: 'text-amber-400 light:text-amber-700' },
        { label: 'Coding Analytics', to: '/analytics', icon: BarChart3, iconColor: 'text-cyan-400 light:text-cyan-700' },
        { label: 'Settings', to: '/settings', icon: Settings, iconColor: 'text-slate-400 light:text-slate-600' },
        { label: 'Help & About', to: '/help', icon: HelpCircle, iconColor: 'text-slate-400 light:text-slate-600' },
      ],
    },
  ];

  const accountSubtitle = user?.email ? maskEmail(user.email) : 'Authenticated learner';

  if (zenMode) {
    return null;
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          role="presentation"
          onClick={onClose}
          className="fixed inset-x-0 top-14 bottom-0 z-30 bg-black/60 backdrop-blur-xs md:hidden algolens-overlay-in"
        />
      )}

      {/* Fixed Sidebar Container */}
      <aside
        ref={closeRef}
        aria-label="Primary Navigation"
        data-collapsed={effectiveCollapsed ? 'true' : 'false'}
        className={`fixed md:static top-14 bottom-0 left-0 z-40 md:h-full ${
          effectiveCollapsed ? 'w-60 md:w-14' : 'w-60'
        } border-r border-[#30363D] dark:border-[#30363D] light:border-slate-200 bg-[#0D1117] dark:bg-[#0D1117] light:bg-white flex flex-col shrink-0 transition-[width,transform] duration-200 ease-[var(--ease-instrument)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 pointer-events-none md:pointer-events-auto'
        }`}
      >
        {/* Dedicated Top Sidebar Header with Collapse/Expand Toggle */}
        <div
          className={`shrink-0 h-10 px-2.5 border-b border-[#30363D]/70 light:border-slate-200 flex items-center ${
            effectiveCollapsed ? 'md:justify-center' : 'justify-between'
          }`}
        >
          {!effectiveCollapsed && (
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#8B949E] light:text-slate-500">
              Navigation
            </span>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={effectiveCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:inline-flex items-center justify-center p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#212830] light:hover:bg-slate-100 transition-colors shrink-0 algolens-press"
          >
            {effectiveCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Scrollable Nav Groups (scrolls only when viewport height is tight) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2 py-3 space-y-4">
          {sections.map((section) => (
            <div key={section.heading} className="space-y-1">
              {!effectiveCollapsed ? (
                <div className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#8B949E] light:text-slate-500">
                  {section.heading}
                </div>
              ) : (
                <div className="hidden md:block border-t border-[#30363D]/60 light:border-slate-200 mx-2 mb-1.5" />
              )}

              <nav className="space-y-0.5" aria-label={section.heading}>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={getLinkClass}
                      onClick={onClose}
                      title={effectiveCollapsed ? item.label : undefined}
                      aria-label={item.label}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                        <span className={`${effectiveCollapsed ? 'md:hidden' : ''} truncate`}>
                          {item.label}
                        </span>
                      </span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Anchored Bottom Account Section (dedicated profile row + separate sign-out row) */}
        <div
          data-testid="sidebar-account-footer"
          className="shrink-0 p-2 border-t border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-white space-y-1.5"
        >
          <Link
            to="/profile"
            onClick={onClose}
            title="Open Profile"
            aria-label="Open Profile"
            className={`w-full flex items-center ${
              effectiveCollapsed ? 'md:justify-center md:px-1' : 'gap-2.5 px-1.5'
            } py-1 rounded-lg hover:bg-[#212830] light:hover:bg-slate-100 transition-colors min-w-0`}
          >
            <UserAvatar displayName={displayName} avatarUrl={avatarUrl} seed={user?.id} size="sm" />
            <div className={`${effectiveCollapsed ? 'md:hidden' : ''} min-w-0 flex-1`}>
              <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                {displayName || 'Learner'}
              </div>
              <div className="text-[10px] font-mono text-[#8B949E] light:text-slate-600 truncate">
                {accountSubtitle}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={effectiveCollapsed ? 'Sign out' : undefined}
            aria-label="Sign out"
            className={`w-full flex items-center ${
              effectiveCollapsed ? 'md:justify-center md:px-2' : 'gap-2.5 px-2'
            } py-1.5 rounded-lg text-xs font-medium text-[#8B949E] light:text-slate-600 hover:text-rose-300 light:hover:text-rose-700 hover:bg-rose-500/10 transition-colors`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className={`${effectiveCollapsed ? 'md:hidden' : ''} truncate`}>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
