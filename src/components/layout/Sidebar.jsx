import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Library,
  Map,
  CheckCircle2,
  Bookmark,
  GitCompare,
  BarChart2,
  Info,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { getSidebarCollapsed, saveSidebarCollapsed } from '../../services/storageService.js';

export function Sidebar({ isOpen, onClose, onOpenSettings }) {
  const [collapsed, setCollapsed] = useState(getSidebarCollapsed);
  const closeRef = useRef(null);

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

  const getLinkClass = ({ isActive }) => {
    const base = `flex items-center ${
      collapsed ? 'md:justify-center md:px-2' : 'justify-between px-3'
    } gap-2.5 py-2 rounded-lg text-xs font-medium transition-colors my-0.5`;

    if (isActive) {
      return `${base} bg-cyan-500/12 text-cyan-300 border border-cyan-500/30 font-semibold light:bg-cyan-50 light:text-cyan-800 light:border-cyan-200`;
    }
    return `${base} text-[#8B949E] light:text-slate-600 border border-transparent hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1B222C] light:hover:bg-slate-100`;
  };

  const sections = [
    {
      heading: 'LEARN',
      items: [
        { label: 'Overview', to: '/', end: true, icon: LayoutDashboard, iconColor: 'text-cyan-400 light:text-cyan-700' },
        { label: 'Algorithm Library', to: '/library', icon: Library, iconColor: 'text-sky-400 light:text-sky-700' },
        { label: 'Learning Roadmap', to: '/roadmap', icon: Map, iconColor: 'text-teal-400 light:text-teal-700' },
        { label: 'My Progress', to: '/progress', icon: CheckCircle2, iconColor: 'text-emerald-400 light:text-emerald-700' },
        { label: 'Saved Algorithms', to: '/saved', icon: Bookmark, iconColor: 'text-amber-400 light:text-amber-700' },
      ],
    },
    {
      heading: 'LABORATORIES',
      items: [
        { label: 'Comparison Laboratory', to: '/labs', icon: GitCompare, iconColor: 'text-amber-400 light:text-amber-700' },
      ],
    },
    {
      heading: 'RESOURCES',
      items: [
        { label: 'Complexity Reference', to: '/complexity', icon: BarChart2, iconColor: 'text-orange-400 light:text-orange-700' },
        { label: 'About', to: '/about', icon: Info, iconColor: 'text-slate-400 light:text-slate-600' },
      ],
    },
  ];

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

      {/* Sidebar Container */}
      <aside
        ref={closeRef}
        aria-label="Primary Navigation"
        className={`fixed md:sticky top-14 left-0 z-40 h-[calc(100vh-3.5rem)] ${
          collapsed ? 'w-60 md:w-[68px]' : 'w-60'
        } border-r border-[#2B313A] dark:border-[#2B313A] light:border-slate-200 bg-[#10151B] dark:bg-[#10151B] light:bg-white flex flex-col shrink-0 transition-[width,transform] duration-200 ease-[var(--ease-instrument)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 pointer-events-none md:pointer-events-auto'
        }`}
      >
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {sections.map((section) => (
            <div key={section.heading}>
              {!collapsed ? (
                <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#8B949E] light:text-slate-500">
                  {section.heading}
                </div>
              ) : (
                <div className="hidden md:block border-t border-[#2B313A]/60 light:border-slate-200 mx-2 mb-2" />
              )}

              <nav className="space-y-0.5" aria-label={section.heading}>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={getLinkClass}
                      onClick={onClose}
                      title={collapsed ? item.label : undefined}
                      aria-label={item.label}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                        <span className={`${collapsed ? 'md:hidden' : ''} truncate`}>
                          {item.label}
                        </span>
                      </span>
                    </NavLink>
                  );
                })}

                {/* Settings Action inside RESOURCES */}
                {section.heading === 'RESOURCES' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenSettings?.();
                    }}
                    title={collapsed ? 'Settings' : undefined}
                    aria-label="Settings"
                    className={`w-full flex items-center ${
                      collapsed ? 'md:justify-center md:px-2' : 'justify-between px-3'
                    } gap-2.5 py-2 rounded-lg text-xs font-medium text-[#8B949E] light:text-slate-600 border border-transparent hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1B222C] light:hover:bg-slate-100 transition-colors my-0.5`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Settings className="w-4 h-4 shrink-0 text-slate-400 light:text-slate-600" />
                      <span className={`${collapsed ? 'md:hidden' : ''} truncate`}>
                        Settings
                      </span>
                    </span>
                  </button>
                )}
              </nav>
            </div>
          ))}
        </div>

        {/* Pinned Footer & Desktop Collapse Toggle */}
        <div className="p-2.5 border-t border-[#2B313A] light:border-slate-200 flex items-center justify-between gap-2 bg-[#10151B] light:bg-white">
          <div className={`${collapsed ? 'md:hidden' : 'flex'} items-center gap-1.5 text-[11px] font-mono text-emerald-400 light:text-emerald-700 pl-1`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 light:bg-emerald-600" />
            <span>Engine Ready</span>
          </div>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:inline-flex items-center justify-center p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1B222C] light:hover:bg-slate-100 transition-colors ml-auto algolens-press"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>
      </aside>
    </>
  );
}
