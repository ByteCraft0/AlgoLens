import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useInRouterContext, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Code2,
  Eye,
  GitCompare,
  Maximize2,
  Minimize2,
  Cpu,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { ResizableInspector } from './ResizableInspector.jsx';
import { getCategoryTheme } from '../../styles/categoryTheme.js';
import { BookmarkButton } from '../ui/BookmarkButton.jsx';
import { getCurriculumEntryByPath } from '../../services/bookmarkService.js';
import { getInspectorPrefs, saveInspectorPrefs } from '../../services/storageService.js';

const LazyWorkspacePracticeTab = lazy(() =>
  import('../learning/WorkspacePracticeTab.jsx').then((m) => ({
    default: m.WorkspacePracticeTab,
  }))
);

function useResolvedAlgorithmId(algorithmId) {
  const inRouter = useInRouterContext();
  if (algorithmId) return algorithmId;
  if (!inRouter) return null;
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const location = useLocation();
  return getCurriculumEntryByPath(location.pathname)?.id || null;
}

function RouterAwareBookmark({ algorithmId, title }) {
  const location = useLocation();
  const resolvedId = algorithmId || getCurriculumEntryByPath(location.pathname)?.id || null;
  if (!resolvedId) return null;
  return <BookmarkButton algorithmId={resolvedId} algorithmName={title} />;
}

function WorkspaceBookmarkSlot({ algorithmId, title }) {
  const inRouter = useInRouterContext();
  if (!inRouter) {
    return algorithmId ? <BookmarkButton algorithmId={algorithmId} algorithmName={title} /> : null;
  }
  return <RouterAwareBookmark algorithmId={algorithmId} title={title} />;
}

/**
 * Shared Universal Algorithm Workspace shell ("The Instrument Bench").
 * Provides unified header, mode navigation, dominant visualization canvas,
 * persistent playback bar, resizable contextual inspector, and adaptive mobile tabs.
 */
export function WorkspaceShell({
  categoryKey = 'sorting',
  categoryLabel,
  explorerPath,
  labPath,
  title,
  description,
  badges = [],
  timeComplexity,
  spaceComplexity,
  algorithmId = null,
  headerActions = null,
  switcher = null,
  notice = null,
  canvasContent,
  secondaryCanvasContent = null,
  playbackControls = null,
  narration = null,
  inspectorPanels = [],
  sourceContent = null,
  learnContent = null,
  memoryContent = null,
  compareContent = null,
  predictionContext = null,
  initialMode = 'visualize',
  initialInspectorTab = null,
}) {
  const resolvedAlgorithmId = useResolvedAlgorithmId(algorithmId);
  const theme = getCategoryTheme(categoryKey);
  const [mode, setMode] = useState(initialMode);
  const [canvasExpanded, setCanvasExpanded] = useState(false);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(
    () => getInspectorPrefs().collapsed
  );
  const [inspectorTab, setInspectorTab] = useState(
    initialInspectorTab || inspectorPanels[0]?.id || 'input'
  );
  const handleToggleInspector = () => {
    setInspectorCollapsed((prev) => {
      const next = !prev;
      saveInspectorPrefs({ collapsed: next });
      return next;
    });
  };
  const [mobileSection, setMobileSection] = useState('canvas');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const modeBtnRefs = useRef(new Map());
  const [modeIndicator, setModeIndicator] = useState({ left: 0, width: 0, ready: false });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const update = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', update);
    const mql = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1024px)') : null;
    mql?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mql?.removeEventListener?.('change', update);
    };
  }, []);

  const modes = [
    { id: 'visualize', label: 'Visualize', icon: Eye, available: true },
    { id: 'source', label: 'Source', icon: Code2, available: Boolean(sourceContent) },
    { id: 'learn', label: 'Learn', icon: BookOpen, available: Boolean(learnContent) },
    ...(memoryContent
      ? [{ id: 'memory', label: 'Memory', icon: Cpu, available: true }]
      : []),
    ...(resolvedAlgorithmId
      ? [{ id: 'practice', label: 'Practice', icon: Target, available: true }]
      : []),
    ...(labPath || compareContent
      ? [{ id: 'compare', label: 'Compare', icon: GitCompare, available: true }]
      : []),
  ].filter((m) => m.available);

  const validInspectorPanels = inspectorPanels.filter((p) => p && p.content);

  useLayoutEffect(() => {
    const activeBtn = modeBtnRefs.current.get(mode);
    if (!activeBtn || !activeBtn.offsetWidth) {
      setModeIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setModeIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [mode, modes.length, isDesktop]);

  return (
    <div className="w-full px-3 sm:px-6 py-4 sm:py-5 space-y-4">
      {/* Compact Instrument Bench Header */}
      <header className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white px-4 py-3.5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            {explorerPath && (
              <Link
                to={explorerPath}
                className="inline-flex items-center gap-1 text-[#8B949E] light:text-slate-600 hover:text-cyan-400 light:hover:text-cyan-700 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{categoryLabel} Explorer</span>
              </Link>
            )}
            <span className={`px-2 py-0.5 rounded-md border text-[11px] ${theme.badge}`}>
              {categoryLabel}
            </span>
            {badges.map((b, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-md bg-[#10151B] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-[11px] text-[#8B949E] light:text-slate-700"
              >
                {b}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(timeComplexity || spaceComplexity) && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
                {timeComplexity && (
                  <span className="px-2 py-1 rounded-md bg-[#10151B] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-emerald-400 light:text-emerald-700">
                    Time: {timeComplexity}
                  </span>
                )}
                {spaceComplexity && (
                  <span className="px-2 py-1 rounded-md bg-[#10151B] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 text-cyan-400 light:text-cyan-700">
                    Space: {spaceComplexity}
                  </span>
                )}
              </div>
            )}
            {headerActions}
            <WorkspaceBookmarkSlot algorithmId={algorithmId} title={title} />
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-[240px] flex-1">
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
              {title}
            </h1>
            {description && (
              <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 mt-0.5 max-w-3xl">
                {description}
              </p>
            )}
          </div>

          {switcher && <div className="min-w-0 max-w-full">{switcher}</div>}
        </div>

        {/* Workspace Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2B313A]/70 light:border-slate-200">
          <nav
            aria-label="Workspace modes"
            className="relative flex flex-wrap items-center gap-1 max-w-full bg-[#0D1117] light:bg-slate-100 p-1 rounded-lg border border-[#2B313A] light:border-slate-200"
          >
            {modes.map((m) => {
              const Icon = m.icon;
              const isActive = mode === m.id;
              return (
                <button
                  key={m.id}
                  ref={(el) => {
                    if (el) modeBtnRefs.current.set(m.id, el);
                    else modeBtnRefs.current.delete(m.id);
                  }}
                  type="button"
                  onClick={() => setMode(m.id)}
                  aria-pressed={isActive}
                  className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors algolens-press ${
                    isActive
                      ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 border border-[#30363D] light:border-slate-300 shadow-xs font-semibold'
                      : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
            {modeIndicator.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 left-0 h-0.5 rounded-full bg-cyan-400 light:bg-cyan-600 algolens-tab-indicator z-20"
                style={{
                  width: `${modeIndicator.width}px`,
                  transform: `translateX(${modeIndicator.left}px)`,
                }}
              />
            )}
          </nav>

          {/* Desktop Inspector Toggle + Mobile Section Tabs inside Visualize mode */}
          {mode === 'visualize' && (
            <div className="flex items-center gap-2">
              {validInspectorPanels.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleInspector}
                  aria-expanded={!inspectorCollapsed}
                  aria-label={inspectorCollapsed ? 'Expand inspector panel' : 'Hide inspector panel'}
                  title={inspectorCollapsed ? 'Show inspector' : 'Hide inspector'}
                  className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-100 text-xs font-medium text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:border-[#3D444D] light:hover:border-slate-300 transition-colors algolens-press"
                >
                  {inspectorCollapsed ? (
                    <PanelRightOpen className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
                  ) : (
                    <PanelRightClose className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
                  )}
                  <span>{inspectorCollapsed ? 'Show Inspector' : 'Hide Inspector'}</span>
                </button>
              )}

              <div className="flex lg:hidden items-center gap-1 bg-[#0D1117] light:bg-slate-100 p-1 rounded-lg border border-[#2B313A] light:border-slate-200">
                <button
                  type="button"
                  onClick={() => setMobileSection('canvas')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                    mobileSection === 'canvas'
                      ? 'bg-cyan-500/15 text-cyan-300 light:text-cyan-700'
                      : 'text-[#8B949E] light:text-slate-600'
                  }`}
                >
                  Canvas
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSection('inspector')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium ${
                    mobileSection === 'inspector'
                      ? 'bg-cyan-500/15 text-cyan-300 light:text-cyan-700'
                      : 'text-[#8B949E] light:text-slate-600'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Controls</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {notice}

      {/* Mode Body */}
      {mode === 'visualize' && (
        <div className="flex flex-col lg:flex-row gap-4 items-stretch">
          {/* Dominant Canvas + Playback Column */}
          <div
            className={`flex-1 min-w-0 w-full space-y-3 ${
              mobileSection === 'inspector' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Visualization Canvas Frame */}
            <div
              className={`rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 overflow-hidden shadow-sm ${
                canvasExpanded ? 'fixed inset-3 z-50 flex flex-col bg-[#0D1117] light:bg-white shadow-2xl' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white">
                <div className="min-w-0 flex-1 text-xs font-mono text-[#E6EDF3] light:text-slate-800 truncate">
                  {narration || 'Ready'}
                </div>
                <button
                  type="button"
                  onClick={() => setCanvasExpanded((prev) => !prev)}
                  aria-label={canvasExpanded ? 'Restore canvas size' : 'Expand canvas'}
                  title={canvasExpanded ? 'Restore canvas' : 'Expand canvas'}
                  className="p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 shrink-0 algolens-press"
                >
                  {canvasExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>

              <div className={`p-3 sm:p-4 algolens-dot-grid ${canvasExpanded ? 'flex-1 overflow-auto' : ''}`}>
                {canvasContent}
              </div>

              {canvasExpanded && playbackControls && (
                <div className="p-3 border-t border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white">
                  {playbackControls}
                </div>
              )}
            </div>

            {/* Persistent Playback Bar */}
            {!canvasExpanded && playbackControls}

            {/* Secondary Auxiliary Visualizers */}
            {secondaryCanvasContent}
          </div>

          {/* Desktop Resizable Inspector */}
          {isDesktop && (
            <ResizableInspector
              panels={validInspectorPanels}
              activePanelId={inspectorTab}
              onSelectPanel={setInspectorTab}
              collapsed={inspectorCollapsed}
              onToggleCollapse={handleToggleInspector}
            />
          )}

          {/* Mobile Inspector Drawer/Tabs */}
          {!isDesktop && validInspectorPanels.length > 0 && (
            <div
              className={`lg:hidden rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white overflow-hidden ${
                mobileSection === 'inspector' ? 'block' : 'hidden'
              }`}
            >
              <div className="flex items-center gap-1 p-2 border-b border-[#2B313A] light:border-slate-200 bg-[#10151B] light:bg-slate-50 overflow-x-auto">
                {validInspectorPanels.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setInspectorTab(p.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
                      inspectorTab === p.id
                        ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 border border-[#30363D] light:border-slate-200'
                        : 'text-[#8B949E] light:text-slate-600'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="p-3.5 space-y-4">
                {(validInspectorPanels.find((p) => p.id === inspectorTab) || validInspectorPanels[0])?.content}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'source' && sourceContent && (
        <div className="rounded-xl overflow-hidden">{sourceContent}</div>
      )}

      {mode === 'learn' && learnContent && (
        <div className="w-full space-y-4">{learnContent}</div>
      )}

      {mode === 'memory' && memoryContent && (
        <div className="space-y-4">
          {playbackControls && (
            <div className="space-y-2">
              {narration && (
                <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white px-3.5 py-2 text-xs font-mono text-[#E6EDF3] light:text-slate-800 truncate">
                  {narration}
                </div>
              )}
              {playbackControls}
            </div>
          )}
          {memoryContent}
        </div>
      )}

      {mode === 'practice' && resolvedAlgorithmId && (
        <div className="w-full">
          <Suspense
            fallback={
              <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 text-xs font-mono text-[#8B949E]">
                Loading practice challenges...
              </div>
            }
          >
            <LazyWorkspacePracticeTab
              algorithmId={resolvedAlgorithmId}
              categoryKey={categoryKey}
              algorithmTitle={title}
              predictionContext={predictionContext}
            />
          </Suspense>
        </div>
      )}

      {mode === 'compare' && (
        compareContent || (
          <div className="rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
                {categoryLabel} Comparison Laboratory
              </h2>
              <p className="text-xs text-[#8B949E] light:text-slate-600 max-w-xl">
                Compare {title} side-by-side against compatible algorithms in the {categoryLabel} family on shared inputs with measured operation counts.
              </p>
            </div>
            {labPath && (
              <Link
                to={labPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold shrink-0 algolens-press"
              >
                <GitCompare className="w-4 h-4" />
                <span>Open Comparison Lab</span>
              </Link>
            )}
          </div>
        )
      )}
    </div>
  );
}
