import { Grid, ArrowDown, ArrowLeft, CheckCircle2 } from 'lucide-react';

/**
 * MatrixVisualizer
 * Interactive 2D matrix grid for Sorted 2D Matrix Staircase Search.
 * Highlights active probe cell, eliminated rows/columns, movement direction, and confirmed target.
 */
export function MatrixVisualizer({ state = [], matrixMeta = null }) {
  const matrix = Array.isArray(state) ? state : [];
  const rows = matrix.length;
  const cols = rows > 0 && Array.isArray(matrix[0]) ? matrix[0].length : 0;

  if (rows === 0 || cols === 0) {
    return (
      <div
        data-testid="matrix-visualizer-empty"
        className="w-full h-64 flex flex-col items-center justify-center bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-6 text-center text-xs text-[#8B949E]"
      >
        <Grid className="w-8 h-8 mb-2 text-[#8B949E]" />
        <p>Matrix is empty ({rows}×{cols}). Apply or select a preset matrix to visualize Staircase Search.</p>
      </div>
    );
  }

  const activeRow = matrixMeta?.activeRow;
  const activeCol = matrixMeta?.activeCol;
  const eliminatedRows = new Set(matrixMeta?.eliminatedRows || []);
  const eliminatedCols = new Set(matrixMeta?.eliminatedCols || []);
  const foundCoord = matrixMeta?.foundCoord || null;
  const direction = matrixMeta?.direction || null;

  return (
    <div
      data-testid="matrix-visualizer"
      className="bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs"
    >
      <div className="px-4 py-2.5 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center space-x-2">
          <Grid className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            {rows}×{cols} Row &amp; Column Sorted Matrix
          </span>
        </div>

        <div className="flex items-center space-x-2 text-[11px]">
          {direction === 'left' && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 light:text-amber-800 border border-amber-500/30">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>col-- (Col Eliminated)</span>
            </span>
          )}
          {direction === 'down' && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 light:text-cyan-800 border border-cyan-500/30">
              <ArrowDown className="w-3.5 h-3.5" />
              <span>row++ (Row Eliminated)</span>
            </span>
          )}
          {direction === 'found' && foundCoord && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 light:text-emerald-800 border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Found ({foundCoord.row}, {foundCoord.col})
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="p-4 overflow-x-auto flex justify-center">
        <table className="border-collapse font-mono text-xs">
          <thead>
            <tr>
              <th className="p-1.5 text-[10px] text-[#8B949E]" />
              {Array.from({ length: cols }, (_, c) => (
                <th
                  key={`col-hdr-${c}`}
                  className={`p-1.5 text-[10px] text-center ${
                    eliminatedCols.has(c) ? 'text-[#8B949E]/40 line-through' : 'text-[#8B949E]'
                  }`}
                >
                  c={c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((rowArr, r) => (
              <tr key={`row-${r}`}>
                <th
                  className={`p-1.5 pr-2.5 text-[10px] text-right ${
                    eliminatedRows.has(r) ? 'text-[#8B949E]/40 line-through' : 'text-[#8B949E]'
                  }`}
                >
                  r={r}
                </th>
                {rowArr.map((val, c) => {
                  const isFound = foundCoord && foundCoord.row === r && foundCoord.col === c;
                  const isActive = activeRow === r && activeCol === c;
                  const isElim = eliminatedRows.has(r) || eliminatedCols.has(c);

                  let cellClass =
                    'bg-[#1C2128] dark:bg-[#1C2128] light:bg-white border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]';
                  if (isFound) {
                    cellClass =
                      'bg-emerald-500/25 light:bg-emerald-100 border-emerald-400 light:border-emerald-600 text-emerald-300 light:text-emerald-900 ring-2 ring-emerald-400/60 font-bold';
                  } else if (isActive) {
                    cellClass =
                      'bg-amber-400/25 light:bg-amber-100 border-amber-400 light:border-amber-600 text-amber-200 light:text-amber-900 ring-2 ring-amber-400/60 font-bold';
                  } else if (isElim) {
                    cellClass =
                      'bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#E1E4E8]/60 border-[#30363D]/40 light:border-[#D0D7DE] text-[#8B949E]/45 opacity-55';
                  } else {
                    cellClass =
                      'bg-blue-500/10 border-blue-500/35 text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]';
                  }

                  return (
                    <td key={`cell-${r}-${c}`} className="p-1">
                      <div
                        data-testid={`matrix-cell-${r}-${c}`}
                        className={`min-w-[44px] h-11 px-2 rounded-lg border flex flex-col items-center justify-center transition-colors ${cellClass}`}
                      >
                        <span>{val}</span>
                        {isFound ? (
                          <span className="text-[9px] leading-none text-emerald-300 light:text-emerald-800">✓</span>
                        ) : isActive ? (
                          <span className="text-[9px] leading-none text-amber-300 light:text-amber-800">?</span>
                        ) : isElim ? (
                          <span className="text-[9px] leading-none opacity-60">×</span>
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] px-4 py-2 flex flex-wrap items-center gap-4 text-[11px] text-[#8B949E]">
        <span className="inline-flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded-sm bg-blue-500/20 border border-blue-500/50 inline-block" />
          <span>Active Submatrix</span>
        </span>
        <span className="inline-flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-400 border border-amber-500 inline-block" />
          <span>Current Probe (?)</span>
        </span>
        <span className="inline-flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded-sm bg-emerald-400 border border-emerald-500 inline-block" />
          <span>Confirmed Match (✓)</span>
        </span>
        <span className="inline-flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#0D1117] light:bg-[#E1E4E8] border border-[#30363D] light:border-[#D0D7DE] opacity-55 inline-block" />
          <span>Eliminated Row/Col (×)</span>
        </span>
      </div>
    </div>
  );
}
