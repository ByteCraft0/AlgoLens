import { useMemo } from 'react';
import { Droplets, Maximize2 } from 'lucide-react';

/**
 * ContainerVisualizer
 * Specialized geometric SVG visualization for Container With Most Water.
 * Renders all vertical bars, highlights boundaries L and R, fills enclosed rectangle
 * up to limiting height min(h[L], h[R]), and displays current vs best area.
 */
export function ContainerVisualizer({ state = [], twoPointerMeta = null }) {
  const heights = useMemo(() => (Array.isArray(state) ? state : []), [state]);
  const n = heights.length;
  const left = typeof twoPointerMeta?.left === 'number' ? twoPointerMeta.left : 0;
  const right = typeof twoPointerMeta?.right === 'number' ? twoPointerMeta.right : n - 1;
  const maxArea = twoPointerMeta?.maxArea ?? 0;
  const currentArea = twoPointerMeta?.currentArea ?? 0;
  const bestPair = Array.isArray(twoPointerMeta?.bestPair) ? twoPointerMeta.bestPair : null;

  const maxHeight = useMemo(() => Math.max(1, ...heights), [heights]);
  const svgWidth = Math.max(520, n * 44 + 40);
  const svgHeight = 230;
  const baseLineY = 190;
  const maxBarPx = 140;
  const stepX = n > 0 ? (svgWidth - 40) / n : 40;
  const barW = Math.min(24, Math.max(10, stepX * 0.52));

  const validBounds = left >= 0 && right < n && left < right;
  const limH = validBounds ? Math.min(heights[left], heights[right]) : 0;
  const waterPx = (limH / maxHeight) * maxBarPx;
  const waterY = baseLineY - waterPx;
  const leftCenterX = 20 + left * stepX + stepX / 2;
  const rightCenterX = 20 + right * stepX + stepX / 2;

  return (
    <div
      data-testid="container-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-[#30363D]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <Droplets className="w-4 h-4 text-cyan-400" />
          <span>Container Geometry Enclosure</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            Current Area: {currentArea}
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1">
            <Maximize2 className="w-3 h-3" />
            Best: {maxArea}
            {bestPair ? ` @[${bestPair[0]}, ${bestPair[1]}]` : ''}
          </span>
        </div>
      </div>

      <div className="p-3 overflow-x-auto flex justify-center bg-[#0D1117]/60 dark:bg-[#0D1117]/60 light:bg-[#F6F8FA]">
        {n === 0 ? (
          <div className="py-10 text-xs text-[#8B949E]">Empty container height array.</div>
        ) : (
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full max-w-3xl h-auto select-none"
            aria-label="Container With Most Water Canvas"
          >
            {validBounds && limH > 0 && (
              <rect
                data-testid="container-water-rect"
                x={leftCenterX}
                y={waterY}
                width={Math.max(2, rightCenterX - leftCenterX)}
                height={waterPx}
                fill="#06B6D4"
                fillOpacity="0.22"
                stroke="#22D3EE"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            )}

            <line
              x1={16}
              y1={baseLineY}
              x2={svgWidth - 16}
              y2={baseLineY}
              stroke="#30363D"
              strokeWidth="1.5"
            />

            {heights.map((h, idx) => {
              const barH = Math.max(2, (h / maxHeight) * maxBarPx);
              const x = 20 + idx * stepX + (stepX - barW) / 2;
              const y = baseLineY - barH;
              const isLeft = idx === left;
              const isRight = idx === right;
              const isBest = bestPair && (idx === bestPair[0] || idx === bestPair[1]);

              let fill = '#30363D';
              let stroke = '#484F58';
              if (isLeft) {
                fill = '#6366F1';
                stroke = '#818CF8';
              } else if (isRight) {
                fill = '#F59E0B';
                stroke = '#FBBF24';
              } else if (isBest) {
                fill = '#10B981';
                stroke = '#34D399';
              }

              return (
                <g key={idx}>
                  <rect x={x} y={y} width={barW} height={barH} rx={2} fill={fill} stroke={stroke} strokeWidth="1.5" />
                  <text
                    x={x + barW / 2}
                    y={y - 5}
                    textAnchor="middle"
                    fill="#E6EDF3"
                    className="text-[10px] font-mono font-bold"
                  >
                    {h}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={baseLineY + 13}
                    textAnchor="middle"
                    fill="#8B949E"
                    className="text-[9px] font-mono"
                  >
                    [{idx}]
                  </text>
                  {(isLeft || isRight) && (
                    <text
                      x={x + barW / 2}
                      y={baseLineY + 26}
                      textAnchor="middle"
                      fill={isLeft ? '#818CF8' : '#FBBF24'}
                      className="text-[10px] font-mono font-bold"
                    >
                      {isLeft && isRight ? 'L/R' : isLeft ? 'L' : 'R'}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
