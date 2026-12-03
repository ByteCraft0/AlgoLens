import { Sigma } from 'lucide-react';

/**
 * SearchFormulaPanel
 * Displays live algorithm-specific probing formulas with substituted step values.
 */
export function SearchFormulaPanel({ formula = null }) {
  if (!formula) return null;

  return (
    <div
      data-testid="search-formula-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3.5 shadow-xs space-y-2"
    >
      <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
        <Sigma className="w-4 h-4 text-purple-400" />
        <span>{formula.title || 'Probe Calculation'}</span>
      </div>

      <div className="p-2.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] font-mono text-xs space-y-1">
        <div className="text-indigo-400">{formula.expression}</div>
        <div className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] font-semibold">
          {formula.substituted}
        </div>
      </div>

      {formula.note && (
        <div className="text-[11px] text-[#8B949E] leading-relaxed">{formula.note}</div>
      )}
    </div>
  );
}
