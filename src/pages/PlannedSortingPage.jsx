import { Link, useParams } from 'react-router-dom';
import {
  Clock,
  Layers,
  ShieldAlert,
  Play,
  SkipBack,
  SkipForward,
  RotateCcw,
  BookOpen,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import {
  getSortingCatalogueEntryById,
  getAvailableSortingEntries,
  getPlannedSortingEntries,
  SortingImplementationStatus,
} from '../algorithms/sorting/sortingCatalogue.js';
import { PlannedModulePage } from './PlannedModulePage.jsx';

/**
 * Educational read-only page for any planned sorting algorithm in the unified catalogue.
 * Displays rich metadata, taxonomy tags, expected visualizer capabilities, input constraints,
 * prerequisites, and explicitly disabled execution controls — without fabricating frames,
 * statistics, or canonical C source code.
 */
export function PlannedSortingPage({ algorithmId: explicitId = null }) {
  const params = useParams();
  const targetId = explicitId || params.algorithmId;
  const entry = getSortingCatalogueEntryById(targetId);

  if (!entry || entry.status !== SortingImplementationStatus.PLANNED) {
    return (
      <PlannedModulePage
        category="Sorting Curriculum"
        title="Planned Sorting Algorithm"
        description="Explore upcoming sorting algorithms queued for human-authored canonical C implementation and visualization integration."
        plannedAlgorithms={getPlannedSortingEntries().map((item) => item.name)}
        targetPhase="Phase 01: Sorting Milestones"
      />
    );
  }

  const availableAlgorithms = getAvailableSortingEntries();

  return (
    <div
      data-testid="planned-sorting-page"
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6"
    >
      {/* Breadcrumb & Status Badges */}
      <div className="border-b border-[#30363D] pb-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            Sorting • {entry.primaryCategory}
          </span>
          <span
            data-testid="planned-status-badge"
            className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 uppercase"
          >
            Planned — Not Implemented
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#1C2128] text-[#8B949E] border border-[#30363D] capitalize">
            Tier: {entry.tier}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          {entry.name}
        </h1>
        <p className="text-xs sm:text-sm text-[#8B949E] leading-relaxed max-w-3xl">
          {entry.description}
        </p>

        {/* Multi-Tag Taxonomy */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {entry.categoryTags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#0D1117] border border-[#30363D] text-cyan-300"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Disabled Execution Notice & Controls */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-amber-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start space-x-2.5 text-amber-300 text-xs">
            <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold uppercase tracking-wider text-[11px]">
                Execution Disabled Until Human-Authored C Reference Exists
              </div>
              <p className="text-[#8B949E] mt-1 leading-relaxed">
                This module is prepared at framework level only ({entry.canonicalCStatus}). No synthetic
                execution frames, benchmark metrics, or auto-generated C implementations are provided.
              </p>
            </div>
          </div>

          <div
            className="flex items-center space-x-1.5 shrink-0"
            aria-label="Disabled playback controls"
          >
            <button
              type="button"
              disabled
              aria-label="Restart (disabled)"
              className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E] opacity-40 cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled
              aria-label="Previous step (disabled)"
              className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E] opacity-40 cursor-not-allowed"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled
              aria-label="Start playback (disabled)"
              className="px-3 py-2 rounded-lg bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 opacity-50 cursor-not-allowed inline-flex items-center space-x-1.5 text-xs font-mono"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Disabled</span>
            </button>
            <button
              type="button"
              disabled
              aria-label="Next step (disabled)"
              className="p-2 rounded-lg bg-[#0D1117] border border-[#30363D] text-[#8B949E] opacity-40 cursor-not-allowed"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Complexity & Capabilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Expected Complexity Profile */}
        <div className="p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] space-y-3">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#E6EDF3]">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Expected Complexity &amp; Properties</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D]">
              <div className="text-[10px] text-[#8B949E]">Best Case</div>
              <div className="text-emerald-400 font-bold mt-0.5">{entry.complexity.best}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D]">
              <div className="text-[10px] text-[#8B949E]">Average Case</div>
              <div className="text-amber-300 font-bold mt-0.5">{entry.complexity.average}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D]">
              <div className="text-[10px] text-[#8B949E]">Worst Case</div>
              <div className="text-rose-400 font-bold mt-0.5">{entry.complexity.worst}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0D1117] border border-[#30363D]">
              <div className="text-[10px] text-[#8B949E]">Auxiliary Space</div>
              <div className="text-cyan-300 font-bold mt-0.5">{entry.complexity.space}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] font-mono pt-1">
            <span className="px-2 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#E6EDF3]">
              Stability: {entry.complexity.stable ? 'Stable' : 'Not Stable'}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#E6EDF3]">
              Memory: {entry.complexity.inPlace ? 'In-Place' : 'Out-of-Place'}
            </span>
          </div>
        </div>

        {/* Expected Capabilities & Input Constraints */}
        <div className="p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] space-y-3">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#E6EDF3]">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Prepared Workspace Capabilities</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {entry.expectedPanels.map((panel) => (
              <span
                key={panel}
                className="px-2.5 py-1 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px] font-mono"
              >
                {panel}
              </span>
            ))}
          </div>

          <div className="pt-2 border-t border-[#30363D]/60 space-y-1.5">
            <div className="flex items-center space-x-1.5 text-[11px] font-semibold text-[#8B949E]">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>Input Constraints</span>
            </div>
            <p className="text-xs text-[#8B949E] leading-relaxed">
              {entry.inputConstraints?.restrictionNote ||
                `Size [${entry.inputConstraints?.minSize ?? 0}..${entry.inputConstraints?.maxSize ?? 50}], ${
                  entry.inputConstraints?.allowNegative === false
                    ? 'non-negative integers only'
                    : 'finite integers supported'
                }.`}
            </p>
          </div>
        </div>
      </div>

      {/* Prerequisites & Implemented Shortcuts */}
      <div className="p-5 rounded-xl bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] space-y-4">
        <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#E6EDF3]">
          <BookOpen className="w-4 h-4 text-emerald-400" />
          <span>Conceptual Prerequisites</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {entry.prerequisites.map((prereq) => (
            <span
              key={prereq}
              className="px-2.5 py-1 rounded-lg bg-[#0D1117] border border-[#30363D] text-xs font-mono text-[#E6EDF3]"
            >
              {prereq}
            </span>
          ))}
        </div>

        <div className="pt-3 border-t border-[#30363D]/60 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#8B949E]">Explore implemented sorting workspaces right now:</div>
          <div className="flex flex-wrap gap-2">
            {availableAlgorithms.map((avail) => (
              <Link
                key={avail.id}
                to={`/workspace/sorting/${avail.id}`}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 text-xs font-mono transition-colors"
              >
                <span>{avail.name}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
