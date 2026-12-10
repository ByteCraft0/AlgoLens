import { memo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ShieldCheck,
  Scale,
  GitCompare,
  Layers,
  Code,
  AlertTriangle,
  Lightbulb,
  FileText,
} from 'lucide-react';

export const EducationalDetailsPanel = memo(function EducationalDetailsPanel({ educationalDetails, complexity, name }) {
  const [isOpen, setIsOpen] = useState(true);

  if (!educationalDetails) return null;

  const {
    definition = '',
    coreIntuition = '',
    inputRequirements = '',
    howItWorks = [],
    properties = [],
    comparisonWithOthers = '',
    invariant = '',
    stability = null,
    pseudocode = '',
    dryRunTable = null,
    advantages = [],
    limitations = [],
    commonMistakes = [],
    useCases = [],
    relatedAlgorithms = [],
  } = educationalDetails;

  return (
    <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs">
      {/* Header with Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-5 py-3.5 flex items-center justify-between bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F6F8FA] transition-colors border-b border-[#30363D]/40 text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center space-x-2.5">
          <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Educational Analysis & Concept Deep Dive: {name}
          </h2>
        </div>
        <div className="flex items-center space-x-2 text-[#8B949E]">
          <span className="text-[11px] font-mono hidden sm:inline-block">
            {isOpen ? 'Collapse Section' : 'Expand Section'}
          </span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Expandable Body */}
      {isOpen && (
        <div className="p-5 space-y-6 text-xs text-[#8B949E] leading-relaxed">
          {/* Definition */}
          {definition && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                <span>Algorithm Definition & Core Principle</span>
              </h3>
              <p className="pl-3.5 max-w-4xl text-xs text-[#8B949E] dark:text-[#8B949E] light:text-[#57606A]">
                {definition}
              </p>
            </div>
          )}

          {/* Core Intuition & Input Requirements */}
          {(coreIntuition || inputRequirements) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {coreIntuition && (
                <div className="p-3 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-1">
                  <div className="text-[11px] font-semibold text-cyan-400">Core Intuition</div>
                  <p className="text-[11px] text-[#8B949E] leading-relaxed">{coreIntuition}</p>
                </div>
              )}
              {inputRequirements && (
                <div className="p-3 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-1">
                  <div className="text-[11px] font-semibold text-amber-400">Input Requirements</div>
                  <p className="text-[11px] text-[#8B949E] leading-relaxed">{inputRequirements}</p>
                </div>
              )}
            </div>
          )}

          {/* Step-by-Step How It Works Walkthrough */}
          {howItWorks.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Step-by-Step Execution Mechanics</span>
              </h3>
              <ol className="pl-4 space-y-1.5 list-decimal text-xs text-[#8B949E]">
                {howItWorks.map((step, idx) => (
                  <li key={idx} className="pl-1">
                    <span className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Key Properties Grid */}
          {properties.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Algorithm Properties & Invariants</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {properties.map((prop, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] space-y-1"
                  >
                    <div className="flex items-center space-x-1.5 text-xs font-semibold text-indigo-400">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{prop.name}</span>
                    </div>
                    <p className="text-[11px] text-[#8B949E] leading-relaxed">
                      {prop.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Theoretical Complexity Summary */}
          {complexity && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                <Scale className="w-3.5 h-3.5 text-amber-400" />
                <span>Asymptotic Analysis Summary</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
                  <div className="text-[10px] text-[#8B949E]">Best Time (Ω)</div>
                  <div className="font-mono font-bold text-emerald-400 text-sm mt-0.5">
                    {complexity.time?.best || 'O(n)'}
                  </div>
                  <div className="text-[9px] text-[#8B949E] mt-0.5">
                    {complexity.time?.bestNote || 'Pre-sorted input'}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
                  <div className="text-[10px] text-[#8B949E]">Average Time (Θ)</div>
                  <div className="font-mono font-bold text-amber-400 text-sm mt-0.5">
                    {complexity.time?.average || 'O(n²)'}
                  </div>
                  <div className="text-[9px] text-[#8B949E] mt-0.5">
                    {complexity.time?.averageNote || 'Random distribution'}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
                  <div className="text-[10px] text-[#8B949E]">Worst Time (O)</div>
                  <div className="font-mono font-bold text-rose-400 text-sm mt-0.5">
                    {complexity.time?.worst || 'O(n²)'}
                  </div>
                  <div className="text-[9px] text-[#8B949E] mt-0.5">
                    {complexity.time?.worstNote || 'Reverse sorted'}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D]">
                  <div className="text-[10px] text-[#8B949E]">Auxiliary Space</div>
                  <div className="font-mono font-bold text-cyan-400 text-sm mt-0.5">
                    {complexity.space?.auxiliary || 'O(1)'}
                  </div>
                  <div className="text-[9px] text-[#8B949E] mt-0.5">
                    {complexity.space?.auxiliaryNote || 'In-place swapping'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Algorithm Invariants & Stability */}
          {(invariant || stability) && (
            <div className={`grid grid-cols-1 ${invariant && stability ? 'lg:grid-cols-2' : ''} gap-3`}>
              {invariant && (
                <div className="p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-xs space-y-1.5">
                  <div className="flex items-center space-x-1.5 font-semibold text-emerald-400">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Loop Invariant & Mathematical Proof</span>
                  </div>
                  <p className="max-w-4xl text-[11px] text-[#8B949E] leading-relaxed">
                    {invariant}
                  </p>
                </div>
              )}

              {stability && (
                <div
                  className={`p-3.5 rounded-lg text-xs space-y-2 border ${
                    stability.isStable
                      ? 'bg-emerald-500/5 border-emerald-500/20'
                      : 'bg-amber-500/5 border-amber-500/20'
                  }`}
                >
                  <div
                    className={`flex items-center space-x-1.5 font-semibold ${
                      stability.isStable ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {stability.isStable ? (
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>Algorithm Stability: {stability.isStable ? 'Stable' : 'Not Stable'}</span>
                  </div>
                  <p className="max-w-4xl text-[11px] text-[#8B949E] leading-relaxed">
                    {stability.explanation}
                  </p>
                  {stability.counterexample && (
                    <div className="p-2 rounded bg-[#0D1117] border border-[#30363D] font-mono text-[11px] text-[#E6EDF3]">
                      <strong>Demonstration:</strong> {stability.counterexample}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Educational Pseudocode */}
          {pseudocode && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                <Code className="w-3.5 h-3.5 text-indigo-400" />
                <span>Standard Educational Pseudocode</span>
              </h3>
              <pre className="p-3 rounded-lg bg-[#0D1117] border border-[#30363D] font-mono text-xs text-[#E6EDF3] overflow-x-auto leading-relaxed">
                {pseudocode}
              </pre>
            </div>
          )}

          {/* Dry Run Walkthrough Table */}
          {dryRunTable && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                <span>Dry-Run Execution Trace ({dryRunTable.title || 'Step-by-Step'})</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono border-collapse border border-[#30363D]">
                  <thead>
                    <tr className="bg-[#1C2128] text-[#8B949E]">
                      {(dryRunTable.headers || []).map((h, i) => (
                        <th key={i} className="p-2 border border-[#30363D] font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(dryRunTable.rows || []).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[#161B22] border-t border-[#30363D]">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-2 border border-[#30363D] text-[#E6EDF3]">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Advantages & Limitations */}
          {(advantages.length > 0 || limitations.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {advantages.length > 0 && (
                <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
                  <div className="flex items-center space-x-1.5 font-semibold text-xs text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Advantages</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#8B949E]">
                    {advantages.map((adv, idx) => (
                      <li key={idx}>{adv}</li>
                    ))}
                  </ul>
                </div>
              )}
              {limitations.length > 0 && (
                <div className="p-3 rounded-lg bg-rose-500/5 border border-rose-500/20 space-y-1.5">
                  <div className="flex items-center space-x-1.5 font-semibold text-xs text-rose-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Limitations</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#8B949E]">
                    {limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Appropriate Use Cases */}
          {useCases.length > 0 && (
            <div className="p-3.5 rounded-lg bg-indigo-500/5 border border-indigo-500/20 text-xs space-y-1.5">
              <div className="flex items-center space-x-1.5 font-semibold text-indigo-400">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>When to Use ({name})</span>
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#8B949E]">
                {useCases.map((uc, idx) => (
                  <li key={idx}>{uc}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Common Mistakes & Related Algorithms */}
          {(commonMistakes.length > 0 || relatedAlgorithms.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {commonMistakes.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 space-y-1.5">
                  <div className="flex items-center space-x-1.5 font-semibold text-xs text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Common Mistakes</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#8B949E]">
                    {commonMistakes.map((cm, idx) => (
                      <li key={idx}>{cm}</li>
                    ))}
                  </ul>
                </div>
              )}
              {relatedAlgorithms.length > 0 && (
                <div className="p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/20 space-y-1.5">
                  <div className="flex items-center space-x-1.5 font-semibold text-xs text-cyan-400">
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>Related Algorithms</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#8B949E]">
                    {relatedAlgorithms.map((ra, idx) => (
                      <li key={idx}>{ra}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Comparison With Advanced Algorithms */}
          {comparisonWithOthers && (
            <div className="p-3.5 rounded-lg bg-indigo-500/5 border border-indigo-500/20 text-xs space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                <GitCompare className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Curriculum Context & Trade-Offs</span>
              </div>
              <p className="max-w-4xl text-[11px] text-[#8B949E] leading-relaxed">
                {comparisonWithOthers}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
