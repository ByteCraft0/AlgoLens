import { memo } from 'react';

const surface =
  'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
const muted = 'text-[#8B949E] light:text-[#656D76]';

function CharCell({ ch, index, highlight = 'default', badge = null }) {
  const styles = {
    default: 'border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] light:bg-[#F6F8FA] text-[#E6EDF3] light:text-[#1F2328]',
    active: 'border-indigo-500 bg-indigo-500/20 text-indigo-300 light:text-indigo-800',
    matched: 'border-emerald-500 bg-emerald-500/20 text-emerald-300 light:text-emerald-800',
    mismatch: 'border-rose-500 bg-rose-500/20 text-rose-300 light:text-rose-800',
    zbox: 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300 light:text-cyan-800',
    best: 'border-amber-500 bg-amber-500/20 text-amber-300 light:text-amber-800',
  };

  return (
    <div className="flex flex-col items-center gap-1 min-w-9">
      <span className={`text-[10px] font-mono ${muted}`}>{index}</span>
      <div
        className={`w-9 h-9 rounded-lg border flex items-center justify-center font-mono text-sm font-bold transition-all duration-200 ${
          highlight === 'active' || highlight === 'matched' || highlight === 'mismatch'
            ? 'algolens-node-pulse'
            : ''
        } ${styles[highlight] || styles.default}`}
      >
        {ch === ' ' ? '␣' : ch}
      </div>
      {badge && (
        <span className="text-[9px] font-mono px-1 rounded bg-indigo-500/15 text-indigo-300 light:text-indigo-700">
          {badge}
        </span>
      )}
    </div>
  );
}

function PatternAlignmentView({ panel }) {
  const text =
    typeof panel.text === 'string'
      ? panel.text
      : '';

  const pattern =
    typeof panel.pattern === 'string'
      ? panel.pattern
      : '';

  const alignment = Number.isFinite(panel.alignment)
    ? Math.max(
        0,
        Math.min(
          text.length,
          Math.trunc(panel.alignment)
        )
      )
    : 0;
  const textChars = text.split('');
  const patternChars = pattern.split('');

  return (
    <div className="space-y-4 overflow-x-auto">
      <div className="space-y-1">
        <div className={`text-xs font-mono ${muted}`}>Text (n = {text.length})</div>
        <div className="flex gap-1.5 pb-1">
          {textChars.length === 0 ? (
            <span className={`text-xs italic ${muted}`}>Empty text</span>
          ) : (
            textChars.map((ch, idx) => {
              let hl = 'default';
              let badge = null;
              if (idx === panel.textIdx) {
                hl = panel.lastOperation === 'mismatch' || panel.equal === false ? 'mismatch' : 'active';
                badge = panel.equal === false ? '≠' : panel.equal === true ? '=' : 'i';
              } else if (
                typeof panel.matchedPrefix === 'number' &&
                idx >= alignment &&
                idx < alignment + panel.matchedPrefix
              ) {
                hl = 'matched';
              } else if (Array.isArray(panel.matches) && panel.matches.includes(idx)) {
                hl = 'best';
                badge = 'M';
              }
              return <CharCell key={idx} ch={ch} index={idx} highlight={hl} badge={badge} />;
            })
          )}
        </div>
      </div>

      {patternChars.length > 0 && (
        <div className="space-y-1">
          <div className={`text-xs font-mono ${muted}`}>
            Pattern (m = {pattern.length}) · Alignment s = {alignment}
            {panel.shiftReason ? ` · ${panel.shiftReason}` : ''}
          </div>
          <div className="flex gap-1.5 pb-1">
            {Array.from({ length: Math.max(0, alignment) }).map((_, padIdx) => (
              <div key={`pad-${padIdx}`} className="min-w-9 h-9" />
            ))}
            {patternChars.map((ch, idx) => {
              let hl = 'default';
              if (idx === panel.patternIdx) {
                hl = panel.lastOperation === 'mismatch' || panel.equal === false ? 'mismatch' : 'active';
              } else if (typeof panel.matchedPrefix === 'number' && idx < panel.matchedPrefix) {
                hl = 'matched';
              }
              return <CharCell key={idx} ch={ch} index={idx} highlight={hl} />;
            })}
          </div>
        </div>
      )}

      {Array.isArray(panel.matches) && (
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className={muted}>Discovered match positions:</span>
          {panel.matches.length === 0 ? (
            <span className={muted}>None yet</span>
          ) : (
            panel.matches.map((pos) => (
              <span
                key={pos}
                className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 light:text-emerald-700 border border-emerald-500/30"
              >
                {pos}
              </span>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function PrefixAndZView({ panel }) {
  return (
    <div className="space-y-4">
      <PatternAlignmentView panel={panel} />

      {Array.isArray(panel.lps) && (
        <div className={`${surface} p-3 space-y-2`}>
          <div className="text-xs font-semibold uppercase tracking-wide">
            LPS Prefix Table {typeof panel.lpsIndex === 'number' ? `(index ${panel.lpsIndex})` : ''}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {panel.lps.map((val, idx) => (
              <div
                key={idx}
                className={`min-w-10 rounded border p-1.5 text-center font-mono text-xs ${
                  idx === panel.lpsIndex
                    ? 'border-indigo-500 bg-indigo-500/20'
                    : 'border-[#30363D] light:border-[#D0D7DE]'
                }`}
              >
                <div className={`text-[10px] ${muted}`}>[{idx}] {(panel.pattern || '')[idx]}</div>
                <div className="font-bold">{val}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {Array.isArray(panel.z) && (
        <div className={`${surface} p-3 space-y-2 overflow-x-auto`}>
          <div className="text-xs font-semibold uppercase tracking-wide">
            Combined Sequence &amp; Z-Array · Active Z-Box [{panel.zLeft ?? 0}, {panel.zRight ?? 0}]
          </div>
          <div className="flex gap-1.5 pb-1">
            {(Array.isArray(panel.displayTokens)
              ? panel.displayTokens
              : []
            ).map((tok, idx) => {
              const inZBox =
                typeof panel.zLeft === 'number' &&
                typeof panel.zRight === 'number' &&
                panel.zRight > 0 &&
                idx >= panel.zLeft &&
                idx <= panel.zRight;
              return (
                <div
                  key={idx}
                  className={`min-w-10 rounded border p-1.5 text-center font-mono text-xs ${
                    idx === panel.zIndex
                      ? 'border-indigo-500 bg-indigo-500/20'
                      : inZBox
                        ? 'border-cyan-500/60 bg-cyan-500/15'
                        : 'border-[#30363D] light:border-[#D0D7DE]'
                  }`}
                >
                  <div className={`text-[10px] ${muted}`}>{idx}</div>
                  <div className="font-bold">{tok === ' ' ? '␣' : tok}</div>
                  <div className="text-[11px] text-emerald-400 light:text-emerald-700">{panel.z[idx]}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function RollingHashView({ panel }) {
  const hashEqual = Boolean(panel.hashMatch);
  return (
    <div className="space-y-4">
      <PatternAlignmentView panel={panel} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Pattern Hash (mod {panel.mod ?? 101})</div>
          <div className="font-mono text-lg font-bold text-indigo-400 light:text-indigo-700">
            {panel.patternHash ?? '—'}
          </div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Current Window Hash</div>
          <div className="font-mono text-lg font-bold text-cyan-400 light:text-cyan-700">
            {panel.windowHash ?? '—'}
          </div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Rolling Transition</div>
          <div className="font-mono text-xs mt-1">
            Out: <span className="text-rose-400">{panel.outgoingChar ?? '—'}</span> · In:{' '}
            <span className="text-emerald-400">{panel.incomingChar ?? '—'}</span>
          </div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Verification Status</div>
          <div className="font-mono text-xs font-semibold mt-1">
            {panel.lastOperation === 'collision-reject'
              ? 'Hash Collision Rejected (Mismatch)'
              : panel.lastOperation === 'match'
                ? 'Verified String Match'
                : hashEqual
                  ? 'Hash Match -> Verifying Chars'
                  : 'Hash Mismatch -> Skip'}
          </div>
        </div>
      </div>
    </div>
  );
}

function ShiftTablesView({ panel }) {
  return (
    <div className="space-y-4">
      <PatternAlignmentView panel={panel} />
      <div className="grid gap-3 md:grid-cols-2">
        {panel.badChar && (
          <div className={`${surface} p-3 space-y-2`}>
            <div className="text-xs font-semibold uppercase tracking-wide">Bad-Character Last Index</div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {Object.entries(panel.badChar).map(([ch, idx]) => (
                <span key={ch} className="px-2 py-1 rounded border border-[#30363D] light:border-[#D0D7DE]">
                  &apos;{ch}&apos; → {idx}
                </span>
              ))}
            </div>
          </div>
        )}
        {Array.isArray(panel.goodSuffix) && (
          <div className={`${surface} p-3 space-y-2`}>
            <div className="text-xs font-semibold uppercase tracking-wide">Good-Suffix Shift Table</div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {panel.goodSuffix.map((val, idx) => (
                <span key={idx} className="px-2 py-1 rounded border border-[#30363D] light:border-[#D0D7DE]">
                  [{idx}] → {val}
                </span>
              ))}
            </div>
          </div>
        )}
        {panel.shiftTable && (
          <div className={`${surface} p-3 space-y-2 md:col-span-2`}>
            <div className="text-xs font-semibold uppercase tracking-wide">Horspool Shift Table</div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {Object.entries(panel.shiftTable).map(([ch, val]) => (
                <span key={ch} className="px-2 py-1 rounded border border-[#30363D] light:border-[#D0D7DE]">
                  {ch === '*' ? 'Other' : `'${ch}'`} → {val}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      {(panel.bcShift !== undefined || panel.gsShift !== undefined || panel.selectedShift !== undefined) && (
        <div className={`${surface} p-3 text-xs font-mono flex flex-wrap gap-4`}>
          {panel.bcShift !== null && panel.bcShift !== undefined && <span>Bad-Character Shift: {panel.bcShift}</span>}
          {panel.gsShift !== undefined && <span>Good-Suffix Shift: {panel.gsShift}</span>}
          {panel.selectedShift !== undefined && (
            <span className="text-indigo-400 light:text-indigo-700 font-semibold">
              Selected Shift: {panel.selectedShift}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function FiniteAutomatonView({ panel }) {
  const chars = panel.dfaChars || [];
  const table = panel.dfaTable || [];
  return (
    <div className="space-y-4">
      <PatternAlignmentView panel={panel} />
      <div className="grid gap-3 sm:grid-cols-4">
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Previous State</div>
          <div className="font-mono text-lg font-bold">{panel.prevState ?? 0}</div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Incoming Char</div>
          <div className="font-mono text-lg font-bold">{panel.incomingChar ?? '—'}</div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Current State</div>
          <div className="font-mono text-lg font-bold text-indigo-400 light:text-indigo-700">
            {panel.currentState ?? 0}
          </div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={`text-xs ${muted}`}>Accepting State</div>
          <div className="font-mono text-lg font-bold text-emerald-400 light:text-emerald-700">
            {panel.acceptingState ?? 0} {panel.isAccepting ? '(ACCEPT)' : ''}
          </div>
        </div>
      </div>

      {table.length > 0 && (
        <div className={`${surface} p-3 overflow-x-auto`}>
          <div className="text-xs font-semibold uppercase tracking-wide mb-2">
            DFA Transition Table (Pattern Alphabet)
          </div>
          <table className="w-full text-xs font-mono text-left border-collapse">
            <thead>
              <tr className="border-b border-[#30363D] light:border-[#D0D7DE]">
                <th className="py-1 px-2">State</th>
                {chars.map((ch) => (
                  <th key={ch} className="py-1 px-2">&apos;{ch}&apos;</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((row, stateIdx) => (
                <tr
                  key={stateIdx}
                  className={`border-b border-[#30363D]/40 ${
                    stateIdx === panel.currentState ? 'bg-indigo-500/15 font-bold' : ''
                  }`}
                >
                  <td className="py-1 px-2">
                    q{stateIdx}{stateIdx === panel.acceptingState ? ' *' : ''}
                  </td>
                  {chars.map((ch) => (
                    <td key={ch} className="py-1 px-2">q{row[ch]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PalindromeView({ panel }) {
  const text = panel.text || '';
  const isManacher = Array.isArray(panel.transformedTokens);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1">
        {text.split('').map((ch, idx) => {
          const inBest =
            typeof panel.bestStart === 'number' &&
            typeof panel.bestEnd === 'number' &&
            idx >= panel.bestStart &&
            idx < panel.bestEnd;
          const inCurrent =
            typeof panel.left === 'number' &&
            typeof panel.right === 'number' &&
            idx >= panel.left &&
            idx <= panel.right;
          const hl = inCurrent ? 'active' : inBest ? 'best' : 'default';
          return <CharCell key={idx} ch={ch} index={idx} highlight={hl} />;
        })}
      </div>

      {isManacher && (
        <div className={`${surface} p-3 space-y-2 overflow-x-auto`}>
          <div className="text-xs font-semibold uppercase tracking-wide">
            Transformed Odd/Even Array &amp; Palindrome Radii (C={panel.center ?? 0}, R={panel.right ?? 0})
          </div>
          <div className="flex gap-1.5 pb-1">
            {panel.transformedTokens.map((tok, idx) => {
              const isCur = idx === panel.currentCenter;
              const isMirror = idx === panel.mirrorCenter;
              return (
                <div
                  key={idx}
                  className={`min-w-9 rounded border p-1 text-center font-mono text-xs ${
                    isCur
                      ? 'border-indigo-500 bg-indigo-500/20'
                      : isMirror
                        ? 'border-cyan-500 bg-cyan-500/20'
                        : 'border-[#30363D] light:border-[#D0D7DE]'
                  }`}
                >
                  <div className={`text-[10px] ${muted}`}>{idx}</div>
                  <div className="font-bold">{tok === ' ' ? '␣' : tok}</div>
                  <div className="text-[11px] text-emerald-400 light:text-emerald-700">
                    {panel.radius?.[idx] ?? 0}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
        <div className={`${surface} p-3`}>
          <div className={muted}>Current Center / Parity</div>
          <div className="font-bold mt-1">
            {isManacher
              ? `t[${panel.currentCenter ?? 0}] · Mirror: ${panel.mirrorCenter ?? '—'}`
              : `${panel.parity ?? 'odd'} (${panel.centerLeft ?? 0}, ${panel.centerRight ?? 0})`}
          </div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={muted}>Best Span [start, end)</div>
          <div className="font-bold mt-1">
            [{panel.bestStart ?? 0}, {panel.bestEnd ?? 0}) (len {panel.bestLen ?? 0})
          </div>
        </div>
        <div className={`${surface} p-3`}>
          <div className={muted}>Best Palindrome</div>
          <div className="font-bold text-amber-400 light:text-amber-700 mt-1">
            &quot;{panel.bestSubstring ?? text.slice(panel.bestStart ?? 0, panel.bestEnd ?? 0)}&quot;
          </div>
        </div>
      </div>
    </div>
  );
}

function PropertiesView({ panel, algorithmId }) {
  if (algorithmId === 'longest-common-prefix') {
    const strings = panel.strings || [];
    const prefixLen = panel.prefixLen ?? 0;
    return (
      <div className="space-y-3">
        <div className="text-xs font-mono">
          Candidate Prefix: <span className="font-bold text-emerald-400 light:text-emerald-700">&quot;{panel.candidate ?? ''}&quot;</span> (length {prefixLen})
        </div>
        <div className="space-y-1.5">
          {strings.map((s, idx) => (
            <div key={idx} className={`${surface} p-2.5 flex items-center gap-2 font-mono text-xs`}>
              <span className={muted}>[{idx}]</span>
              <span className="text-emerald-400 light:text-emerald-700 font-bold">{s.slice(0, prefixLen)}</span>
              <span>{s.slice(prefixLen)}</span>
              {idx === panel.activeStringIndex && (
                <span className="ml-auto px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300">Active</span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (algorithmId === 'run-length-encoding') {
    const text = panel.text || '';
    const runs = panel.runs || [];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {text.split('').map((ch, idx) => {
            const inRun =
              typeof panel.runStart === 'number' &&
              typeof panel.runEnd === 'number' &&
              idx >= panel.runStart &&
              idx < panel.runEnd;
            return <CharCell key={idx} ch={ch} index={idx} highlight={inRun ? 'active' : 'default'} />;
          })}
        </div>
        <div className={`${surface} p-3 space-y-2`}>
          <div className="text-xs font-semibold uppercase tracking-wide">Encoded Runs (char, count)</div>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {runs.length === 0 ? (
              <span className={muted}>Empty output</span>
            ) : (
              runs.map((r, idx) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10">
                  (&apos;{r.char === ' ' ? '␣' : r.char}&apos;, {r.count})
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (algorithmId === 'string-anagram-checking') {
    const counts = panel.counts || {};
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
          <div className={`${surface} p-3`}>First: &quot;{panel.first ?? ''}&quot;</div>
          <div className={`${surface} p-3`}>Second: &quot;{panel.second ?? ''}&quot;</div>
        </div>
        <div className={`${surface} p-3 space-y-2`}>
          <div className="text-xs font-semibold uppercase tracking-wide">Net Character Frequency Balance</div>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {Object.entries(counts).map(([ch, val]) => (
              <span
                key={ch}
                className={`px-2 py-1 rounded border ${
                  val === 0
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-amber-500/40 bg-amber-500/10'
                }`}
              >
                &apos;{ch === ' ' ? '␣' : ch}&apos;: {val}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (algorithmId === 'isomorphic-strings') {
    const forward = panel.forward || {};
    const reverse = panel.reverse || {};
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
          <div className={`${surface} p-3`}>
            <div className="font-semibold mb-1.5">Forward Map (S → T)</div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(forward).map(([k, v]) => (
                <span key={k} className="px-2 py-0.5 rounded border border-indigo-500/40 bg-indigo-500/10">
                  {k} → {v}
                </span>
              ))}
            </div>
          </div>
          <div className={`${surface} p-3`}>
            <div className="font-semibold mb-1.5">Reverse Map (T → S)</div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(reverse).map(([k, v]) => (
                <span key={k} className="px-2 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/10">
                  {k} → {v}
                </span>
              ))}
            </div>
          </div>
        </div>
        {panel.lastOperation === 'map-conflict' && (
          <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-300">
            Bijection conflict at index {panel.index}: &apos;{panel.charA}&apos; vs &apos;{panel.charB}&apos;
          </div>
        )}
      </div>
    );
  }

  // string-rotation & string-periodicity
  return (
    <div className="space-y-4 font-mono text-xs">
      {Array.isArray(panel.lps) && (
        <div className={`${surface} p-3 space-y-2`}>
          <div className="text-xs font-semibold uppercase tracking-wide">LPS Prefix Table</div>
          <div className="flex flex-wrap gap-1.5">
            {panel.lps.map((val, idx) => (
              <span key={idx} className="px-2 py-1 rounded border border-[#30363D] light:border-[#D0D7DE]">
                [{idx}]: {val}
              </span>
            ))}
          </div>
        </div>
      )}
      {panel.unit !== undefined && (
        <div className={`${surface} p-3 space-y-1`}>
          <div>Periodic: {panel.isPeriodic ? 'Yes' : 'No'}</div>
          <div>Minimal Period: {panel.period}</div>
          <div>Repetitions: {panel.repetitions}</div>
          <div>Unit: &quot;{panel.unit}&quot;</div>
        </div>
      )}
      {panel.first !== undefined && panel.second !== undefined && (
        <div className={`${surface} p-3 space-y-1`}>
          <div>First: &quot;{panel.first}&quot; · Second: &quot;{panel.second}&quot;</div>
          {panel.virtualIdx !== undefined && (
            <div>Virtual Index: {panel.virtualIdx} (mod index {panel.firstIdx}) vs Second[{panel.secondIdx}]</div>
          )}
        </div>
      )}
    </div>
  );
}

export const StringVisualizer = memo(function StringVisualizer({ frame }) {
  if (!frame) return null;
  const {
    panel: rawPanel,
    visualMode,
    algorithmId,
  } = frame.metadata || {};

  const panel =
    rawPanel &&
    typeof rawPanel === 'object' &&
    !Array.isArray(rawPanel)
      ? rawPanel
      : {};

  return (
    <section className={`${surface} p-4 sm:p-5 space-y-4`} data-testid="string-visualizer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-indigo-500/15 text-indigo-300 light:text-indigo-700 border border-indigo-500/30">
          Step {frame.stepIndex} · {frame.operationType}
        </span>
        <span className={`text-xs ${muted}`}>{frame.explanation}</span>
      </div>

      {visualMode === 'pattern' && <PatternAlignmentView panel={panel} />}
      {visualMode === 'prefix-z' && <PrefixAndZView panel={panel} />}
      {visualMode === 'rolling-hash' && <RollingHashView panel={panel} />}
      {visualMode === 'shift-table' && <ShiftTablesView panel={panel} />}
      {visualMode === 'finite-automaton' && <FiniteAutomatonView panel={panel} />}
      {visualMode === 'palindrome' && <PalindromeView panel={panel} />}
      {visualMode === 'properties' && <PropertiesView panel={panel} algorithmId={algorithmId} />}

      {panel.result !== undefined && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-mono">
          <strong>Final Result:</strong> {JSON.stringify(panel.result)}
        </div>
      )}
    </section>
  );
});
