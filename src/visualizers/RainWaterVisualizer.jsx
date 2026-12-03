import { useMemo } from 'react';
import { CloudRain } from 'lucide-react';

/**
 * RainWaterVisualizer
 * Renders elevation bars topped with column-by-column trapped rainwater fill,
 * running leftMax / rightMax markers, and L/R cursor labels.
 */
export function RainWaterVisualizer({ state = [], twoPointerMeta = null }) {
  const heights = useMemo(() => (Array.isArray(state) ? state : []), [state]);
  const waterLevels = useMemo(
    () => (Array.isArray(twoPointerMeta?.waterLevels) ? twoPointerMeta.waterLevels : []),
    [twoPointerMeta]
  );

  const n = heights.length;
  const left = typeof twoPointerMeta?.left === 'number' ? twoPointerMeta.left : null;
  const right = typeof twoPointerMeta?.right === 'number' ? twoPointerMeta.right : null;
  const leftMax = twoPointerMeta?.leftMax ?? 0;
  const rightMax = twoPointerMeta?.rightMax ?? 0;
  const totalWater = twoPointerMeta?.totalWater ?? 0;

  const maxPeak = useMemo(() => {
    let peak = 1;
    for (let i = 0; i < n; i++) {
      const h = Number(heights[i]) || 0;
      const w = Number(waterLevels[i]) || 0;
      if (h + w > peak) peak = h + w;
    }
    return peak;
  }, [heights, waterLevels, n]);

  const svgWidth = Math.max(520, n * 44 + 40);
  const svgHeight = 230;
  const baseLineY = 190;
  const maxPx = 140;
  const stepX = n > 0 ? (svgWidth - 40) / n : 40;
  const colW = Math.min(30, Math.max(14, stepX * 0.72));

  return (
    <div
      data-testid="rain-water-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden"
    >
      <div className="px-4 py-2.5 border-b border-[#30363D]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <CloudRain className="w-4 h-4 text-cyan-400" />
          <span>Elevation &amp; Trapped Rain Water Basin</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
            leftMax: {leftMax}
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
            rightMax: {rightMax}
          </span>
          <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold">
            Total Water: {totalWater}
          </span>
        </div>
      </div>

      <div className="p-3 overflow-x-auto flex justify-center bg-[#0D1117]/60 dark:bg-[#0D1117]/60 light:bg-[#F6F8FA]">
        {n === 0 ? (
          <div className="py-10 text-xs text-[#8B949E]">Empty elevation array.</div>
        ) : (
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full max-w-3xl h-auto select-none"
            aria-label="Trapping Rain Water Canvas"
          >
            <line
              x1={16}
              y1={baseLineY}
              x2={svgWidth - 16}
              y2={baseLineY}
              stroke="#30363D"
              strokeWidth="1.5"
            />
            {heights.map((h, idx) => {
              const barPx = (h / maxPeak) * maxPx;
              const waterVal = Number(waterLevels[idx]) || 0;
              const waterPx = (waterVal / maxPeak) * maxPx;
              const x = 20 + idx * stepX + (stepX - colW) / 2;
              const barY = baseLineY - barPx;
              const waterY = barY - waterPx;

              const isLeft = idx === left;
              const isRight = idx === right;

              return (
                <g key={idx}>
                  {waterVal > 0 && (
                    <rect
                      data-testid={`rain-water-col-${idx}`}
                      x={x}
                      y={waterY}
                      width={colW}
                      height={waterPx}
                      fill="#06B6D4"
                      fillOpacity="0.45"
                      stroke="#22D3EE"
                      strokeWidth="1"
                    />
                  )}
                  <rect
                    x={x}
                    y={barY}
                    width={colW}
                    height={Math.max(2, barPx)}
                    fill={isLeft ? '#6366F1' : isRight ? '#F59E0B' : '#484F58'}
                    stroke={isLeft ? '#818CF8' : isRight ? '#FBBF24' : '#6E7681'}
                    strokeWidth="1.2"
                  />
                  <text
                    x={x + colW / 2}
                    y={(waterVal > 0 ? waterY : barY) - 4}
                    textAnchor="middle"
                    fill={waterVal > 0 ? '#67E8F9' : '#E6EDF3'}
                    className="text-[9px] font-mono font-bold"
                  >
                    {waterVal > 0 ? `${h}+${waterVal}` : h}
                  </text>
                  <text
                    x={x + colW / 2}
                    y={baseLineY + 13}
                    textAnchor="middle"
                    fill="#8B949E"
                    className="text-[9px] font-mono"
                  >
                    [{idx}]
                  </text>
                  {(isLeft || isRight) && (
                    <text
                      x={x + colW / 2}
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
