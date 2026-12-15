import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { AlertCircle } from 'lucide-react';

function getPointerColorClass(color) {
  switch (color) {
    case 'indigo':
      return 'bg-indigo-500/25 border-indigo-400/60 text-indigo-300';
    case 'amber':
      return 'bg-amber-500/25 border-amber-400/60 text-amber-300';
    case 'emerald':
      return 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300';
    case 'purple':
      return 'bg-purple-500/25 border-purple-400/60 text-purple-300';
    case 'pink':
      return 'bg-pink-500/25 border-pink-400/60 text-pink-300';
    case 'rose':
      return 'bg-rose-500/25 border-rose-400/60 text-rose-300';
    case 'slate':
      return 'bg-slate-500/25 border-slate-400/60 text-slate-300';
    case 'cyan':
    default:
      return 'bg-cyan-500/25 border-cyan-400/60 text-cyan-300';
  }
}

function getPointerSvgFill(color) {
  switch (color) {
    case 'indigo':
      return '#818CF8';
    case 'amber':
      return '#FBBF24';
    case 'emerald':
      return '#34D399';
    case 'purple':
      return '#C084FC';
    case 'pink':
      return '#F472B6';
    case 'rose':
      return '#FB7185';
    case 'slate':
      return '#94A3B8';
    case 'cyan':
    default:
      return '#22D3EE';
  }
}

/**
 * Reusable SVG & Indexed Cell Array Visualizer Component.
 * Supports positive, zero, and negative values, dynamic scaling, accessible state indicators,
 * Insertion Sort temporary key / logical hole visualization, Merge & Quick Sort metadata,
 * plus unified Phase 01.F extensions (Bars/Cells mode, gap groups, prefix reversal ranges, and pointers).
 */
/**
 * Deterministic object-identity key generator for ArrayVisualizer.
 * Guarantees unique React keys across permutations, duplicate values,
 * Insertion Sort logical holes, and duplicate (value, elementTag) snapshots.
 */
export function buildUniqueIdentityKeys(array, elementTags = null, holeIndex = null) {
  const baseOccMap = new Map();
  const hasHole = holeIndex !== null && holeIndex !== undefined;

  return array.map((val, idx) => {
    if (hasHole && holeIndex === idx) {
      return `hole-${idx}`;
    }
    const explicitTag = elementTags && elementTags[idx];
    const baseKey = explicitTag ? `tag-${val}-${explicitTag}` : `val-${val}`;
    const occ = baseOccMap.get(baseKey) || 0;
    baseOccMap.set(baseKey, occ + 1);
    if (explicitTag) {
      return occ === 0 ? baseKey : `${baseKey}-occ-${occ}`;
    }
    return `${baseKey}-occ-${occ}`;
  });
}

export const ArrayVisualizer = memo(function ArrayVisualizer({
  state = [],
  activeIds = [],
  comparisonIds = [],
  modifiedIds = [],
  finalizedIds = [],
  candidateIds = [],
  operationType = null,
  metadata = null,
  showViewToggle = true,
  displayMode: controlledDisplayMode = null,
  selectedIndex = null,
  onSelectIndex = null,
}) {
  const { settings } = useSettings();
  const showLabels = settings.showLabels !== false;
  const showIndices = settings.showIndices !== false;
  const reducedMotion = Boolean(settings.reducedMotion);

  const array = useMemo(() => (Array.isArray(state) ? state : []), [state]);
  const insertion = metadata?.insertion || null;
  const mergeMeta = metadata?.merge || null;
  const partitionMeta = metadata?.partition || null;
  const heapMeta = metadata?.heap || null;
  const searchMeta = metadata?.search || null;
  const twoPointerMeta = metadata?.twoPointer || null;
  const arrayOverlay = metadata?.array || null;
  const isHoarePartition = partitionMeta?.scheme === 'hoare';
  const activeBoundaries = metadata?.recursion?.activeBoundaries || null;
  const elementTags = Array.isArray(metadata?.elementTags) ? metadata.elementTags : null;

  const [localDisplayMode, setLocalDisplayMode] = useState(null);
  const viewMode =
    controlledDisplayMode || localDisplayMode || arrayOverlay?.displayMode || 'bars';

  // Stable object identity across permutations (preserving duplicate tags cleanly)
  const holeIndex = insertion?.holeIndex ?? null;
  const itemIdentityKeys = useMemo(
    () => buildUniqueIdentityKeys(array, elementTags, holeIndex),
    [array, elementTags, holeIndex]
  );

  const barNodeRefs = useRef(new Map());
  const prevPositionsRef = useRef(new Map());
  const prevViewModeRef = useRef(viewMode);
  const flipRafRef = useRef(null);

  // Canvas Dimensions
  const svgWidth = 800;
  const svgHeight = 360;
  const paddingX = 40;
  const paddingTop = 44;
  const paddingBottom = 54;
  const plotHeight = svgHeight - paddingTop - paddingBottom;
  const plotWidth = svgWidth - paddingX * 2;

  // Interruptible FLIP spatial identity transitions for swaps/shifts across steps
  useLayoutEffect(() => {
    if (flipRafRef.current !== null) {
      cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }

    const wasSameMode = prevViewModeRef.current === viewMode;
    prevViewModeRef.current = viewMode;

    const prevMap = prevPositionsRef.current;
    const nextMap = new Map();
    const stride = array.length > 0 ? plotWidth / array.length : 0;
    const movedNodes = [];
    const skipFlip = !wasSameMode || reducedMotion || array.length > 50;

    // Pass 1: batch all DOM measurements before mutating styles (avoids layout thrashing)
    const measured = itemIdentityKeys.map((idKey, idx) => {
      const node = barNodeRefs.current.get(idKey);
      const rect =
        !skipFlip && viewMode === 'cells' && node && typeof node.getBoundingClientRect === 'function'
          ? node.getBoundingClientRect()
          : null;
      nextMap.set(idKey, { idx, rect });
      return { idKey, idx, node, rect };
    });

    // Pass 2: apply all inline transform updates
    for (const { idKey, idx, node, rect } of measured) {
      if (!node) continue;
      if (skipFlip) {
        node.style.transition = '';
        node.style.transform = '';
        continue;
      }

      const prev = prevMap.get(idKey);
      if (!prev) continue;

      let dx = 0;
      let dy = 0;
      if (viewMode === 'bars' && prev.idx !== idx) {
        dx = (prev.idx - idx) * stride;
      } else if (viewMode === 'cells' && prev.rect && rect) {
        dx = prev.rect.left - rect.left;
        dy = prev.rect.top - rect.top;
      }

      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        node.style.transition = 'none';
        node.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        movedNodes.push(node);
      } else {
        node.style.transition = '';
        node.style.transform = '';
      }
    }

    prevPositionsRef.current = nextMap;

    if (movedNodes.length > 0 && typeof requestAnimationFrame === 'function') {
      flipRafRef.current = requestAnimationFrame(() => {
        flipRafRef.current = null;
        for (const node of movedNodes) {
          node.style.transition = 'transform 200ms var(--ease-instrument, cubic-bezier(0.22, 1, 0.36, 1))';
          node.style.transform = 'translate3d(0, 0, 0)';
        }
      });
    }

    return () => {
      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
    };
  }, [itemIdentityKeys, viewMode, reducedMotion, array.length, plotWidth]);

  // Determine scaling bounds
  const { minVal, maxVal, zeroRatio } = useMemo(() => {
    if (array.length === 0) {
      return { minVal: 0, maxVal: 0, maxAbs: 1, zeroRatio: 0.5 };
    }
    let min = 0;
    let max = 0;

    for (const value of array) {
      if (!Number.isFinite(value)) continue;

      min = Math.min(min, value);
      max = Math.max(max, value);
    }

    if (Number.isFinite(insertion?.keyValue)) {
      min = Math.min(min, insertion.keyValue);
      max = Math.max(max, insertion.keyValue);
    }

    const abs = Math.max(
      1,
      Math.abs(min),
      Math.abs(max)
    );

    const normalizedMin = min / abs;
    const normalizedMax = max / abs;

    const normalizedRange =
      normalizedMax - normalizedMin;

    const zeroYRatio =
      normalizedRange > 0
        ? normalizedMax / normalizedRange
        : 0.5;

    return {
      minVal: min,
      maxVal: max,
      maxAbs: abs,
      zeroRatio: zeroYRatio,
    };
  }, [array, insertion]);

  // Zero-line Y coordinate
  const zeroY = paddingTop + plotHeight * zeroRatio;

  // Empty state handling
  if (array.length === 0) {
    return (
      <div className="w-full h-80 flex flex-col items-center justify-center bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-6 text-center">
        <AlertCircle className="w-10 h-10 text-[#8B949E] mb-3" />
        <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          No Data in Array
        </h3>
        <p className="text-xs text-[#8B949E] max-w-sm mt-1">
          The visualization canvas is currently empty. Provide or generate array input to begin step-by-step execution.
        </p>
      </div>
    );
  }

  // Calculate bar geometry
  const n = array.length;
  const availableWidthPerBar = plotWidth / n;
  const barWidth = Math.max(
    1,
    Math.min(60, availableWidthPerBar * 0.75)
  );
  const barGap = availableWidthPerBar - barWidth;

  const hasActiveKey =
    insertion &&
    insertion.keyValue !== null &&
    insertion.keyValue !== undefined &&
    insertion.phase !== 'pass-complete' &&
    insertion.phase !== 'complete';

  const computeBarBox = (val, minHeight = 3) => {
    const value = Number.isFinite(val) ? val : 0;

    let barH = 0;
    let barY = zeroY;

    if (value > 0 && maxVal > 0) {
      const available = Math.max(
        0,
        zeroY - paddingTop
      );

      barH = Math.min(
        available,
        Math.max(
          minHeight,
          (value / maxVal) * available
        )
      );

      barY = zeroY - barH;
    } else if (value < 0 && minVal < 0) {
      const available = Math.max(
        0,
        paddingTop + plotHeight - zeroY
      );

      barH = Math.min(
        available,
        Math.max(
          minHeight,
          (value / minVal) * available
        )
      );

      barY = zeroY;
    } else {
      barH = minHeight;
      barY = Math.max(
        paddingTop,
        Math.min(
          paddingTop + plotHeight - barH,
          zeroY - minHeight / 2
        )
      );
    }

    return { barH, barY };
  };

  return (
    <div className="w-full bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs flex flex-col">
      {/* Temporary Key Storage Bar (Insertion Sort) */}
      {insertion && (
        <div
          data-testid="insertion-temp-storage"
          className="border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B949E]">
              Temporary Storage (key):
            </span>
            {hasActiveKey ? (
              <div
                className={`inline-flex items-center space-x-2 px-2.5 py-1 rounded-lg border font-mono ${
                  insertion.phase === 'compare'
                    ? 'bg-amber-400/10 border-amber-400/40 text-amber-300'
                    : insertion.phase === 'insert'
                    ? 'bg-emerald-400/10 border-emerald-400/40 text-emerald-300'
                    : 'bg-cyan-400/10 border-cyan-400/40 text-cyan-300'
                }`}
              >
                <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-black text-[10px] font-bold">
                  KEY
                </span>
                <span className="font-bold text-sm" data-testid="extracted-key-value">
                  {insertion.keyValue}
                  {insertion.keyTag || ''}
                </span>
                <span className="text-[11px] text-[#8B949E]">
                  from [{insertion.keyOriginIndex}]
                </span>
              </div>
            ) : (
              <span
                data-testid="extracted-key-empty"
                className="px-2.5 py-1 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F0F2F5] border border-[#30363D] font-mono text-[11px] text-[#8B949E]"
              >
                Empty (no active key)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            {hasActiveKey && insertion.holeIndex !== null && insertion.holeIndex !== undefined && (
              <span
                data-testid="logical-hole-badge"
                className="px-2 py-0.5 rounded bg-cyan-500/10 border border-dashed border-cyan-400/50 text-cyan-300"
              >
                Hole: [{insertion.holeIndex}]
              </span>
            )}
            {hasActiveKey &&
              insertion.insertionIndex !== null &&
              insertion.insertionIndex !== undefined && (
                <span
                  data-testid="insertion-pos-badge"
                  className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-400/30 text-indigo-300"
                >
                  Insert Pos: [{insertion.insertionIndex}]
                </span>
              )}
            {insertion.sortedPrefixEnd >= 0 && (
              <span
                data-testid="sorted-prefix-badge"
                className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
              >
                Sorted Prefix: [0..{insertion.sortedPrefixEnd}]
              </span>
            )}
          </div>
        </div>
      )}

      {/* Recursive Subarray & Pointer Status Bar (Merge Sort) */}
      {mergeMeta && (
        <div
          data-testid="merge-subarray-bar"
          className="border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[#8B949E]">
              Active Range:
            </span>
            {mergeMeta.left !== null && mergeMeta.right !== null ? (
              <span
                data-testid="merge-active-range"
                className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px]"
              >
                [{mergeMeta.left}..{mergeMeta.right}]
              </span>
            ) : (
              <span className="text-[11px] text-[#8B949E]">Idle</span>
            )}
            {mergeMeta.mid !== null && mergeMeta.mid !== undefined && (
              <span
                data-testid="merge-mid-badge"
                className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px]"
              >
                mid={mergeMeta.mid}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {mergeMeta.i !== null && mergeMeta.i !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                i={mergeMeta.i}
              </span>
            )}
            {mergeMeta.j !== null && mergeMeta.j !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                j={mergeMeta.j}
              </span>
            )}
            {mergeMeta.k !== null && mergeMeta.k !== undefined && (
              <span
                data-testid="merge-k-badge"
                className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300"
              >
                dest k=[{mergeMeta.k}]
              </span>
            )}
          </div>
        </div>
      )}

      {/* Partition Status Bar (Quick Sort) */}
      {partitionMeta && (
        <div
          data-testid="partition-subarray-bar"
          className="border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[#8B949E]">
              Partition Range:
            </span>
            {partitionMeta.low !== null && partitionMeta.high !== null ? (
              <span
                data-testid="partition-active-range"
                className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px]"
              >
                [{partitionMeta.low}..{partitionMeta.high}]
              </span>
            ) : activeBoundaries && activeBoundaries.left <= activeBoundaries.right ? (
              <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px]">
                [{activeBoundaries.left}..{activeBoundaries.right}]
              </span>
            ) : (
              <span className="text-[11px] text-[#8B949E]">
                {partitionMeta.stage === 'complete' ? 'Sorted' : 'Idle'}
              </span>
            )}

            {partitionMeta.pivotValue !== null && partitionMeta.pivotValue !== undefined && (
              <span
                data-testid="partition-pivot-badge"
                className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[11px]"
              >
                {isHoarePartition ? 'Stored Pivot: ' : 'Pivot: '}
                {partitionMeta.pivotValue}
                {partitionMeta.pivotTag || ''}
                {isHoarePartition
                  ? ` (elem @ [${partitionMeta.pivotCurrentIndex}])`
                  : ` @ [${partitionMeta.pivotCurrentIndex}]`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {isHoarePartition && partitionMeta.scanDirection && (
              <span
                data-testid="hoare-scan-direction"
                className="px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300"
              >
                {partitionMeta.scanDirection === 'left'
                  ? 'Scan →'
                  : partitionMeta.scanDirection === 'right'
                    ? '← Scan'
                    : partitionMeta.scanDirection === 'crossing'
                      ? 'Check i >= j'
                      : 'Swap'}
              </span>
            )}
            {partitionMeta.i !== null && partitionMeta.i !== undefined && (
              <span
                data-testid="partition-i-badge"
                className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300"
              >
                i={partitionMeta.i}
                {partitionMeta.i < partitionMeta.low
                  ? isHoarePartition
                    ? ' (outside)'
                    : ' (empty)'
                  : ''}
              </span>
            )}
            {partitionMeta.j !== null && partitionMeta.j !== undefined && (
              <span
                data-testid="partition-j-badge"
                className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300"
              >
                j={partitionMeta.j}
                {isHoarePartition && partitionMeta.j > partitionMeta.high ? ' (outside)' : ''}
              </span>
            )}
            {partitionMeta.partitionIndex !== null && partitionMeta.partitionIndex !== undefined && (
              <span
                data-testid={isHoarePartition ? 'hoare-boundary-badge' : 'partition-pi-badge'}
                className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
              >
                {isHoarePartition
                  ? `bound=[${partitionMeta.partitionIndex}]`
                  : `pi=[${partitionMeta.partitionIndex}]`}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Heap Sort Status Bar */}
      {heapMeta && (
        <div
          data-testid="heap-subarray-bar"
          className="border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-amber-300">
              {heapMeta.stageLabel || 'Heap Execution'}
            </span>
            <span
              data-testid="heap-size-badge"
              className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px]"
            >
              Heap Size: {heapMeta.heapSize} / {array.length}
            </span>
            {heapMeta.order === 'desc' && (
              <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px]">
                Min-Heap Desc Variant
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {heapMeta.rootIndex !== null && heapMeta.rootIndex !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
                i={heapMeta.rootIndex}
              </span>
            )}
            {heapMeta.leftIndex !== null && heapMeta.leftIndex !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E]">
                left={heapMeta.leftIndex}
              </span>
            )}
            {heapMeta.rightIndex !== null && heapMeta.rightIndex !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E]">
                right={heapMeta.rightIndex}
              </span>
            )}
            {heapMeta.candidateIndex !== null && heapMeta.candidateIndex !== undefined && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                {heapMeta.order === 'desc' ? 'smallest' : 'largest'}={heapMeta.candidateIndex}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Generic Extended Array Overlay Banner (Gaps, Prefix Reversals, Regions) */}
      {(arrayOverlay?.gap !== undefined && arrayOverlay?.gap !== null) ||
      arrayOverlay?.reversalRange ||
      (Array.isArray(arrayOverlay?.regions) && arrayOverlay.regions.length > 0) ? (
        <div
          data-testid="array-overlay-bar"
          className="border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
        >
          <div className="flex flex-wrap items-center gap-2">
            {arrayOverlay?.gap !== undefined && arrayOverlay?.gap !== null && (
              <span
                data-testid="array-gap-badge"
                className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px]"
              >
                Gap h = {arrayOverlay.gap}
              </span>
            )}
            {Array.isArray(arrayOverlay?.gapGroups) && arrayOverlay.gapGroups.length > 0 && (
              <span
                data-testid="array-gap-groups-badge"
                className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-[11px]"
              >
                {arrayOverlay.gapGroups.length} Gap Group{arrayOverlay.gapGroups.length > 1 ? 's' : ''}
              </span>
            )}
            {arrayOverlay?.reversalRange && (
              <span
                data-testid="array-reversal-badge"
                className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[11px]"
              >
                ↺ {arrayOverlay.reversalRange.label || `flip(${arrayOverlay.reversalRange.start}..${arrayOverlay.reversalRange.end})`}
              </span>
            )}
          </div>
          {Array.isArray(arrayOverlay?.regions) && arrayOverlay.regions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              {arrayOverlay.regions.map((region, rIdx) => (
                <span
                  key={`${region.label}-${rIdx}`}
                  className="px-1.5 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E]"
                >
                  {region.label} [{region.start}..{region.end}]
                </span>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* SVG Canvas or Indexed Cell View (morphs cleanly on viewMode change) */}
      {viewMode === 'cells' ? (
        <div
          key="mode-cells"
          data-testid="array-cell-view"
          className={`w-full px-4 py-6 overflow-x-auto flex flex-wrap items-center justify-center gap-2 min-h-[220px] ${
            reducedMotion ? '' : 'algolens-mode-morph'
          }`}
        >
          {array.map((val, idx) => {
            const stableKey = itemIdentityKeys[idx] || `cell-${idx}`;
            const isModified = modifiedIds.includes(idx);
            const isComparing = comparisonIds.includes(idx);
            const isActive = activeIds.includes(idx);
            const isFinalized = finalizedIds.includes(idx);
            const isCandidate = candidateIds.includes(idx);
            const isSearchEliminated = Boolean(
              searchMeta &&
                Array.isArray(searchMeta.eliminatedIndices) &&
                searchMeta.eliminatedIndices.includes(idx)
            );
            const isTwoPointerEliminated = Boolean(
              twoPointerMeta &&
                Array.isArray(twoPointerMeta.eliminatedIds) &&
                twoPointerMeta.eliminatedIds.includes(idx)
            );
            const isEliminatedCell = isSearchEliminated || isTwoPointerEliminated;
            const isSearchProbe = Boolean(searchMeta && searchMeta.probeIndex === idx);
            const cellTag = elementTags && elementTags[idx] ? elementTags[idx] : '';
            const inReversal =
              arrayOverlay?.reversalRange &&
              idx >= arrayOverlay.reversalRange.start &&
              idx <= arrayOverlay.reversalRange.end;
            const gapGroup = Array.isArray(arrayOverlay?.gapGroups)
              ? arrayOverlay.gapGroups.find((g) => Array.isArray(g.indices) && g.indices.includes(idx))
              : null;
            const cellPointers = Array.isArray(arrayOverlay?.pointers)
              ? arrayOverlay.pointers.filter((p) => p.index === idx)
              : [];

            let cellClass =
              'bg-[#1C2128] dark:bg-[#1C2128] light:bg-white border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]';
            let statusSymbol = '';
            if (isFinalized) {
              cellClass = 'bg-emerald-400/20 border-emerald-400 text-emerald-300 ring-1 ring-emerald-400/50';
              statusSymbol = '✓';
            } else if (isModified) {
              cellClass = 'bg-pink-400/20 border-pink-400 text-pink-200 ring-1 ring-pink-400/50';
              statusSymbol = '⇄';
            } else if (isComparing || isSearchProbe) {
              cellClass = 'bg-amber-400/20 border-amber-400 text-amber-200 ring-1 ring-amber-400/50';
              statusSymbol = '?';
            } else if (isCandidate) {
              cellClass = searchMeta
                ? 'bg-purple-500/20 border-purple-400 text-purple-200 ring-1 ring-purple-400/50'
                : 'bg-cyan-400/20 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50';
              statusSymbol = '★';
            } else if (isEliminatedCell) {
              cellClass =
                'bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#E1E4E8]/70 border-[#30363D]/40 text-[#8B949E] opacity-45';
              statusSymbol = '×';
            } else if (isActive) {
              cellClass = searchMeta
                ? 'bg-blue-500/15 border-blue-400/70 text-blue-200 ring-1 ring-blue-400/40'
                : 'bg-indigo-500/20 border-indigo-400 text-indigo-200 ring-1 ring-indigo-400/50';
              statusSymbol = '●';
            } else if (inReversal) {
              cellClass = 'bg-purple-500/15 border-purple-400/60 text-purple-200';
            } else if (gapGroup) {
              cellClass = 'bg-amber-500/10 border-amber-400/40 text-[#E6EDF3]';
            }

            const isSelected = selectedIndex === idx;
            const hasInsertionBefore = Boolean(searchMeta && searchMeta.insertionIndex === idx);
            const hasInsertionAfter = Boolean(
              searchMeta && idx === array.length - 1 && searchMeta.insertionIndex === array.length
            );

            return (
              <div
                key={stableKey}
                ref={(el) => {
                  if (el) barNodeRefs.current.set(stableKey, el);
                  else barNodeRefs.current.delete(stableKey);
                }}
                className="flex items-center gap-2"
              >
                {hasInsertionBefore && (
                  <div
                    data-testid={`insertion-boundary-marker-${idx}`}
                    className="flex flex-col items-center justify-center px-1 py-2 border-l-2 border-dashed border-emerald-400 text-emerald-400 font-mono text-[10px]"
                    title={`Insertion Boundary at index ${idx}`}
                  >
                    <span className="font-bold">⊢</span>
                    <span>ins={idx}</span>
                  </div>
                )}
                <div
                  key={`cell-${idx}`}
                  data-testid={`array-cell-${idx}`}
                  onClick={() => onSelectIndex && onSelectIndex(idx)}
                  style={{ cursor: onSelectIndex ? 'pointer' : 'default' }}
                  className="flex flex-col items-center space-y-1"
                >
                  <div
                    data-testid={`cell-pointer-stack-${idx}`}
                    className="min-h-[20px] flex flex-col items-center justify-end gap-0.5 text-[9px] font-mono font-bold"
                  >
                    {cellPointers.map((p, pIdx) => (
                      <span
                        key={`${p.name}-${pIdx}`}
                        className={`px-1 py-0.25 rounded border leading-tight ${getPointerColorClass(p.color)}`}
                      >
                        {p.name}
                      </span>
                    ))}
                  </div>
                  <div
                    data-testid={isSelected ? 'array-synced-selected' : undefined}
                    className={`min-w-[46px] h-12 px-2 rounded-lg border flex flex-col items-center justify-center font-mono ${
                      reducedMotion ? 'transition-none' : 'transition-all'
                    } ${cellClass} ${isSelected ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-[#0D1117]' : ''}`}
                  >
                    <div className="text-xs font-bold leading-none">
                      {val}
                      {cellTag && <sup className="text-[9px] text-cyan-400 ml-0.5">{cellTag}</sup>}
                    </div>
                    {statusSymbol && (
                      <span className="text-[9px] mt-1 leading-none opacity-85">{statusSymbol}</span>
                    )}
                  </div>
                  {showIndices && (
                    <span className="text-[10px] font-mono text-[#8B949E]">[{idx}]</span>
                  )}
                </div>
                {hasInsertionAfter && (
                  <div
                    data-testid={`insertion-boundary-marker-${array.length}`}
                    className="flex flex-col items-center justify-center px-1 py-2 border-l-2 border-dashed border-emerald-400 text-emerald-400 font-mono text-[10px]"
                    title={`Insertion Boundary at index ${array.length}`}
                  >
                    <span className="font-bold">⊢</span>
                    <span>ins={array.length}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          key="mode-bars"
          className={`relative w-full overflow-x-auto py-2 flex justify-center items-center ${
            reducedMotion ? '' : 'algolens-mode-morph'
          }`}
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full max-w-4xl h-auto select-none font-sans"
            aria-label="Interactive Array Visualization Canvas"
          >
          {/* Zero baseline */}
          <line
            x1={paddingX - 10}
            y1={zeroY}
            x2={svgWidth - paddingX + 10}
            y2={zeroY}
            stroke="#30363D"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          {minVal < 0 && (
            <text
              x={paddingX - 14}
              y={zeroY + 3}
              textAnchor="end"
              className="text-[10px] font-mono fill-[#8B949E]"
            >
              0
            </text>
          )}

          {/* Sorted-Prefix Boundary Marker (Insertion Sort) */}
          {insertion &&
            insertion.sortedPrefixEnd >= 0 &&
            insertion.sortedPrefixEnd < n - 1 &&
            insertion.phase !== 'complete' && (
              <g data-testid="sorted-prefix-boundary">
                <line
                  x1={paddingX + (insertion.sortedPrefixEnd + 1) * availableWidthPerBar}
                  y1={paddingTop - 22}
                  x2={paddingX + (insertion.sortedPrefixEnd + 1) * availableWidthPerBar}
                  y2={svgHeight - paddingBottom + 10}
                  stroke="#10B981"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  strokeOpacity="0.65"
                />
                <text
                  x={paddingX + (insertion.sortedPrefixEnd + 1) * availableWidthPerBar - 4}
                  y={paddingTop - 26}
                  textAnchor="end"
                  className="text-[9px] font-mono fill-emerald-400"
                >
                  Sorted Prefix
                </text>
              </g>
            )}

          {/* Active Recursive Subarray Bounds & Midpoint Marker (Merge Sort) */}
          {mergeMeta &&
            mergeMeta.left !== null &&
            mergeMeta.right !== null &&
            mergeMeta.phase !== 'complete' && (
              <g data-testid="merge-subarray-bracket">
                <rect
                  x={paddingX + mergeMeta.left * availableWidthPerBar + 2}
                  y={paddingTop - 26}
                  width={Math.max(
                    12,
                    (mergeMeta.right - mergeMeta.left + 1) * availableWidthPerBar - 4
                  )}
                  height={plotHeight + 34}
                  rx="6"
                  ry="6"
                  fill="#818CF8"
                  fillOpacity="0.04"
                  stroke="#818CF8"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                  strokeOpacity="0.55"
                />
                <text
                  x={paddingX + mergeMeta.left * availableWidthPerBar + 6}
                  y={paddingTop - 30}
                  className="text-[9px] font-mono fill-indigo-400"
                >
                  L={mergeMeta.left}
                </text>
                <text
                  x={paddingX + (mergeMeta.right + 1) * availableWidthPerBar - 6}
                  y={paddingTop - 30}
                  textAnchor="end"
                  className="text-[9px] font-mono fill-indigo-400"
                >
                  R={mergeMeta.right}
                </text>
                {mergeMeta.mid !== null &&
                  mergeMeta.mid !== undefined &&
                  mergeMeta.mid < mergeMeta.right && (
                    <g data-testid="merge-mid-divider">
                      <line
                        x1={paddingX + (mergeMeta.mid + 1) * availableWidthPerBar}
                        y1={paddingTop - 24}
                        x2={paddingX + (mergeMeta.mid + 1) * availableWidthPerBar}
                        y2={svgHeight - paddingBottom + 10}
                        stroke="#22D3EE"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        strokeOpacity="0.7"
                      />
                      <text
                        x={paddingX + (mergeMeta.mid + 1) * availableWidthPerBar}
                        y={paddingTop - 30}
                        textAnchor="middle"
                        className="text-[9px] font-mono fill-cyan-400"
                      >
                        mid={mergeMeta.mid}
                      </text>
                    </g>
                  )}
              </g>
            )}

          {/* Active Partition Bounds, i-Boundary & Swap Arc (Quick Sort) */}
          {partitionMeta &&
            partitionMeta.stage !== 'complete' &&
            (() => {
              const rangeLow =
                partitionMeta.low !== null && partitionMeta.low !== undefined
                  ? partitionMeta.low
                  : activeBoundaries && activeBoundaries.left <= activeBoundaries.right
                    ? activeBoundaries.left
                    : null;
              const rangeHigh =
                partitionMeta.high !== null && partitionMeta.high !== undefined
                  ? partitionMeta.high
                  : activeBoundaries && activeBoundaries.left <= activeBoundaries.right
                    ? activeBoundaries.right
                    : null;
              if (rangeLow === null || rangeHigh === null || rangeLow > rangeHigh) return null;

              const hasPartitionI =
                !isHoarePartition &&
                partitionMeta.i !== null &&
                partitionMeta.i !== undefined &&
                partitionMeta.low !== null &&
                partitionMeta.low !== undefined;
              const iBoundaryX = hasPartitionI
                ? partitionMeta.i < partitionMeta.low
                  ? paddingX + partitionMeta.low * availableWidthPerBar - 4
                  : paddingX + (partitionMeta.i + 1) * availableWidthPerBar
                : null;

              const hoareIOutside =
                isHoarePartition &&
                partitionMeta.low !== null &&
                partitionMeta.i !== null &&
                partitionMeta.i !== undefined &&
                partitionMeta.i < partitionMeta.low;
              const hoareJOutside =
                isHoarePartition &&
                partitionMeta.high !== null &&
                partitionMeta.j !== null &&
                partitionMeta.j !== undefined &&
                partitionMeta.j > partitionMeta.high;
              const hoareBoundaryIdx =
                isHoarePartition && partitionMeta.partitionIndex !== null && partitionMeta.partitionIndex !== undefined
                  ? partitionMeta.partitionIndex
                  : isHoarePartition && partitionMeta.crossingCheck?.crossed
                    ? partitionMeta.crossingCheck.j
                    : null;

              return (
                <g data-testid="partition-subarray-bracket">
                  <rect
                    x={paddingX + rangeLow * availableWidthPerBar + 2}
                    y={paddingTop - 26}
                    width={Math.max(12, (rangeHigh - rangeLow + 1) * availableWidthPerBar - 4)}
                    height={plotHeight + 34}
                    rx="6"
                    ry="6"
                    fill="#A78BFA"
                    fillOpacity="0.04"
                    stroke="#A78BFA"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                    strokeOpacity="0.55"
                  />
                  <text
                    x={paddingX + rangeLow * availableWidthPerBar + 6}
                    y={paddingTop - 30}
                    className="text-[9px] font-mono fill-indigo-300"
                  >
                    low={rangeLow}
                  </text>
                  <text
                    x={paddingX + (rangeHigh + 1) * availableWidthPerBar - 6}
                    y={paddingTop - 30}
                    textAnchor="end"
                    className="text-[9px] font-mono fill-indigo-300"
                  >
                    high={rangeHigh}
                  </text>

                  {/* Safe i boundary marker (Lomuto) */}
                  {iBoundaryX !== null && (
                    <g data-testid="partition-i-boundary">
                      <line
                        x1={iBoundaryX}
                        y1={paddingTop - 20}
                        x2={iBoundaryX}
                        y2={svgHeight - paddingBottom + 12}
                        stroke="#22D3EE"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        strokeOpacity="0.8"
                      />
                      <text
                        x={iBoundaryX}
                        y={paddingTop - 30}
                        textAnchor={partitionMeta.i < 0 ? 'start' : 'middle'}
                        className="text-[9px] font-mono font-bold fill-cyan-400"
                      >
                        i={partitionMeta.i}
                      </text>
                    </g>
                  )}

                  {/* Safe Hoare out-of-range pointer markers (i = low - 1, j = high + 1) */}
                  {hoareIOutside && (
                    <g data-testid="hoare-i-outside">
                      <line
                        x1={paddingX + partitionMeta.low * availableWidthPerBar - 4}
                        y1={paddingTop - 16}
                        x2={paddingX + partitionMeta.low * availableWidthPerBar - 4}
                        y2={svgHeight - paddingBottom + 12}
                        stroke="#22D3EE"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={Math.max(8, paddingX + partitionMeta.low * availableWidthPerBar - 6)}
                        y={svgHeight - 3}
                        textAnchor="end"
                        className="text-[9px] font-mono font-bold fill-cyan-400"
                      >
                        i={partitionMeta.i}→
                      </text>
                    </g>
                  )}
                  {hoareJOutside && (
                    <g data-testid="hoare-j-outside">
                      <line
                        x1={paddingX + (partitionMeta.high + 1) * availableWidthPerBar + 4}
                        y1={paddingTop - 16}
                        x2={paddingX + (partitionMeta.high + 1) * availableWidthPerBar + 4}
                        y2={svgHeight - paddingBottom + 12}
                        stroke="#FBBF24"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={Math.min(svgWidth - 8, paddingX + (partitionMeta.high + 1) * availableWidthPerBar + 6)}
                        y={svgHeight - 3}
                        textAnchor="start"
                        className="text-[9px] font-mono font-bold fill-amber-400"
                      >
                        ←j={partitionMeta.j}
                      </text>
                    </g>
                  )}

                  {/* Hoare Crossing Termination & Boundary Divider between j and j+1 */}
                  {hoareBoundaryIdx !== null && hoareBoundaryIdx < rangeHigh && (
                    <g data-testid="hoare-boundary-line">
                      <line
                        x1={paddingX + (hoareBoundaryIdx + 1) * availableWidthPerBar}
                        y1={paddingTop - 22}
                        x2={paddingX + (hoareBoundaryIdx + 1) * availableWidthPerBar}
                        y2={svgHeight - paddingBottom + 12}
                        stroke="#34D399"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <text
                        x={paddingX + (hoareBoundaryIdx + 1) * availableWidthPerBar}
                        y={paddingTop - 30}
                        textAnchor="middle"
                        className="text-[9px] font-mono font-bold fill-emerald-400"
                      >
                        {partitionMeta.crossingCheck?.crossed
                          ? `crossed i≥j | bound=${hoareBoundaryIdx}`
                          : `bound j=${hoareBoundaryIdx} | ${hoareBoundaryIdx + 1}`}
                      </text>
                    </g>
                  )}
                  {isHoarePartition && partitionMeta.crossingCheck?.crossed && (
                    <g data-testid="hoare-crossing-indicator">
                      <rect
                        x={svgWidth / 2 - 68}
                        y={4}
                        width="136"
                        height="16"
                        rx="4"
                        fill="#052E16"
                        stroke="#34D399"
                        strokeWidth="1"
                      />
                      <text
                        x={svgWidth / 2}
                        y={15}
                        textAnchor="middle"
                        className="text-[9px] font-mono font-bold fill-emerald-300"
                      >
                        {`Pointers Crossed: i(${partitionMeta.crossingCheck.i}) ≥ j(${partitionMeta.crossingCheck.j})`}
                      </text>
                    </g>
                  )}

                  {/* Distinct-index swap connector arc */}
                  {partitionMeta.activeSwap && !partitionMeta.activeSwap.isSelfSwap && (
                    <path
                      data-testid="distinct-swap-arc"
                      d={`M ${
                        paddingX +
                        partitionMeta.activeSwap.leftIndex * availableWidthPerBar +
                        barGap / 2 +
                        barWidth / 2
                      } ${paddingTop - 8} Q ${
                        paddingX +
                        ((partitionMeta.activeSwap.leftIndex + partitionMeta.activeSwap.rightIndex) / 2) *
                          availableWidthPerBar +
                        barGap / 2 +
                        barWidth / 2
                      } ${paddingTop - 32} ${
                        paddingX +
                        partitionMeta.activeSwap.rightIndex * availableWidthPerBar +
                        barGap / 2 +
                        barWidth / 2
                      } ${paddingTop - 8}`}
                      fill="none"
                      stroke="#F472B6"
                      strokeWidth="1.8"
                      strokeDasharray="3 2"
                    />
                  )}
                </g>
              );
            })()}

          {/* Render Bars */}
          {array.map((val, idx) => {
            const x = paddingX + idx * availableWidthPerBar + barGap / 2;
            const isHole = insertion && insertion.holeIndex === idx;
            const isShiftedDest =
              insertion && operationType === 'shift' && insertion.shiftedToIndex === idx;
            const isInsertedBar =
              insertion && operationType === 'insert' && insertion.insertedIndex === idx;
            const isCompareTarget =
              insertion && insertion.phase === 'compare' && insertion.compareIndex === idx;
            const isMergeWriteBack =
              mergeMeta && operationType === 'write' && modifiedIds.includes(idx);
            const isMergeCopySrc =
              mergeMeta && operationType === 'copy' && activeIds.includes(idx);
            const isMergeDestK =
              mergeMeta && mergeMeta.k === idx && mergeMeta.phase !== 'merge-complete';

            const isPartitionActive =
              partitionMeta && partitionMeta.low !== null && partitionMeta.high !== null;
            const inPartitionRange =
              isPartitionActive && idx >= partitionMeta.low && idx <= partitionMeta.high;
            const inActiveCallRange =
              partitionMeta &&
              activeBoundaries &&
              activeBoundaries.left <= activeBoundaries.right &&
              idx >= activeBoundaries.left &&
              idx <= activeBoundaries.right;
            const isPartitionCompare =
              !isHoarePartition && partitionMeta && partitionMeta.stage === 'compare' && partitionMeta.j === idx;
            const isSelfSwapBar =
              !isHoarePartition &&
              partitionMeta?.activeSwap?.isSelfSwap &&
              partitionMeta.activeSwap.leftIndex === idx;
            const isActivePivot =
              !isHoarePartition &&
              partitionMeta &&
              partitionMeta.pivotCurrentIndex === idx &&
              !(partitionMeta.finalizedPivotIndices || []).includes(idx) &&
              partitionMeta.stage !== 'complete';
            const isHoareOriginalPivotElem =
              isHoarePartition &&
              inPartitionRange &&
              partitionMeta.pivotCurrentIndex === idx &&
              partitionMeta.stage !== 'complete';
            const isFinalizedPivot =
              !isHoarePartition &&
              partitionMeta &&
              (partitionMeta.finalizedPivotIndices || []).includes(idx);
            const isPartitionSatisfied =
              !isHoarePartition &&
              inPartitionRange &&
              !isPartitionCompare &&
              !isActivePivot &&
              partitionMeta.i !== null &&
              partitionMeta.i !== undefined &&
              idx <= partitionMeta.i;
            const isPartitionUnsatisfied =
              !isHoarePartition &&
              inPartitionRange &&
              !isPartitionCompare &&
              !isActivePivot &&
              partitionMeta.i !== null &&
              partitionMeta.i !== undefined &&
              partitionMeta.j !== null &&
              partitionMeta.j !== undefined &&
              idx > partitionMeta.i &&
              idx < partitionMeta.j;
            const isHoareEstablishedLeft =
              isHoarePartition &&
              inPartitionRange &&
              partitionMeta.leftEstablishedEnd !== null &&
              partitionMeta.leftEstablishedEnd !== undefined &&
              idx <= partitionMeta.leftEstablishedEnd;
            const isHoareEstablishedRight =
              isHoarePartition &&
              inPartitionRange &&
              partitionMeta.rightEstablishedStart !== null &&
              partitionMeta.rightEstablishedStart !== undefined &&
              idx >= partitionMeta.rightEstablishedStart;
            const isHoareUnclassified =
              isHoarePartition &&
              inPartitionRange &&
              !isHoareEstablishedLeft &&
              !isHoareEstablishedRight;
            const isOutsideActivePartition =
              partitionMeta &&
              partitionMeta.stage !== 'complete' &&
              !inPartitionRange &&
              !inActiveCallRange &&
              !finalizedIds.includes(idx);

            const isComparison =
              isCompareTarget ||
              comparisonIds.includes(idx) ||
              Boolean(searchMeta && searchMeta.probeIndex === idx);
            const isModified = isShiftedDest || modifiedIds.includes(idx);
            const isActive = activeIds.includes(idx);
            const isFinalized = finalizedIds.includes(idx);
            const isCandidate = candidateIds.includes(idx);
            const isSearchEliminated = Boolean(
              searchMeta &&
                Array.isArray(searchMeta.eliminatedIndices) &&
                searchMeta.eliminatedIndices.includes(idx) &&
                !isFinalized &&
                !isComparison &&
                !isCandidate
            );
            const tag = elementTags && elementTags[idx] ? elementTags[idx] : '';

            // Render Logical Hole (avoids misleading duplicate bar during key extraction/shifting)
            if (isHole) {
              const holeVal =
                typeof insertion.keyValue === 'number' ? insertion.keyValue : val;
              const { barH, barY } = computeBarBox(holeVal, 24);
              const badgeY = holeVal >= 0 ? barY - 18 : barY + barH + 18;
              const labelY = holeVal >= 0 ? barY - 32 : barY + barH + 36;

              return (
                <g key={itemIdentityKeys[idx] || `hole-${idx}`} data-testid={`hole-slot-${idx}`}>
                  <rect
                    x={x}
                    y={barY}
                    width={barWidth}
                    height={barH}
                    rx="4"
                    ry="4"
                    fill="#22D3EE"
                    fillOpacity="0.06"
                    stroke="#22D3EE"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                  <circle
                    cx={x + barWidth / 2}
                    cy={badgeY}
                    r="9"
                    fill="#0D1117"
                    stroke="#22D3EE"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />
                  <text
                    x={x + barWidth / 2}
                    y={badgeY + 3.5}
                    textAnchor="middle"
                    className="text-[10px] font-bold fill-cyan-400"
                  >
                    ◌
                  </text>
                  {showLabels && (
                    <text
                      x={x + barWidth / 2}
                      y={labelY}
                      textAnchor="middle"
                      className="text-[9px] font-mono font-semibold fill-cyan-400"
                    >
                      HOLE
                    </text>
                  )}
                  {showIndices && (
                    <text
                      x={x + barWidth / 2}
                      y={svgHeight - 14}
                      textAnchor="middle"
                      className="text-[10px] font-mono fill-cyan-400"
                    >
                      [{idx}]
                    </text>
                  )}
                </g>
              );
            }

            // Calculate height relative to zero baseline
            const { barH, barY } = computeBarBox(val, 3);

            // Determine styling & accessible badge
            let fillColor = '#1C2128'; // dark surface default
            let strokeColor = '#30363D';
            const strokeWidth = '1.5';
            let strokeDash = 'none';
            let accessibilityBadge = null;

            if (isInsertedBar || isMergeWriteBack) {
              fillColor = '#22D3EE'; // Inserted / Write-back cyan
              strokeColor = '#06B6D4';
              accessibilityBadge = '↓';
            } else if (isSelfSwapBar) {
              fillColor = '#F472B6'; // Self-swap pink without lateral displacement
              strokeColor = '#EC4899';
              strokeDash = '2 2';
              accessibilityBadge = '⟲';
            } else if (isModified) {
              fillColor = '#F472B6'; // Shift / Swap pink
              strokeColor = '#EC4899';
              strokeDash = '2 2';
              accessibilityBadge = isShiftedDest ? '→' : '⇄';
            } else if (isComparison) {
              fillColor = '#FBBF24'; // Comparison amber
              strokeColor = '#D97706';
              accessibilityBadge = '?';
            } else if (isActivePivot) {
              fillColor = '#A78BFA'; // Active Pivot violet
              strokeColor = '#7C3AED';
              accessibilityBadge = '◆';
            } else if (isCandidate) {
              fillColor = searchMeta ? '#A78BFA' : '#22D3EE'; // Candidate purple in search mode, cyan in sort mode
              strokeColor = searchMeta ? '#7C3AED' : '#06B6D4';
              accessibilityBadge = '★';
            } else if (isFinalizedPivot) {
              fillColor = '#34D399'; // Finalized pivot emerald
              strokeColor = '#10B981';
              accessibilityBadge = '✓';
            } else if (isFinalized) {
              fillColor = '#34D399'; // Success / Sorted prefix emerald
              strokeColor = '#10B981';
              accessibilityBadge = '✓';
            } else if (isPartitionSatisfied || isHoareEstablishedLeft) {
              fillColor = '#22D3EE'; // Satisfies left invariant (<= or >=)
              strokeColor = '#06B6D4';
              accessibilityBadge = partitionMeta?.order === 'desc' ? '≥' : '≤';
            } else if (isPartitionUnsatisfied) {
              fillColor = '#818CF8'; // Processed, does not satisfy (> or <)
              strokeColor = '#6366F1';
              accessibilityBadge = partitionMeta?.order === 'desc' ? '<' : '>';
            } else if (isHoareEstablishedRight) {
              fillColor = '#818CF8'; // Established Hoare right (>= or <=)
              strokeColor = '#6366F1';
              accessibilityBadge = partitionMeta?.order === 'desc' ? '≤' : '≥';
            } else if (isHoareUnclassified) {
              fillColor = '#2D333B';
              strokeColor = '#6366F1';
              accessibilityBadge = '●';
            } else if (isMergeCopySrc) {
              fillColor = '#818CF8'; // Copied to temp buffer
              strokeColor = '#6366F1';
              accessibilityBadge = '⧉';
            } else if (isActive) {
              fillColor = searchMeta ? '#3B82F6' : '#818CF8'; // Blue active search range / Indigo active sort
              strokeColor = searchMeta ? '#2563EB' : '#6366F1';
              accessibilityBadge = '●';
            }

            const stableKey = itemIdentityKeys[idx] || `bar-${idx}`;
            const isSelectedBar = selectedIndex === idx;
            const motionClass = reducedMotion
              ? ''
              : isInsertedBar || isMergeWriteBack
                ? 'algolens-key-insert'
                : 'transition-colors duration-200';

            return (
              <g
                key={stableKey}
                ref={(el) => {
                  if (el) barNodeRefs.current.set(stableKey, el);
                  else barNodeRefs.current.delete(stableKey);
                }}
                className={motionClass}
                onClick={() => onSelectIndex && onSelectIndex(idx)}
                style={{
                  opacity: isOutsideActivePartition || isSearchEliminated ? 0.42 : 1,
                  cursor: onSelectIndex ? 'pointer' : 'default',
                }}
                data-testid={
                  isSelectedBar
                    ? 'array-synced-selected'
                    : isSelfSwapBar
                      ? 'self-swap-indicator'
                      : undefined
                }
              >
                {isSelectedBar && (
                  <rect
                    x={x - 3}
                    y={barY - 3}
                    width={barWidth + 6}
                    height={Math.max(3, barH) + 6}
                    rx="6"
                    ry="6"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                )}
                {/* Bar Rectangle */}
                <rect
                  x={x}
                  y={barY}
                  width={barWidth}
                  height={Math.max(3, barH)}
                  rx="4"
                  ry="4"
                  fill={fillColor}
                  stroke={isSelectedBar ? '#22D3EE' : strokeColor}
                  strokeWidth={isSelectedBar ? '2.5' : strokeWidth}
                  strokeDasharray={strokeDash}
                  className={
                    reducedMotion
                      ? 'hover:opacity-90'
                      : 'transition-all duration-300 hover:opacity-90'
                  }
                />

                {/* State Indicator Symbol (Accessible differentiation beyond color) */}
                {accessibilityBadge && (
                  <g>
                    <circle
                      cx={x + barWidth / 2}
                      cy={val >= 0 ? barY - 18 : barY + barH + 18}
                      r="9"
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth="1"
                    />
                    <text
                      x={x + barWidth / 2}
                      y={val >= 0 ? barY - 14 : barY + barH + 22}
                      textAnchor="middle"
                      className="text-[10px] font-bold fill-black"
                    >
                      {accessibilityBadge}
                    </text>
                  </g>
                )}

                {/* Numeric Value Label */}
                {showLabels && (
                  <text
                    x={x + barWidth / 2}
                    y={
                      val >= 0
                        ? barY - (accessibilityBadge ? 32 : 8)
                        : barY + barH + (accessibilityBadge ? 36 : 16)
                    }
                    textAnchor="middle"
                    className="text-[11px] font-mono font-semibold fill-[#E6EDF3] dark:fill-[#E6EDF3] light:fill-[#1F2328]"
                  >
                    {val}
                  </text>
                )}

                {/* Duplicate Stability Identity Tag */}
                {tag && (
                  <text
                    x={x + barWidth / 2}
                    y={svgHeight - 28}
                    textAnchor="middle"
                    data-testid={`identity-tag-${idx}`}
                    className="text-[9px] font-mono font-bold fill-cyan-400"
                  >
                    {tag}
                  </text>
                )}

                {/* Array Index Label */}
                {showIndices && (
                  <g>
                    <text
                      x={x + barWidth / 2}
                      y={svgHeight - 14}
                      textAnchor="middle"
                      className={`text-[10px] font-mono ${
                        isMergeDestK ? 'fill-amber-400 font-bold' : 'fill-[#8B949E]'
                      }`}
                    >
                      [{idx}]
                    </text>
                    {isMergeDestK && (
                      <text
                        x={x + barWidth / 2}
                        y={svgHeight - 3}
                        textAnchor="middle"
                        data-testid={`merge-k-pointer-${idx}`}
                        className="text-[9px] font-mono font-bold fill-amber-400"
                      >
                        ▲k
                      </text>
                    )}
                    {partitionMeta &&
                      !isHoarePartition &&
                      partitionMeta.stage !== 'complete' &&
                      (partitionMeta.j === idx ||
                        partitionMeta.pivotCurrentIndex === idx ||
                        isFinalizedPivot) && (
                        <text
                          x={x + barWidth / 2}
                          y={svgHeight - 3}
                          textAnchor="middle"
                          data-testid={`partition-pointer-marker-${idx}`}
                          className={`text-[9px] font-mono font-bold ${
                            isFinalizedPivot
                              ? 'fill-emerald-400'
                              : partitionMeta.j === idx
                                ? 'fill-amber-400'
                                : 'fill-purple-400'
                          }`}
                        >
                          {isFinalizedPivot
                            ? 'PIV✓'
                            : partitionMeta.j === idx && partitionMeta.pivotCurrentIndex === idx
                              ? '▲j/P'
                              : partitionMeta.j === idx
                                ? '▲j'
                                : '▲P'}
                        </text>
                      )}
                    {isHoarePartition &&
                      partitionMeta.stage !== 'complete' &&
                      (partitionMeta.i === idx ||
                        partitionMeta.j === idx ||
                        isHoareOriginalPivotElem) && (
                        <text
                          x={x + barWidth / 2}
                          y={svgHeight - 3}
                          textAnchor="middle"
                          data-testid={`hoare-pointer-marker-${idx}`}
                          className={`text-[9px] font-mono font-bold ${
                            partitionMeta.i === idx && partitionMeta.j === idx
                              ? 'fill-emerald-400'
                              : partitionMeta.i === idx
                                ? 'fill-cyan-400'
                                : partitionMeta.j === idx
                                  ? 'fill-amber-400'
                                  : 'fill-purple-400'
                          }`}
                        >
                          {(() => {
                            const parts = [];
                            if (partitionMeta.i === idx && partitionMeta.j === idx) {
                              parts.push('i⇄j');
                            } else {
                              if (partitionMeta.i === idx) parts.push('i→');
                              if (partitionMeta.j === idx) parts.push('←j');
                            }
                            if (isHoareOriginalPivotElem) parts.push('P₀');
                            return parts.join(' ');
                          })()}
                        </text>
                      )}
                    {Array.isArray(arrayOverlay?.pointers) &&
                      arrayOverlay.pointers.some((p) => p.index === idx) && (
                        <g data-testid={`overlay-pointer-${idx}`}>
                          {arrayOverlay.pointers
                            .filter((p) => p.index === idx)
                            .map((ptr, pIdx) => (
                              <text
                                key={`${ptr.name}-${pIdx}`}
                                x={x + barWidth / 2}
                                y={svgHeight - 3 - pIdx * 10}
                                textAnchor="middle"
                                fill={getPointerSvgFill(ptr.color)}
                                className="text-[9px] font-mono font-bold"
                              >
                                {ptr.name}
                              </text>
                            ))}
                        </g>
                      )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Active Heap / Finalized Suffix Divider (Heap Sort) */}
          {heapMeta &&
            typeof heapMeta.heapSize === 'number' &&
            heapMeta.heapSize > 0 &&
            heapMeta.heapSize < n && (
              <g data-testid="heap-boundary-divider">
                <line
                  x1={paddingX + heapMeta.heapSize * availableWidthPerBar}
                  y1={paddingTop - 22}
                  x2={paddingX + heapMeta.heapSize * availableWidthPerBar}
                  y2={svgHeight - paddingBottom + 12}
                  stroke="#34D399"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <text
                  x={paddingX + heapMeta.heapSize * availableWidthPerBar}
                  y={paddingTop - 30}
                  textAnchor="middle"
                  className="text-[9px] font-mono font-bold fill-emerald-400"
                >
                  heap [0..{heapMeta.heapSize - 1}] | sorted [{heapMeta.heapSize}..{n - 1}]
                </text>
              </g>
            )}

          {/* Extended Overlay Visuals inside SVG: Gap Groups & Prefix Reversal Brackets */}
          {Array.isArray(arrayOverlay?.gapGroups) &&
            arrayOverlay.gapGroups.map((group, gIdx) => {
              const indices = (group.indices || []).filter((i) => i >= 0 && i < n);
              if (indices.length < 2) return null;
              const startX =
                paddingX + indices[0] * availableWidthPerBar + barGap / 2 + barWidth / 2;
              const endX =
                paddingX +
                indices[indices.length - 1] * availableWidthPerBar +
                barGap / 2 +
                barWidth / 2;
              const yLine = 16 + (gIdx % 2) * 8;
              return (
                <g key={`gap-group-${group.groupId ?? gIdx}`} data-testid={`gap-group-overlay-${gIdx}`}>
                  <line
                    x1={startX}
                    y1={yLine}
                    x2={endX}
                    y2={yLine}
                    stroke="#F59E0B"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />
                  {indices.map((i) => (
                    <circle
                      key={`gap-dot-${gIdx}-${i}`}
                      cx={paddingX + i * availableWidthPerBar + barGap / 2 + barWidth / 2}
                      cy={yLine}
                      r="2.5"
                      fill="#FBBF24"
                    />
                  ))}
                </g>
              );
            })}

          {arrayOverlay?.reversalRange &&
            arrayOverlay.reversalRange.start >= 0 &&
            arrayOverlay.reversalRange.end < n &&
            arrayOverlay.reversalRange.end >= arrayOverlay.reversalRange.start && (
              <g data-testid="prefix-reversal-overlay">
                {(() => {
                  const rStart = paddingX + arrayOverlay.reversalRange.start * availableWidthPerBar + barGap / 2;
                  const rEnd =
                    paddingX + arrayOverlay.reversalRange.end * availableWidthPerBar + barGap / 2 + barWidth;
                  return (
                    <>
                      <path
                        d={`M ${rStart} ${paddingTop - 8} L ${rStart} ${paddingTop - 22} L ${rEnd} ${paddingTop - 22} L ${rEnd} ${paddingTop - 8}`}
                        fill="none"
                        stroke="#A855F7"
                        strokeWidth="2"
                        strokeDasharray="4 2"
                      />
                      <text
                        x={(rStart + rEnd) / 2}
                        y={paddingTop - 27}
                        textAnchor="middle"
                        className="text-[9px] font-mono font-bold fill-purple-300"
                      >
                        ↺ {arrayOverlay.reversalRange.label || `flip(${arrayOverlay.reversalRange.start}..${arrayOverlay.reversalRange.end})`}
                      </text>
                    </>
                  );
                })()}
              </g>
            )}
        </svg>
      </div>
      )}

      {/* Accessible Legend */}
      <div className="border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        {insertion ? (
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#1C2128] border border-[#30363D] inline-block" />
              <span className="text-[#8B949E] text-[11px]">Unsorted</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-500 flex items-center justify-center text-[8px] font-bold text-black">
                ✓
              </span>
              <span className="text-[#8B949E] text-[11px]">Sorted Prefix</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400 border border-cyan-500 flex items-center justify-center text-[8px] font-bold text-black">
                ↓
              </span>
              <span className="text-[#8B949E] text-[11px]">Key / Inserted</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-500 flex items-center justify-center text-[8px] font-bold text-black">
                ?
              </span>
              <span className="text-[#8B949E] text-[11px]">Comparing</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-pink-400 border border-pink-500 flex items-center justify-center text-[8px] font-bold text-black">
                →
              </span>
              <span className="text-[#8B949E] text-[11px]">Shifted Right</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400/10 border border-dashed border-cyan-400 flex items-center justify-center text-[8px] font-bold text-cyan-400">
                ◌
              </span>
              <span className="text-[#8B949E] text-[11px]">Logical Hole</span>
            </div>
          </div>
        ) : mergeMeta ? (
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#1C2128] border border-[#30363D] inline-block" />
              <span className="text-[#8B949E] text-[11px]">Inactive</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-500 border border-indigo-400 flex items-center justify-center text-[8px] font-bold text-white">
                ●
              </span>
              <span className="text-[#8B949E] text-[11px]">Active Subarray</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-400 border border-indigo-500 flex items-center justify-center text-[8px] font-bold text-black">
                ⧉
              </span>
              <span className="text-[#8B949E] text-[11px]">Copied to L/R</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-500 flex items-center justify-center text-[8px] font-bold text-black">
                ?
              </span>
              <span className="text-[#8B949E] text-[11px]">Target arr[k]</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400 border border-cyan-500 flex items-center justify-center text-[8px] font-bold text-black">
                ↓
              </span>
              <span className="text-[#8B949E] text-[11px]">Write-Back</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-500 flex items-center justify-center text-[8px] font-bold text-black">
                ✓
              </span>
              <span className="text-[#8B949E] text-[11px]">Sorted</span>
            </div>
          </div>
        ) : isHoarePartition ? (
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#1C2128] border border-[#30363D] inline-block opacity-60" />
              <span className="text-[#8B949E] text-[11px]">Outside Range</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400 border border-cyan-500 flex items-center justify-center text-[8px] font-bold text-black">
                {partitionMeta.order === 'desc' ? '≥' : '≤'}
              </span>
              <span className="text-[#8B949E] text-[11px]">
                Est. Left ({partitionMeta.order === 'desc' ? '≥' : '≤'} piv)
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-400 border border-indigo-500 flex items-center justify-center text-[8px] font-bold text-black">
                {partitionMeta.order === 'desc' ? '≤' : '≥'}
              </span>
              <span className="text-[#8B949E] text-[11px]">
                Est. Right ({partitionMeta.order === 'desc' ? '≤' : '≥'} piv)
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#2D333B] border border-indigo-500 flex items-center justify-center text-[8px] font-bold text-white">
                ●
              </span>
              <span className="text-[#8B949E] text-[11px]">Unclassified</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-500 flex items-center justify-center text-[8px] font-bold text-black">
                ?
              </span>
              <span className="text-[#8B949E] text-[11px]">Comparing</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-pink-400 border border-pink-500 flex items-center justify-center text-[8px] font-bold text-black">
                ⇄
              </span>
              <span className="text-[#8B949E] text-[11px]">Swap (i &lt; j)</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-500 flex items-center justify-center text-[8px] font-bold text-black">
                ✓
              </span>
              <span className="text-[#8B949E] text-[11px]">Sorted</span>
            </div>
          </div>
        ) : partitionMeta ? (
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#1C2128] border border-[#30363D] inline-block opacity-60" />
              <span className="text-[#8B949E] text-[11px]">Outside Range</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400 border border-cyan-500 flex items-center justify-center text-[8px] font-bold text-black">
                {partitionMeta.order === 'desc' ? '≥' : '≤'}
              </span>
              <span className="text-[#8B949E] text-[11px]">
                {partitionMeta.order === 'desc' ? '≥ Pivot' : '≤ Pivot'} [low..i]
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-400 border border-indigo-500 flex items-center justify-center text-[8px] font-bold text-black">
                {partitionMeta.order === 'desc' ? '<' : '>'}
              </span>
              <span className="text-[#8B949E] text-[11px]">
                {partitionMeta.order === 'desc' ? '< Pivot' : '> Pivot'} [i+1..j-1]
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-500 flex items-center justify-center text-[8px] font-bold text-black">
                ?
              </span>
              <span className="text-[#8B949E] text-[11px]">Comparing (j)</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-purple-400 border border-purple-500 flex items-center justify-center text-[8px] font-bold text-black">
                ◆
              </span>
              <span className="text-[#8B949E] text-[11px]">Active Pivot</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-pink-400 border border-pink-500 flex items-center justify-center text-[8px] font-bold text-black">
                ⇄
              </span>
              <span className="text-[#8B949E] text-[11px]">Swap / ⟲ Self-Swap</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-500 flex items-center justify-center text-[8px] font-bold text-black">
                ✓
              </span>
              <span className="text-[#8B949E] text-[11px]">Finalized Pivot / Sorted</span>
            </div>
          </div>
        ) : searchMeta ? (
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-blue-500/25 border border-blue-400 flex items-center justify-center text-[8px] font-bold text-blue-300">
                ●
              </span>
              <span className="text-[#8B949E] text-[11px]">Active Search Range</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-500 flex items-center justify-center text-[8px] font-bold text-black">
                ?
              </span>
              <span className="text-[#8B949E] text-[11px]">Current Probe</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-purple-400 border border-purple-500 flex items-center justify-center text-[8px] font-bold text-black">
                ★
              </span>
              <span className="text-[#8B949E] text-[11px]">Candidate Match</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-500 flex items-center justify-center text-[8px] font-bold text-black">
                ✓
              </span>
              <span className="text-[#8B949E] text-[11px]">Confirmed Result</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#0D1117] border border-[#30363D] opacity-50 flex items-center justify-center text-[8px] font-bold text-[#8B949E]">
                ×
              </span>
              <span className="text-[#8B949E] text-[11px]">Eliminated</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-[#1C2128] border border-[#30363D] inline-block" />
              <span className="text-[#8B949E] text-[11px]">Unsorted</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-500 border border-indigo-400 flex items-center justify-center text-[8px] font-bold text-white">
                ●
              </span>
              <span className="text-[#8B949E] text-[11px]">Inspected / Slot</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-cyan-400 border border-cyan-500 flex items-center justify-center text-[8px] font-bold text-black">
                ★
              </span>
              <span className="text-[#8B949E] text-[11px]">Candidate (Min/Max)</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-amber-400 border border-amber-500 flex items-center justify-center text-[8px] font-bold text-black">
                ?
              </span>
              <span className="text-[#8B949E] text-[11px]">Comparing</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-pink-400 border border-pink-500 flex items-center justify-center text-[8px] font-bold text-black">
                ⇄
              </span>
              <span className="text-[#8B949E] text-[11px]">Swap / Modify</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-emerald-400 border border-emerald-500 flex items-center justify-center text-[8px] font-bold text-black">
                ✓
              </span>
              <span className="text-[#8B949E] text-[11px]">Finalized</span>
            </div>
          </div>
        )}

        <div className="flex items-center space-x-3">
          {showViewToggle && !controlledDisplayMode && (
            <div
              className="inline-flex rounded-md border border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] p-0.5 text-[10px] font-mono"
              role="group"
              aria-label="Array presentation mode"
            >
              <button
                type="button"
                onClick={() => setLocalDisplayMode('bars')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  viewMode === 'bars'
                    ? 'bg-indigo-500/20 text-indigo-300 light:text-indigo-700 font-semibold'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
                }`}
              >
                Bars
              </button>
              <button
                type="button"
                onClick={() => setLocalDisplayMode('cells')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  viewMode === 'cells'
                    ? 'bg-indigo-500/20 text-indigo-300 light:text-indigo-700 font-semibold'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
                }`}
              >
                Cells
              </button>
            </div>
          )}
          <div className="text-[10px] text-[#8B949E] font-mono">
            Size: {array.length} | Range: [{minVal}, {maxVal}]
          </div>
        </div>
      </div>
    </div>
  );
});
