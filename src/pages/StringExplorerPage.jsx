import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { STRING_CATALOGUE, StringCategory } from '../algorithms/strings/catalogue.js';

const surface =
  'rounded-xl border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white';
const muted = 'text-[#8B949E] light:text-[#656D76]';
const inputClass =
  'rounded-lg border border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] light:bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors';

export function StringExplorerPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [technique, setTechnique] = useState('');

  const categories = Object.values(StringCategory);
  const techniques = useMemo(
    () => [...new Set(STRING_CATALOGUE.map((item) => item.technique))],
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STRING_CATALOGUE.filter((entry) => {
      if (category && entry.category !== category) return false;
      if (technique && entry.technique !== technique) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.technique.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q)
      );
    });
  }, [query, category, technique]);

  function resetFilters() {
    setQuery('');
    setCategory('');
    setTechnique('');
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to="/workspace/strings/explorer">
          String Explorer
        </Link>
        <Link className="text-indigo-400 light:text-indigo-700 hover:underline" to="/workspace/strings/compare">
          String Comparison Laboratory
        </Link>
      </nav>

      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-400 light:text-indigo-700">
          Phase 02.4 / Complete String Algorithms
        </p>
        <h1 className="text-3xl font-bold">String Algorithms Explorer</h1>
        <p className={`text-sm ${muted}`}>
          Explore pattern matching, palindrome analysis, prefix structures, and string transformations across 5 languages.
        </p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Algorithms', STRING_CATALOGUE.length],
          ['Languages', 5],
          ['Source files', STRING_CATALOGUE.length * 5],
        ].map(([label, value]) => (
          <div key={label} className={`${surface} p-3 sm:p-5`}>
            <p className={`text-xs ${muted}`}>{label}</p>
            <p className="mt-1 text-2xl font-bold font-mono text-indigo-400 light:text-indigo-700">
              {value}
            </p>
          </div>
        ))}
      </div>

      <section className={`${surface} space-y-3 p-4`}>
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Search string algorithms"
            data-testid="string-explorer-search"
            className={`${inputClass} min-w-0 flex-1`}
            placeholder="Search string algorithms, techniques, or concepts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <select
            aria-label="Category filter"
            data-testid="string-explorer-category"
            className={inputClass}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            aria-label="Technique filter"
            data-testid="string-explorer-technique"
            className={inputClass}
            value={technique}
            onChange={(e) => setTechnique(e.target.value)}
          >
            <option value="">All techniques</option>
            {techniques.map((tech) => (
              <option key={tech} value={tech}>{tech}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between">
          <p className={`text-xs ${muted}`} aria-live="polite" data-testid="string-explorer-count">
            Showing {filtered.length} of {STRING_CATALOGUE.length} algorithms
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs text-indigo-400 light:text-indigo-700 hover:underline"
          >
            Reset filters
          </button>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className={`${surface} p-10 text-center`} data-testid="string-explorer-empty">
          <h2 className="font-semibold">No matching string algorithms</h2>
          <p className={`mt-2 text-sm ${muted}`}>Try another search query or reset your filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((entry) => (
            <Link
              key={entry.id}
              to={`/workspace/strings/${entry.slug}`}
              data-testid={`string-card-${entry.id}`}
              className={`${surface} group flex min-w-0 flex-col gap-3 p-5 transition-colors hover:border-indigo-500`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-indigo-500/10 px-2 py-1 text-xs text-indigo-400 light:text-indigo-700">
                  {entry.category}
                </span>
                <span className="text-xs text-emerald-400 light:text-emerald-700">Available</span>
              </div>

              <h2 className="text-base font-semibold group-hover:text-indigo-400 light:group-hover:text-indigo-700">
                {entry.name}
              </h2>

              <span className="w-fit rounded-md border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-xs text-cyan-400 light:text-cyan-700">
                {entry.technique}
              </span>

              <p className={`flex-1 text-sm leading-relaxed ${muted}`}>{entry.description}</p>

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#0D1117] light:bg-[#F6F8FA] p-3">
                <div className="min-w-0">
                  <p className={`text-[10px] ${muted}`}>Worst-case</p>
                  <p className="break-words font-mono text-xs">{entry.complexity.worst}</p>
                </div>
                <div className="min-w-0">
                  <p className={`text-[10px] ${muted}`}>Auxiliary space</p>
                  <p className="break-words font-mono text-xs">{entry.complexity.auxiliary}</p>
                </div>
              </div>

              <div className="flex justify-between border-t border-[#30363D] light:border-[#D0D7DE] pt-3 text-xs font-medium text-indigo-400 light:text-indigo-700">
                <span>Open workspace</span>
                <span aria-hidden="true">&rarr;</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

export default StringExplorerPage;
