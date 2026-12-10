import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Code2, Compass, Database } from 'lucide-react';
import { RoadmapPage } from './RoadmapPage.jsx';
import { ComplexityPage } from './ComplexityPage.jsx';

const STATIC_RESOURCES = {
  languages: {
    title: 'Multi-Language Reference',
    icon: Code2,
    subtitle: '920 standalone educational files across 5 languages backed by shared cross-language contracts.',
    sections: [
      {
        heading: 'C99 (`implementations/c/`)',
        body: 'Canonical strict-C99 implementations compiled with `-std=c99 -Wall -Wextra -Werror -pedantic`. Uses explicit pointer arithmetic and deterministic 32-bit integer arithmetic.',
      },
      {
        heading: 'C++17 (`implementations/cpp/`)',
        body: 'Modern standard-library implementations (`std::vector`, `std::string`, `std::queue`) matching the exact step invariants of the C99 reference.',
      },
      {
        heading: 'JavaScript ESM (`implementations/javascript/`)',
        body: 'Readable ES modules executed natively in Node.js and matched line-by-line against the deterministic frame visualization engine.',
      },
      {
        heading: 'Python 3 & Java 17',
        body: 'Clean typed Python 3 functions (`implementations/python/`) and JDK 17 classes (`implementations/java/`) verified against 1,096+ shared contract fixtures.',
      },
    ],
  },
  patterns: {
    title: 'Algorithm Design Patterns',
    icon: Compass,
    subtitle: 'Core structural strategies across AlgoLens’s 184 curriculum entries.',
    sections: [
      {
        heading: 'Two Pointers & Sliding Window',
        body: 'Reduce O(n²) pair/subarray scans to O(n) by maintaining monotonic left/right boundaries or frequency invariants across contiguous spans.',
      },
      {
        heading: 'Divide-and-Conquer',
        body: 'Split input domains recursively (Merge Sort, Quick Sort, Binary Search) and combine subproblem results with explicit recursion-tree tracking.',
      },
      {
        heading: 'Greedy Choice vs. Dynamic Programming',
        body: 'Use Greedy algorithms when local optimal choices preserve global optimality (Activity Selection, Kruskal MST); use DP memoization/tabulation when overlapping subproblems require state transitions.',
      },
    ],
  },
  'data-structures-guide': {
    title: 'Data Structure Reference',
    icon: Database,
    subtitle: 'Pointer invariants and amortized operation trade-offs.',
    sections: [
      {
        heading: 'Linear Structures (Lists, Stacks, Queues, Deques)',
        body: 'Contiguous array buffers offer O(1) indexed access with O(n) shifts; pointer-linked nodes provide O(1) head/tail splice mutations at the cost of pointer indirection.',
      },
      {
        heading: 'Balanced Trees & Heaps',
        body: 'AVL and Red-Black trees preserve O(log n) search/insert/delete height bounds via rotations; binary heaps optimize O(log n) priority extraction.',
      },
      {
        heading: 'Hashing',
        body: 'Separate chaining and open addressing (linear, quadratic, double hashing) balance load factor α against probe sequence clustering.',
      },
    ],
  },
};

export function ResourceDetailPage() {
  const { resource } = useParams();
  const key = String(resource || '').toLowerCase();

  if (key === 'roadmap') {
    return <RoadmapPage />;
  }
  if (key === 'complexity') {
    return <ComplexityPage />;
  }

  const doc = STATIC_RESOURCES[key] || STATIC_RESOURCES.patterns;
  const Icon = doc.icon;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-7 space-y-6">
      <Link
        to="/resources"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-[#8B949E] light:text-slate-600 hover:text-cyan-400 light:hover:text-cyan-700"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Learning Resources</span>
      </Link>

      <header className="border-b border-[#30363D] light:border-slate-200 pb-4 space-y-1.5">
        <div className="flex items-center gap-2 text-cyan-400 light:text-cyan-700">
          <Icon className="w-5 h-5" />
          <h1 className="text-xl sm:text-2xl font-bold text-[#E6EDF3] light:text-slate-900">
            {doc.title}
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600">
          {doc.subtitle}
        </p>
      </header>

      <div className="space-y-4">
        {doc.sections.map((sec) => (
          <section
            key={sec.heading}
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-1.5"
          >
            <h2 className="text-sm font-bold text-[#E6EDF3] light:text-slate-900">{sec.heading}</h2>
            <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed">
              {sec.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
