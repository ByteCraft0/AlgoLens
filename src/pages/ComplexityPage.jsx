import { useState } from 'react';
import { BarChart2, Info } from 'lucide-react';

const COMPLEXITY_CLASSES = [
  {
    notation: 'O(1)',
    name: 'Constant Time',
    color: '#34D399', // Emerald
    description: 'Execution time remains constant regardless of input size n.',
    examples: 'Array index access, hash map lookup (average), stack push/pop.',
    growth: 'Flat horizontal line. Ideal performance.',
  },
  {
    notation: 'O(log n)',
    name: 'Logarithmic Time',
    color: '#22D3EE', // Cyan
    description: 'Input size is halved or partitioned at each iterative step.',
    examples: 'Binary search, exponential/fibonacci/ternary search, lower/upper bound, balanced BST operations.',
    growth: 'Extremely slow growth. Doubling n adds only one additional step.',
  },
  {
    notation: 'O(n)',
    name: 'Linear Time',
    color: '#818CF8', // Indigo
    description: 'Execution time grows in direct 1:1 proportion to input size n.',
    examples: 'KMP, Z-Algorithm, Manacher palindrome search, String Rotation/Periodicity, Run-Length Encoding, Rolling sums and monotonic deque extrema (amortized), Linear search, Sentinel Linear Search, Sorted 2D Matrix staircase O(r + c), Pair with Target Sum, Container With Most Water, Trapping Rain Water, Dutch National Flag, Partition Array, Insertion Sort (best-case).',
    growth: 'Straight diagonal line. Scalable for most realistic datasets.',
  },
  {
    notation: 'O(n log n)',
    name: 'Linearithmic Time',
    color: '#FBBF24', // Amber
    description: 'Divide-and-conquer algorithms that partition input log n times, doing linear work at each level.',
    examples: 'Merge Sort, Quick Sort (average), Heap Sort.',
    growth: 'Standard optimal theoretical bound for general comparison-based sorting.',
  },
  {
    notation: 'O(n²)',
    name: 'Quadratic Time',
    color: '#F87171', // Rose
    description: 'Execution time grows quadratically with n, often due to nested iterations.',
    examples: 'Bubble Sort, Selection Sort, Insertion Sort (worst), Quick Sort (worst), Three Sum (two-pointer reduction), nested loops.',
    growth: 'Steep parabola. Impractical for large inputs (e.g. n > 50,000).',
  },
  {
    notation: 'O(2ⁿ)',
    name: 'Exponential Time',
    color: '#EC4899', // Pink
    description: 'Operations double with each single addition to input size n.',
    examples: 'Recursive Fibonacci without memoization, generating all power sets.',
    growth: 'Rapid vertical explosion. Solvable only for tiny n (n < 30).',
  },
  {
    notation: 'O(n!)',
    name: 'Factorial Time',
    color: '#DC2626', // Deep Red
    description: 'Execution time grows proportional to permutations of n elements.',
    examples: 'Brute-force Traveling Salesperson Problem (TSP), generating all permutations.',
    growth: 'Extreme growth. Exceeds computing capability for even n = 15.',
  },
];

export function ComplexityPage() {
  const [selectedClass, setSelectedClass] = useState(COMPLEXITY_CLASSES[2]); // Default O(n)

  // Chart configuration for n = 1 to 16
  const chartWidth = 600;
  const chartHeight = 280;
  const padding = 40;

  // Compute normalized points for curves
  const computeY = (val, max = 256) => {
    const clamped = Math.min(val, max);
    return chartHeight - padding - (clamped / max) * (chartHeight - padding * 2);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Header */}
      <div className="border-b border-[#30363D] pb-5">
        <div className="flex items-center space-x-2 text-indigo-400 text-xs font-mono mb-1">
          <BarChart2 className="w-4 h-4" />
          <span>Algorithmic Analysis Reference</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          Asymptotic Complexity & Notation
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-[#8B949E] max-w-3xl leading-relaxed">
          Master asymptotic growth rates, Big O upper bounds, Omega lower bounds, Theta tight bounds,
          and the fundamental distinction between time and auxiliary space complexity.
        </p>
      </div>

      {/* Crucial Concept Alert */}
      <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] space-y-2">
        <div className="flex items-center space-x-2 text-indigo-400 font-bold">
          <Info className="w-4 h-4" />
          <span>Fundamental Principle: Big O is an Upper Bound, NOT &quot;Worst-Case&quot;</span>
        </div>
        <p className="text-[#8B949E] dark:text-[#8B949E] light:text-[#656D76] leading-relaxed">
          In computer science education, Big O is frequently confused with worst-case scenario.
          In reality, <strong>Big O (O)</strong> is a mathematical asymptotic upper bound.
          You can state that an algorithm&apos;s <em>best-case</em> is O(n), or its <em>worst-case</em> is
          O(n²).
          Meanwhile, <strong>Big Omega (Ω)</strong> defines an asymptotic lower bound, and{' '}
          <strong>Big Theta (Θ)</strong> defines an asymptotically tight bound where upper and lower
          growth rates match.
        </p>
      </div>

      {/* Asymptotic Notations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-mono font-bold text-rose-400">O(g(n))</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
              Upper Bound
            </span>
          </div>
          <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Big O Notation
          </h3>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            Describes an asymptotic upper bound. Guaranteed that growth rate will not exceed{' '}
            <code className="text-indigo-400">c • g(n)</code> for sufficiently large n.
          </p>
        </div>

        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-mono font-bold text-emerald-400">Ω(g(n))</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Lower Bound
            </span>
          </div>
          <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Big Omega Notation
          </h3>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            Describes an asymptotic lower bound. Execution will take at least{' '}
            <code className="text-emerald-400">c • g(n)</code> steps for large n.
          </p>
        </div>

        <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xl font-mono font-bold text-amber-400">Θ(g(n))</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Tight Bound
            </span>
          </div>
          <h3 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            Big Theta Notation
          </h3>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            Describes an asymptotically tight bound. The algorithm grows both from above and below at
            the same rate <code className="text-amber-400">Θ(g(n))</code>.
          </p>
        </div>
      </div>

      {/* Interactive Growth Rate Visualizer */}
      <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#30363D]/40 pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              Growth Rate Comparison Curves
            </h2>
            <p className="text-xs text-[#8B949E]">
              Relative operation count scaling as input size n grows from 1 to 16.
            </p>
          </div>
          <div className="text-xs font-mono text-indigo-400">
            Selected: {selectedClass.notation} ({selectedClass.name})
          </div>
        </div>

        {/* SVG Curve Plot */}
        <div className="w-full overflow-x-auto flex justify-center py-2">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full max-w-2xl h-auto select-none font-mono text-[10px]"
          >
            {/* Axes */}
            <line
              x1={padding}
              y1={chartHeight - padding}
              x2={chartWidth - padding}
              y2={chartHeight - padding}
              stroke="#30363D"
              strokeWidth="2"
            />
            <line
              x1={padding}
              y1={padding}
              x2={padding}
              y2={chartHeight - padding}
              stroke="#30363D"
              strokeWidth="2"
            />

            <text x={chartWidth - padding} y={chartHeight - padding + 20} fill="#8B949E" textAnchor="end">
              Input Size (n) →
            </text>
            <text x={padding - 10} y={padding} fill="#8B949E" textAnchor="end">
              Ops ↑
            </text>

            {/* O(1) Constant curve */}
            <line
              x1={padding}
              y1={computeY(4)}
              x2={chartWidth - padding}
              y2={computeY(4)}
              stroke="#34D399"
              strokeWidth={selectedClass.notation === 'O(1)' ? '3' : '1.5'}
              strokeDasharray={selectedClass.notation === 'O(1)' ? 'none' : '4 4'}
            />

            {/* O(log n) */}
            <path
              d={`M ${padding} ${computeY(0)} Q ${padding + 100} ${computeY(12)}, ${
                chartWidth - padding
              } ${computeY(20)}`}
              fill="none"
              stroke="#22D3EE"
              strokeWidth={selectedClass.notation === 'O(log n)' ? '3' : '1.5'}
            />

            {/* O(n) Linear */}
            <line
              x1={padding}
              y1={computeY(1)}
              x2={chartWidth - padding}
              y2={computeY(64)}
              stroke="#818CF8"
              strokeWidth={selectedClass.notation === 'O(n)' ? '3' : '1.5'}
            />

            {/* O(n log n) */}
            <path
              d={`M ${padding} ${computeY(1)} Q ${padding + 180} ${computeY(40)}, ${
                chartWidth - padding
              } ${computeY(128)}`}
              fill="none"
              stroke="#FBBF24"
              strokeWidth={selectedClass.notation === 'O(n log n)' ? '3' : '1.5'}
            />

            {/* O(n^2) Quadratic */}
            <path
              d={`M ${padding} ${computeY(1)} Q ${padding + 160} ${computeY(40)}, ${
                padding + 320
              } ${computeY(256)}`}
              fill="none"
              stroke="#F87171"
              strokeWidth={selectedClass.notation === 'O(n²)' ? '3' : '1.5'}
            />
          </svg>
        </div>

        {/* Complexity Classes Selectable Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 pt-2 border-t border-[#30363D]/40">
          {COMPLEXITY_CLASSES.map((item) => {
            const isSelected = selectedClass.notation === item.notation;
            return (
              <button
                key={item.notation}
                type="button"
                onClick={() => setSelectedClass(item)}
                className={`p-2 rounded-lg text-left border transition-colors ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/15'
                    : 'border-[#30363D] hover:border-[#8B949E]'
                }`}
              >
                <div className="font-mono font-bold text-xs" style={{ color: item.color }}>
                  {item.notation}
                </div>
                <div className="text-[10px] text-[#8B949E] truncate">{item.name}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Class Deep Dive */}
        <div className="p-4 rounded-xl bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-2 text-xs">
          <div className="flex items-center space-x-2">
            <span
              className="w-3 h-3 rounded-full inline-block"
              style={{ backgroundColor: selectedClass.color }}
            />
            <span className="font-bold text-sm text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
              {selectedClass.notation} — {selectedClass.name}
            </span>
          </div>
          <p className="text-[#8B949E]">{selectedClass.description}</p>
          <div className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
            <strong className="text-indigo-400">Canonical Examples:</strong> {selectedClass.examples}
          </div>
          <div className="text-[#8B949E]">
            <strong className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">Growth Characteristics:</strong>{' '}
            {selectedClass.growth}
          </div>
        </div>
      </div>

      {/* Time vs Space Complexity Explanation */}
      <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          Time Complexity vs. Auxiliary Space Complexity
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-2">
            <div className="font-bold text-indigo-400 uppercase tracking-wider text-[11px]">
              Time Complexity
            </div>
            <p className="text-[#8B949E] leading-relaxed">
              Measures how the count of elementary machine instructions (comparisons, arithmetic,
              memory swaps) grows as a function of the input size n.
            </p>
            <div className="text-[11px] text-[#8B949E]">
              <strong>Key Factor:</strong> Independent of hardware clock speed or CPU cache sizes.
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] space-y-2">
            <div className="font-bold text-cyan-400 uppercase tracking-wider text-[11px]">
              Auxiliary Space Complexity
            </div>
            <p className="text-[#8B949E] leading-relaxed">
              Measures the extra or temporary memory allocated by the algorithm outside of the input
              itself (e.g. recursion stack frames, temporary merge buffers).
            </p>
            <div className="text-[11px] text-[#8B949E]">
              <strong>In-Place Sorting:</strong> Algorithms rearranging elements inside the input array (0 heap/buffer allocations), such as iterative Selection/Insertion Sort (O(1)) or recursive Heap Sort (O(log n) call stack).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
