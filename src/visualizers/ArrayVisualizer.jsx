import { useMemo } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { AlertCircle } from 'lucide-react';

/**
 * Reusable SVG Array Visualizer Component.
 * Supports positive, zero, and negative values, dynamic scaling, accessible state indicators, and legend.
 */
export function ArrayVisualizer({
  state = [],
  activeIds = [],
  comparisonIds = [],
  modifiedIds = [],
  finalizedIds = [],
  candidateIds = [],
}) {
  const { settings } = useSettings();
  const showLabels = settings.showLabels !== false;
  const showIndices = settings.showIndices !== false;

  const array = useMemo(() => (Array.isArray(state) ? state : []), [state]);

  // Determine scaling bounds
  const { minVal, maxVal, maxAbs, zeroRatio } = useMemo(() => {
    if (array.length === 0) {
      return { minVal: 0, maxVal: 0, maxAbs: 1, zeroRatio: 0.5 };
    }
    const min = Math.min(0, ...array);
    const max = Math.max(0, ...array);
    const abs = Math.max(1, Math.abs(min), Math.abs(max));
    const range = (max - min) || 1;
    const zeroYRatio = max / range; // 0 position relative to top (1.0 = at bottom, 0.5 = middle)
    return { minVal: min, maxVal: max, maxAbs: abs, zeroRatio: zeroYRatio };
  }, [array]);

  // Canvas Dimensions
  const svgWidth = 800;
  const svgHeight = 360;
  const paddingX = 40;
  const paddingTop = 40;
  const paddingBottom = 50;
  const plotHeight = svgHeight - paddingTop - paddingBottom;
  const plotWidth = svgWidth - paddingX * 2;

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
  const barWidth = Math.max(14, Math.min(60, availableWidthPerBar * 0.75));
  const barGap = availableWidthPerBar - barWidth;

  return (
    <div className="w-full bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs flex flex-col">
      {/* SVG Canvas */}
      <div className="relative w-full overflow-x-auto py-2 flex justify-center items-center">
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

          {/* Render Bars */}
          {array.map((val, idx) => {
            const x = paddingX + idx * availableWidthPerBar + barGap / 2;
            const isComparison = comparisonIds.includes(idx);
            const isModified = modifiedIds.includes(idx);
            const isActive = activeIds.includes(idx);
            const isFinalized = finalizedIds.includes(idx);
            const isCandidate = candidateIds.includes(idx);

            // Calculate height relative to zero baseline
            let barH = 0;
            let barY = zeroY;

            if (val > 0) {
              barH = (val / maxAbs) * (zeroY - paddingTop);
              barY = zeroY - barH;
            } else if (val < 0) {
              barH = (Math.abs(val) / maxAbs) * (paddingTop + plotHeight - zeroY);
              barY = zeroY;
            } else {
              // Value is 0: render small sliver
              barH = 3;
              barY = zeroY - 1.5;
            }

            // Determine styling & accessible badge
            let fillColor = '#1C2128'; // dark surface default
            let strokeColor = '#30363D';
            let strokeWidth = '1.5';
            let strokeDash = 'none';
            let accessibilityBadge = null;

            if (isFinalized) {
              fillColor = '#34D399'; // Success green
              strokeColor = '#10B981';
              accessibilityBadge = '✓';
            } else if (isModified) {
              fillColor = '#F472B6'; // Swap pink
              strokeColor = '#EC4899';
              strokeDash = '2 2';
              accessibilityBadge = '⇄';
            } else if (isCandidate) {
              fillColor = '#22D3EE'; // Candidate cyan
              strokeColor = '#06B6D4';
              accessibilityBadge = '★';
            } else if (isComparison) {
              fillColor = '#FBBF24'; // Comparison amber
              strokeColor = '#D97706';
              accessibilityBadge = '?';
            } else if (isActive) {
              fillColor = '#818CF8'; // Active indigo
              strokeColor = '#6366F1';
              accessibilityBadge = '●';
            }

            return (
              <g key={`bar-${idx}`} className="transition-all duration-300">
                {/* Bar Rectangle */}
                <rect
                  x={x}
                  y={barY}
                  width={barWidth}
                  height={Math.max(3, barH)}
                  rx="4"
                  ry="4"
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDash}
                  className="transition-all duration-300 hover:opacity-90"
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

                {/* Array Index Label */}
                {showIndices && (
                  <g>
                    <text
                      x={x + barWidth / 2}
                      y={svgHeight - 14}
                      textAnchor="middle"
                      className="text-[10px] font-mono fill-[#8B949E]"
                    >
                      [{idx}]
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Accessible Legend */}
      <div className="border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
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

        <div className="text-[10px] text-[#8B949E] font-mono">
          Size: {array.length} | Range: [{minVal}, {maxVal}]
        </div>
      </div>
    </div>
  );
}
