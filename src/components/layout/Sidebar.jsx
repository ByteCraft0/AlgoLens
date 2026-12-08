import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Map,
  Info,
  CheckCircle2,
  BarChart2,
} from 'lucide-react';
import { CATEGORIES } from '../../algorithms/registry.js';

export function Sidebar({ isOpen, onClose }) {
  // State to track collapsed categories (all open by default)
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (groupId) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const getLinkClass = ({ isActive }) => {
    const base =
      'flex items-center justify-between px-3 py-1.5 rounded-md text-xs font-medium transition-colors my-0.5';
    if (isActive) {
      return `${base} bg-indigo-500/15 text-indigo-400 font-semibold border border-indigo-500/30`;
    }
    return `${base} text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5]`;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          role="presentation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-14 left-0 z-40 h-[calc(100vh-3.5rem)] w-64 border-r border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] flex flex-col transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {/* Workspace Category */}
          <div>
            <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76]">
              Workspace
            </div>
            <div className="space-y-0.5">
              <NavLink to="/" end className={getLinkClass} onClick={onClose}>
                <span className="flex items-center space-x-2">
                  <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                  <span>Overview</span>
                </span>
              </NavLink>
              <NavLink to="/roadmap" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center space-x-2">
                  <Map className="w-4 h-4 text-cyan-400" />
                  <span>Learning Roadmap</span>
                </span>
              </NavLink>
              <NavLink to="/workspace/sorting/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Sorting Explorer</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    25
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/sorting/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Sorting Compare</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/searching/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Searching Explorer</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    20
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/searching/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Searching Compare</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/two-pointers/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Two-Pointer Explorer</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    14
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/two-pointers/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Two-Pointer Lab</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/sliding-window/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Sliding Window Explorer</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    15
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/sliding-window/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Sliding Window Lab</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/data-structures/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Data Structures</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    25
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/data-structures/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>DS Compare</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/trees/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Trees &amp; Hashing</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    25
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/trees/laboratory" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Trees &amp; Hash Lab</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/graphs/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Graphs</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    20
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/graphs/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Graph Lab</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/advanced/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Advanced</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    25
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/advanced/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>Advanced Lab</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/strings/explorer" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>String Explorer</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    15
                  </span>
                </span>
              </NavLink>
              <NavLink to="/workspace/strings/compare" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center justify-between w-full">
                  <span>String Lab</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    Lab
                  </span>
                </span>
              </NavLink>
            </div>
          </div>

          {/* Dynamic Curriculum Categories */}
          {CATEGORIES.map((cat) => {
            const isCollapsed = !!collapsedGroups[cat.id];
            return (
              <div key={cat.id} className="border-t border-[#30363D]/40 pt-3">
                <button
                  type="button"
                  onClick={() => toggleGroup(cat.id)}
                  className="w-full flex items-center justify-between px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] transition-colors"
                >
                  <span>{cat.name}</span>
                  {isCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {!isCollapsed && (
                  <div className="space-y-0.5 mt-0.5">
                    {cat.items.map((item) => {
                      const isDemo = item.id === 'arrays';
                      const isAvailable = item.status === 'available' || (item.availableAlgorithms && item.availableAlgorithms.length > 0);
                      return (
                        <NavLink
                          key={item.id}
                          to={item.path}
                          className={getLinkClass}
                          onClick={onClose}
                        >
                          <span className="truncate">{item.name}</span>
                          {isDemo ? (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                              Demo
                            </span>
                          ) : isAvailable ? (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              Available
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#E1E4E8] text-[#8B949E] border border-[#30363D]">
                              Planned
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Resources Category */}
          <div className="border-t border-[#30363D]/40 pt-3">
            <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76]">
              Resources
            </div>
            <div className="space-y-0.5">
              <NavLink to="/complexity" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center space-x-2">
                  <BarChart2 className="w-4 h-4 text-amber-400" />
                  <span>Complexity Reference</span>
                </span>
              </NavLink>
              <NavLink to="/progress" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Learning Progress</span>
                </span>
              </NavLink>
              <NavLink to="/about" className={getLinkClass} onClick={onClose}>
                <span className="flex items-center space-x-2">
                  <Info className="w-4 h-4 text-indigo-400" />
                  <span>About AlgoLens</span>
                </span>
              </NavLink>
            </div>
          </div>
        </div>

        {/* Footer info in sidebar */}
        <div className="p-3 border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-[11px] text-[#8B949E] flex items-center justify-between">
          <span>Phase 02.4 v1.4.0</span>
          <span className="inline-flex items-center text-emerald-400 font-mono text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
            Engine Ready
          </span>
        </div>
      </aside>
    </>
  );
}
