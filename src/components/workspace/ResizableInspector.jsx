import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { getInspectorPrefs, saveInspectorPrefs } from '../../services/storageService.js';

/**
 * Resizable & collapsible contextual inspector panel for the Universal Workspace.
 * Supports pointer dragging, keyboard arrow resizing, and persisted layout preferences.
 */
export function ResizableInspector({
  panels = [],
  activePanelId,
  onSelectPanel,
  title = 'Inspector',
  collapsed: controlledCollapsed,
  onToggleCollapse,
}) {
  const initialPrefs = getInspectorPrefs();
  const [width, setWidth] = useState(initialPrefs.width);
  const [internalCollapsed, setInternalCollapsed] = useState(initialPrefs.collapsed);
  const isControlled = controlledCollapsed !== undefined;
  const collapsed = isControlled ? controlledCollapsed : internalCollapsed;
  const [dragging, setDragging] = useState(false);
  const startRef = useRef({ x: 0, width: initialPrefs.width });
  const tabListRef = useRef(null);
  const tabBtnRefs = useRef(new Map());
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const commitPrefs = useCallback((nextWidth, nextCollapsed) => {
    saveInspectorPrefs({ width: nextWidth, collapsed: nextCollapsed });
  }, []);

  const handleToggleCollapse = () => {
    if (isControlled) {
      onToggleCollapse?.();
      return;
    }
    setInternalCollapsed((prev) => {
      const next = !prev;
      commitPrefs(width, next);
      return next;
    });
  };

  useEffect(() => {
    if (!dragging) return undefined;

    const handleMove = (e) => {
      const delta = startRef.current.x - e.clientX;
      const next = Math.max(280, Math.min(560, startRef.current.width + delta));
      setWidth(next);
    };

    const handleUp = () => {
      setDragging(false);
      commitPrefs(width, collapsed);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragging, width, collapsed, commitPrefs]);

  const handleKeyResize = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = Math.min(560, width + 24);
      setWidth(next);
      commitPrefs(next, collapsed);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = Math.max(280, width - 24);
      setWidth(next);
      commitPrefs(next, collapsed);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setWidth(280);
      commitPrefs(280, collapsed);
    } else if (e.key === 'End') {
      e.preventDefault();
      setWidth(560);
      commitPrefs(560, collapsed);
    }
  };

  const validPanels = panels.filter((p) => p && p.content);
  const activePanel =
    validPanels.find((p) => p.id === activePanelId) || validPanels[0] || null;

  useLayoutEffect(() => {
    if (collapsed || !activePanel) return;
    const btn = tabBtnRefs.current.get(activePanel.id);
    if (!btn || !btn.offsetWidth) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setIndicator({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true });
  }, [activePanel, collapsed, width]);

  if (validPanels.length === 0) return null;

  if (isControlled && collapsed) return null;

  if (collapsed) {
    return (
      <div className="hidden lg:flex flex-col items-center py-2 px-1.5 rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white shrink-0">
        <button
          type="button"
          onClick={handleToggleCollapse}
          aria-label="Expand inspector panel"
          title="Expand inspector"
          className="p-2 rounded-lg text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 algolens-press"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
        <div className="mt-4 flex flex-col gap-2">
          {validPanels.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelectPanel?.(p.id);
                setInternalCollapsed(false);
                commitPrefs(width, false);
              }}
              title={p.label}
              aria-label={`Open ${p.label} panel`}
              className={`px-1.5 py-2 rounded-md text-[10px] font-mono writing-mode-vertical transition-colors ${
                activePanel?.id === p.id
                  ? 'bg-cyan-500/15 text-cyan-300 light:text-cyan-700 border border-cyan-500/30'
                  : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900'
              }`}
              style={{ writingMode: 'vertical-rl' }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="hidden lg:flex shrink-0 items-stretch"
      style={{
        width: `${width}px`,
        transition: dragging ? 'none' : 'width var(--duration-inspector) var(--ease-instrument)',
      }}
    >
      {/* Drag Resize Handle */}
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize inspector panel"
        aria-valuenow={width}
        aria-valuemin={280}
        aria-valuemax={560}
        onKeyDown={handleKeyResize}
        onPointerDown={(e) => {
          startRef.current = { x: e.clientX, width };
          setDragging(true);
        }}
        title="Drag or use Left/Right arrows to resize inspector"
        className="w-2 -ml-1 mr-1 cursor-col-resize flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0D1117] rounded-sm"
      >
        <span
          className={`w-0.5 h-12 rounded-full transition-colors ${
            dragging
              ? 'bg-cyan-400'
              : 'bg-[#2B313A] light:bg-slate-300 group-hover:bg-cyan-400/70'
          }`}
        />
      </div>

      {/* Inspector Surface */}
      <aside
        aria-label={title}
        className="flex-1 min-w-0 rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white shadow-sm flex flex-col overflow-hidden"
      >
        {/* Inspector Header Tabs */}
        <div className="flex items-center justify-between gap-1 px-2.5 py-2 border-b border-[#2B313A] light:border-slate-200 bg-[#10151B] light:bg-slate-50">
          <div
            ref={tabListRef}
            className="relative flex items-center gap-1 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Inspector sections"
          >
            {validPanels.map((panel) => {
              const isSelected = activePanel?.id === panel.id;
              return (
                <button
                  key={panel.id}
                  ref={(el) => {
                    if (el) tabBtnRefs.current.set(panel.id, el);
                    else tabBtnRefs.current.delete(panel.id);
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectPanel?.(panel.id)}
                  className={`relative px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 border border-[#30363D] light:border-slate-200 shadow-xs'
                      : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {panel.label}
                </button>
              );
            })}
            {indicator.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-cyan-400 light:bg-cyan-600 algolens-tab-indicator"
                style={{
                  width: `${indicator.width}px`,
                  transform: `translateX(${indicator.left}px)`,
                }}
              />
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleCollapse}
            aria-label="Collapse inspector panel"
            title="Collapse inspector"
            className="p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-200 shrink-0 algolens-press"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>

        {/* Active Panel Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {activePanel?.content}
        </div>
      </aside>
    </div>
  );
}
