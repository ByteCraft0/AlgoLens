import { Network } from 'lucide-react';

/**
 * Reusable Sorting Network SVG Visualizer Component.
 * Renders horizontal element wires, sequential/parallel comparator stages, directional gates,
 * and stage boundary transitions for Bitonic Sort and Odd-Even Sort.
 */
export function SortingNetworkVisualizer({ sortingNetwork = null }) {
  if (!sortingNetwork || !Array.isArray(sortingNetwork.stages)) {
    return (
      <div
        data-testid="sorting-network-idle"
        className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl px-4 py-3 text-xs text-[#8B949E]"
      >
        Sorting network topology is inactive in this execution frame.
      </div>
    );
  }

  const wireCount = Math.max(2, Number(sortingNetwork.wireCount) || 4);
  const stages = sortingNetwork.stages || [];
  const executionMode = sortingNetwork.executionMode || 'grouped';
  const activeStageIndex =
    typeof sortingNetwork.activeStageIndex === 'number' ? sortingNetwork.activeStageIndex : -1;

  const paddingX = 48;
  const paddingY = 28;
  const stageSpacing = 96;
  const wireSpacing = 32;
  const svgWidth = Math.max(480, paddingX * 2 + Math.max(1, stages.length) * stageSpacing);
  const svgHeight = paddingY * 2 + (wireCount - 1) * wireSpacing;

  return (
    <div
      data-testid="sorting-network-visualizer"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs"
    >
      <div className="px-4 py-2.5 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <Network className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Comparator Network Stages ({stages.length})
          </h3>
        </div>
        <div className="flex items-center space-x-2 text-[10px] font-mono">
          <span className="px-2 py-0.5 rounded bg-[#0D1117] border border-[#30363D] text-[#8B949E]">
            Mode: {executionMode === 'grouped' ? 'Parallel Stage' : 'Sequential Gate'}
          </span>
          {activeStageIndex >= 0 && (
            <span className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              Active Stage: {activeStageIndex + 1}
            </span>
          )}
        </div>
      </div>

      <div className="p-3 bg-[#0D1117]/60 overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto min-w-[440px] select-none"
          aria-label="Sorting Network Comparator Diagram"
        >
          {/* Horizontal Wires */}
          {Array.from({ length: wireCount }).map((_, wIdx) => {
            const y = paddingY + wIdx * wireSpacing;
            return (
              <g key={`wire-${wIdx}`}>
                <line
                  x1={paddingX - 10}
                  y1={y}
                  x2={svgWidth - paddingX + 10}
                  y2={y}
                  stroke="#30363D"
                  strokeWidth="1.5"
                />
                <text
                  x={paddingX - 18}
                  y={y + 3}
                  textAnchor="end"
                  className="text-[10px] font-mono fill-[#8B949E]"
                >
                  [{wIdx}]
                </text>
              </g>
            );
          })}

          {/* Comparator Stages */}
          {stages.map((stage, sIdx) => {
            const stageX = paddingX + (sIdx + 0.5) * stageSpacing;
            const isStageActive = stage.stageIndex === activeStageIndex;
            const pairs = Array.isArray(stage.pairs) ? stage.pairs : [];

            return (
              <g key={`stage-${stage.stageIndex ?? sIdx}`} data-testid={`network-stage-${sIdx}`}>
                {isStageActive && (
                  <rect
                    x={stageX - stageSpacing * 0.36}
                    y={paddingY - 14}
                    width={stageSpacing * 0.72}
                    height={svgHeight - paddingY * 2 + 28}
                    rx="6"
                    fill="#6366F1"
                    fillOpacity="0.08"
                    stroke="#6366F1"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}

                <text
                  x={stageX}
                  y={14}
                  textAnchor="middle"
                  className={`text-[9px] font-mono ${isStageActive ? 'fill-indigo-300 font-bold' : 'fill-[#8B949E]'}`}
                >
                  {stage.label || `S${sIdx + 1}`}
                </text>

                {pairs.map((pair, pIdx) => {
                  // Slight horizontal sub-offset when stage contains overlapping wires cleanly
                  const offset = pairs.length > 1 ? ((pIdx % 3) - 1) * 10 : 0;
                  const x = stageX + offset;
                  const y1 = paddingY + pair.i * wireSpacing;
                  const y2 = paddingY + pair.j * wireSpacing;

                  let stroke = '#4B5563';
                  if (pair.status === 'swapped') stroke = '#F472B6';
                  else if (pair.status === 'comparing' || pair.status === 'active') stroke = '#FBBF24';
                  else if (pair.status === 'done') stroke = '#34D399';

                  return (
                    <g key={`pair-${sIdx}-${pair.i}-${pair.j}-${pIdx}`}>
                      <line x1={x} y1={y1} x2={x} y2={y2} stroke={stroke} strokeWidth="2.2" />
                      <circle cx={x} cy={y1} r="4" fill={stroke} />
                      <circle cx={x} cy={y2} r="4" fill={stroke} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
