import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, Info, ArrowRight } from 'lucide-react';
import { useMotionPreference } from '../hooks/useMotionPreference.js';

function factorial(n) {
  let acc = 1;
  for (let i = 2; i <= n; i += 1) {
    acc *= i;
    if (!Number.isFinite(acc) || acc > 1e15) return Infinity;
  }
  return acc;
}

const COMPLEXITY_CLASSES = [
  {
    id: 'constant',
    notation: 'O(1)',
    name: 'Constant Time',
    color: '#34D399',
    fn: () => 1,
    description: 'Operation count stays bounded by a constant regardless of input size n.',
    examples: 'Array index access, hash map lookup (average), stack push/pop.',
    links: [
      { label: 'Array Stack', to: '/workspace/data-structures/array-stack' },
      { label: 'Separate Chaining', to: '/workspace/hashing/hash-separate-chaining' },
    ],
  },
  {
    id: 'logarithmic',
    notation: 'O(log n)',
    name: 'Logarithmic Time',
    color: '#22D3EE',
    fn: (n) => Math.max(1, Math.log2(Math.max(1, n))),
    description: 'Input space is halved or partitioned at each iterative step.',
    examples: 'Binary Search, Lower/Upper Bound, Exponential/Ternary Search, AVL/Red-Black lookup.',
    links: [
      { label: 'Binary Search', to: '/workspace/searching/binary-search-iterative' },
      { label: 'AVL Insertion', to: '/workspace/trees/avl-tree-insertion' },
    ],
  },
  {
    id: 'linear',
    notation: 'O(n)',
    name: 'Linear Time',
    color: '#818CF8',
    fn: (n) => n,
    description: 'Operations scale directly in 1:1 proportion to input size n.',
    examples: 'Linear Search, KMP, Z-Algorithm, Two Pointers, Sliding Window, Counting Sort (for bounded k).',
    links: [
      { label: 'KMP Pattern Match', to: '/workspace/strings/knuth-morris-pratt' },
      { label: 'Trapping Rain Water', to: '/workspace/two-pointers/trapping-rain-water' },
    ],
  },
  {
    id: 'linearithmic',
    notation: 'O(n log n)',
    name: 'Linearithmic Time',
    color: '#FBBF24',
    fn: (n) => n * Math.max(1, Math.log2(Math.max(1, n))),
    description: 'Divide-and-conquer partitioning across log n levels with linear work per level.',
    examples: 'Merge Sort, Heap Sort, Quick Sort (average), TimSort, Kruskal MST.',
    links: [
      { label: 'Merge Sort', to: '/workspace/sorting/merge-sort' },
      { label: 'Quick Sort (Hoare)', to: '/workspace/sorting/quick-sort-hoare' },
    ],
  },
  {
    id: 'quadratic',
    notation: 'O(n²)',
    name: 'Quadratic Time',
    color: '#F87171',
    fn: (n) => n * n,
    description: 'Operations grow proportionally to n² from nested pairwise iterations.',
    examples: 'Bubble Sort, Selection Sort, Insertion Sort (worst), 0/1 Knapsack (when W ~ n).',
    links: [
      { label: 'Bubble Sort', to: '/workspace/sorting/bubble-sort' },
      { label: 'Insertion Sort', to: '/workspace/sorting/insertion-sort' },
    ],
  },
  {
    id: 'cubic',
    notation: 'O(n³)',
    name: 'Cubic Time',
    color: '#FB923C',
    fn: (n) => n * n * n,
    description: 'Triple nested dependency loops across subproblem ranges or graph triples.',
    examples: 'Floyd-Warshall All-Pairs Shortest Path, Matrix Chain Multiplication.',
    links: [
      { label: 'Floyd-Warshall', to: '/workspace/graphs/floyd-warshall' },
      { label: 'Matrix Chain', to: '/workspace/advanced/matrix-chain-multiplication' },
    ],
  },
  {
    id: 'exponential',
    notation: 'O(2ⁿ)',
    name: 'Exponential Time',
    color: '#F472B6',
    fn: (n) => (n > 45 ? Infinity : Math.pow(2, n)),
    description: 'Branching factor doubles work with each single element added to n.',
    examples: 'Naive Recursive Fibonacci, Recursive Subsets enumeration.',
    links: [
      { label: 'Fibonacci Recursion', to: '/workspace/advanced/fibonacci-recursion' },
      { label: 'Recursive Subsets', to: '/workspace/advanced/recursive-subsets' },
    ],
  },
  {
    id: 'factorial',
    notation: 'O(n!)',
    name: 'Factorial Time',
    color: '#E879F9',
    fn: (n) => factorial(n),
    description: 'Exhaustive permutation branching growing proportionally to n!.',
    examples: 'Permutations backtracking, N-Queens worst-case upper bound.',
    links: [
      { label: 'Permutations', to: '/workspace/advanced/permutations' },
      { label: 'N-Queens', to: '/workspace/advanced/n-queens' },
    ],
  },
];

function formatValue(val) {
  if (!Number.isFinite(val)) return '> 10¹⁵';
  if (val >= 1e6) return val.toExponential(2);
  if (val >= 100) return Math.round(val).toLocaleString();
  return Number(val.toFixed(1)).toString();
}

export function ComplexityPage() {
  const { shouldAnimate } = useMotionPreference();
  const [selectedId, setSelectedId] = useState('linear');
  const [hoveredId, setHoveredId] = useState(null);
  const [enabledIds, setEnabledIds] = useState(() =>
    new Set(['constant', 'logarithmic', 'linear', 'linearithmic', 'quadratic', 'exponential'])
  );
  const [maxN, setMaxN] = useState(16);
  const [scaleMode, setScaleMode] = useState('linear'); // 'linear' | 'log'
  const [inspectN, setInspectN] = useState(null);

  const selectedClass =
    COMPLEXITY_CLASSES.find((c) => c.id === selectedId) || COMPLEXITY_CLASSES[2];
  const focusId = hoveredId || selectedId;

  const toggleSeries = (id) => {
    setEnabledIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Chart dimensions
  const chartWidth = 660;
  const chartHeight = 300;
  const padLeft = 56;
  const padRight = 28;
  const padTop = 24;
  const padBottom = 40;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const samplePoints = useMemo(() => {
    const pts = [];
    const step = maxN <= 16 ? 1 : Math.max(1, Math.floor(maxN / 16));
    for (let x = 1; x <= maxN; x += step) pts.push(x);
    if (pts[pts.length - 1] !== maxN) pts.push(maxN);
    return pts;
  }, [maxN]);

  // Compute y-axis ceiling safely without distorting curves
  const yCeiling = useMemo(() => {
    const linearMax = Math.max(16, maxN * maxN);
    if (scaleMode === 'log') {
      return Math.log10(Math.max(100, Math.pow(maxN, 3)));
    }
    return linearMax;
  }, [maxN, scaleMode]);

  const toX = (n) => padLeft + ((n - 1) / Math.max(1, maxN - 1)) * plotW;
  const toY = (rawVal) => {
    if (!Number.isFinite(rawVal)) return padTop;
    if (scaleMode === 'log') {
      const logVal = Math.log10(Math.max(1, rawVal));
      const ratio = Math.min(1, logVal / Math.max(1, yCeiling));
      return padTop + plotH - ratio * plotH;
    }
    const ratio = Math.min(1, rawVal / yCeiling);
    return padTop + plotH - ratio * plotH;
  };

  const activeInspectN = inspectN && inspectN <= maxN ? inspectN : maxN;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div className="flex items-center space-x-2 text-orange-400 light:text-orange-700 text-xs font-mono mb-1">
          <BarChart2 className="w-4 h-4" />
          <span>Interactive Mathematical Growth Lab</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] light:text-slate-900">
          Asymptotic Complexity &amp; Notation
        </h1>
        <p className="mt-1.5 text-sm text-[#8B949E] light:text-slate-600 max-w-3xl leading-relaxed">
          Explore illustrative mathematical growth curves across input sizes, compare linear vs. logarithmic scales, and distinguish Big O, Omega, and Theta bounds.
        </p>
      </div>

      {/* Crucial Concept Alert */}
      <div className="p-4 rounded-xl bg-cyan-500/8 border border-cyan-500/25 light:bg-sky-50 light:border-sky-200 text-xs text-[#E6EDF3] light:text-slate-900 space-y-1.5">
        <div className="flex items-center space-x-2 text-cyan-400 light:text-sky-700 font-bold">
          <Info className="w-4 h-4 shrink-0" />
          <span>Fundamental Principle: Big O is an Upper Bound, NOT &quot;Worst-Case&quot;</span>
        </div>
        <p className="text-[#8B949E] light:text-slate-700 leading-relaxed max-w-4xl">
          <strong>Big O (O)</strong> expresses an asymptotic upper bound and can describe best-case, average-case, or worst-case performance (e.g., Insertion Sort has an <em>O(n)</em> best-case and an <em>O(n²)</em> worst-case). <strong>Big Omega (Ω)</strong> expresses an asymptotic lower bound, and <strong>Big Theta (Θ)</strong> expresses a tight bound matching from above and below.
        </p>
      </div>

      {/* Asymptotic Notations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-mono font-bold text-rose-400 light:text-rose-700">O(g(n))</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 light:text-rose-700 border border-rose-500/25">
              Upper Bound
            </span>
          </div>
          <h3 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Big O Notation
          </h3>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Asymptotic upper bound: growth rate does not exceed{' '}
            <code className="text-cyan-400 light:text-sky-700">c • g(n)</code> for sufficiently large n.
          </p>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-mono font-bold text-emerald-400 light:text-emerald-700">Ω(g(n))</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 light:text-emerald-700 border border-emerald-500/25">
              Lower Bound
            </span>
          </div>
          <h3 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Big Omega Notation
          </h3>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Asymptotic lower bound: growth requires at least{' '}
            <code className="text-emerald-400 light:text-emerald-700">c • g(n)</code> steps for large n.
          </p>
        </div>

        <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-mono font-bold text-amber-400 light:text-amber-700">Θ(g(n))</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 light:text-amber-700 border border-amber-500/25">
              Tight Bound
            </span>
          </div>
          <h3 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Big Theta Notation
          </h3>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Asymptotically tight bound: bounded both above and below by{' '}
            <code className="text-amber-400 light:text-amber-700">Θ(g(n))</code>.
          </p>
        </div>
      </div>

      {/* Interactive Growth Rate Lab */}
      <div className="bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#E6EDF3] light:text-slate-900">
              Illustrative Mathematical Growth Functions
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600">
              Pure mathematical functions f(n) (not measured execution times). Click curves or badges to cross-filter.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 font-mono text-[#E6EDF3] light:text-slate-800">
              <span>Input n = <strong className="tabular-nums text-cyan-400 light:text-cyan-700">{maxN}</strong></span>
              <input
                type="range"
                min="4"
                max="32"
                value={maxN}
                onChange={(e) => setMaxN(Number(e.target.value))}
                aria-label="Maximum input size n"
                className="w-28 sm:w-36 accent-cyan-400 cursor-pointer"
              />
            </label>

            <div className="flex items-center p-0.5 rounded-lg bg-[#0D1117] light:bg-slate-100 border border-[#2B313A] light:border-slate-200 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setScaleMode('linear')}
                aria-pressed={scaleMode === 'linear'}
                className={`px-2.5 py-1 rounded ${
                  scaleMode === 'linear'
                    ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 font-semibold'
                    : 'text-[#8B949E] light:text-slate-600'
                }`}
              >
                Linear Y
              </button>
              <button
                type="button"
                onClick={() => setScaleMode('log')}
                aria-pressed={scaleMode === 'log'}
                className={`px-2.5 py-1 rounded ${
                  scaleMode === 'log'
                    ? 'bg-[#1C2128] light:bg-white text-cyan-300 light:text-cyan-700 font-semibold'
                    : 'text-[#8B949E] light:text-slate-600'
                }`}
              >
                Log₁₀ Y
              </button>
            </div>
          </div>
        </div>

        {/* Series Visibility Toggles & Cross-Filter Selection */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
          {COMPLEXITY_CLASSES.map((item) => {
            const isEnabled = enabledIds.has(item.id);
            const isSelected = selectedId === item.id;
            return (
              <div
                key={item.id}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`rounded-lg border p-2 transition-colors ${
                  isSelected
                    ? 'border-cyan-400 bg-cyan-500/10 light:border-cyan-600 light:bg-cyan-50'
                    : 'border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50'
                } ${!isEnabled ? 'opacity-45' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="font-mono font-bold text-xs text-left hover:underline"
                    style={{ color: item.color }}
                  >
                    {item.notation}
                  </button>
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={() => toggleSeries(item.id)}
                    aria-label={`Toggle ${item.notation} curve`}
                    className="w-3.5 h-3.5 accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div className="text-[10px] text-[#8B949E] light:text-slate-600 truncate mt-0.5">
                  {item.name}
                </div>
              </div>
            );
          })}
        </div>

        {/* SVG Chart */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full min-w-[480px] h-auto select-none font-mono text-[10px]"
            role="img"
            aria-label={`Asymptotic growth comparison chart for n from 1 to ${maxN} on ${scaleMode} scale`}
          >
            {/* Horizontal grid lines */}
            {[0.25, 0.5, 0.75, 1].map((t) => {
              const y = padTop + plotH * (1 - t);
              const val =
                scaleMode === 'log'
                  ? Math.pow(10, t * yCeiling)
                  : t * yCeiling;
              return (
                <g key={t}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="#2B313A"
                    strokeDasharray="3 3"
                    strokeOpacity="0.45"
                  />
                  <text x={padLeft - 6} y={y + 3} fill="#8B949E" textAnchor="end" className="tabular-nums">
                    {formatValue(val)}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={padLeft}
              y1={chartHeight - padBottom}
              x2={chartWidth - padRight}
              y2={chartHeight - padBottom}
              stroke="#484F58"
              strokeWidth="1.5"
            />
            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={chartHeight - padBottom}
              stroke="#484F58"
              strokeWidth="1.5"
            />

            {/* Curves + Interactive Points */}
            {COMPLEXITY_CLASSES.filter((c) => enabledIds.has(c.id)).map((c) => {
              const isFocus = focusId === c.id;
              const points = [];
              for (let n = 1; n <= maxN; n += 1) {
                const v = c.fn(n);
                points.push(`${toX(n).toFixed(1)},${toY(v).toFixed(1)}`);
                if (!Number.isFinite(v) || (scaleMode === 'linear' && v > yCeiling * 1.15)) {
                  break;
                }
              }
              const pathD = points.length > 0 ? `M ${points.join(' L ')}` : '';
              const inspectVal = c.fn(activeInspectN);
              const showInspectDot =
                Number.isFinite(inspectVal) &&
                (scaleMode === 'log' || inspectVal <= yCeiling * 1.15);
              return (
                <g
                  key={c.id}
                  style={{ opacity: focusId && !isFocus ? 0.18 : 1, transition: 'opacity 180ms ease' }}
                >
                  <path
                    d={pathD}
                    pathLength="1"
                    fill="none"
                    stroke={c.color}
                    strokeWidth={isFocus ? '2.8' : '1.6'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={shouldAnimate ? 'algolens-path-draw-active' : undefined}
                  />
                  {showInspectDot && (
                    <circle
                      cx={toX(activeInspectN)}
                      cy={toY(inspectVal)}
                      r={isFocus ? 4.5 : 2.8}
                      fill={c.color}
                      stroke="#0D1117"
                      strokeWidth="1.2"
                      style={{ transition: shouldAnimate ? 'cx 140ms ease-out, cy 140ms ease-out, r 140ms ease-out' : 'none' }}
                    />
                  )}
                </g>
              );
            })}

            {/* Interactive inspection vertical guide & points */}
            <line
              x1={toX(activeInspectN)}
              y1={padTop}
              x2={toX(activeInspectN)}
              y2={chartHeight - padBottom}
              stroke="#22D3EE"
              strokeWidth="1"
              strokeDasharray="3 2"
              strokeOpacity="0.6"
            />
            {samplePoints.map((ptN) => (
              <rect
                key={ptN}
                x={toX(ptN) - plotW / Math.max(2, samplePoints.length * 2)}
                y={padTop}
                width={Math.max(12, plotW / Math.max(1, samplePoints.length))}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setInspectN(ptN)}
                onClick={() => setInspectN(ptN)}
              />
            ))}

            <text x={chartWidth - padRight} y={chartHeight - 10} fill="#8B949E" textAnchor="end">
              Input Size n = 1 … {maxN} (Inspecting n = {activeInspectN})
            </text>
          </svg>
        </div>

        {/* Growth Value Table at Selected n + Selected Class Deep Dive */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-[#2B313A] light:border-slate-200">
          <div className="lg:col-span-5 p-4 rounded-xl bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center space-x-2">
              <span
                className="w-3 h-3 rounded-full inline-block shrink-0"
                style={{ backgroundColor: selectedClass.color }}
              />
              <span className="font-bold text-sm text-[#E6EDF3] light:text-slate-900">
                {selectedClass.notation} — {selectedClass.name}
              </span>
            </div>
            <p className="text-[#8B949E] light:text-slate-600 leading-relaxed">
              {selectedClass.description}
            </p>
            <div className="text-[#E6EDF3] light:text-slate-800">
              <strong className="text-cyan-400 light:text-cyan-700">Examples:</strong>{' '}
              {selectedClass.examples}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {selectedClass.links.map((lk) => (
                <Link
                  key={lk.to}
                  to={lk.to}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-300 text-[11px] font-medium text-[#E6EDF3] light:text-slate-800 hover:border-cyan-400"
                >
                  <span>{lk.label}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50">
            <table className="w-full text-left text-xs font-mono tabular-nums border-collapse">
              <thead>
                <tr className="border-b border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-600">
                  <th className="py-2 px-3">Class</th>
                  <th className="py-2 px-3 text-right">n = 4</th>
                  <th className="py-2 px-3 text-right">n = 8</th>
                  <th className="py-2 px-3 text-right">n = 16</th>
                  <th className="py-2 px-3 text-right text-cyan-400 light:text-cyan-700">
                    n = {activeInspectN}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B313A]/60 light:divide-slate-200">
                {COMPLEXITY_CLASSES.filter((c) => enabledIds.has(c.id)).map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`cursor-pointer transition-colors ${
                      selectedId === c.id
                        ? 'bg-cyan-500/10'
                        : 'hover:bg-[#141920] light:hover:bg-white'
                    }`}
                  >
                    <td className="py-1.5 px-3 font-bold" style={{ color: c.color }}>
                      {c.notation}
                    </td>
                    <td className="py-1.5 px-3 text-right text-[#E6EDF3] light:text-slate-800">
                      {formatValue(c.fn(4))}
                    </td>
                    <td className="py-1.5 px-3 text-right text-[#E6EDF3] light:text-slate-800">
                      {formatValue(c.fn(8))}
                    </td>
                    <td className="py-1.5 px-3 text-right text-[#E6EDF3] light:text-slate-800">
                      {formatValue(c.fn(16))}
                    </td>
                    <td className="py-1.5 px-3 text-right font-semibold text-cyan-400 light:text-cyan-700">
                      {formatValue(c.fn(activeInspectN))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
