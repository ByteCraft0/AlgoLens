import { useLayoutEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Play,
  Plus,
  Square,
  Trash2,
  Upload,
  XCircle,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

const MAX_TEST_CASES = 50;
const MAX_IMPORT_BYTES = 1024 * 1024;

const COMPARISON_MODE_LABELS = {
  'trim-trailing': 'Ignore trailing whitespace',
  exact: 'Exact match',
  'normalize-whitespace': 'Normalize whitespace',
  'numeric-tolerance': 'Numeric tolerance (1e-6)',
};

export function TestCaseManager({
  testCases = [],
  onUpdateTestCases,
  onRunSingleTest,
  onRunSelectedTests,
  onCancelTests,
  running = false,
  executable = true,
  testReport = null,
}) {
  const [editingId, setEditingId] = useState(null);
  const [importError, setImportError] = useState(null);
  const importGeneration = useRef(0);

  useLayoutEffect(() => {
    return () => {
      importGeneration.current += 1;
    };
  }, [testCases, running, onUpdateTestCases]);

  const atCapacity = testCases.length >= MAX_TEST_CASES;

  const selectedCount = testCases.filter((tc) => tc.selected !== false).length;

  const handleAdd = () => {
    if (running || atCapacity) return;
    setImportError(null);
    const nextTc = {
      id: `tc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `Test Case ${testCases.length + 1}`,
      stdin: '',
      expectedOutput: '',
      comparisonMode: 'trim-trailing',
      tolerance: 1e-6,
      selected: true,
    };
    onUpdateTestCases([...testCases, nextTc]);
    setEditingId(nextTc.id);
  };

  const handleUpdate = (id, patch) => {
    if (running) return;
    onUpdateTestCases(testCases.map((tc) => (tc.id === id ? { ...tc, ...patch } : tc)));
  };

  const handleDuplicate = (tc) => {
    if (running || atCapacity) return;
    const copy = {
      ...tc,
      id: `tc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${tc.name} (Copy)`.slice(0, 80),
    };
    onUpdateTestCases([...testCases, copy]);
  };

  const handleDelete = (id) => {
    if (running) return;
    onUpdateTestCases(testCases.filter((tc) => tc.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleMove = (idx, dir) => {
    if (running) return;
    const target = idx + dir;
    if (target < 0 || target >= testCases.length) return;
    const copy = [...testCases];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onUpdateTestCases(copy);
  };

  const handleExport = () => {
    const payload = JSON.stringify({ algolensTestCases: 1, testCases }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'algolens-test-cases.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file || running || atCapacity) return;

    const generation = ++importGeneration.current;
    const isCurrent = () => importGeneration.current === generation;

    setImportError(null);

    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('Test case import exceeds the 1 MiB file limit.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (!isCurrent()) return;

      try {
        const parsed = JSON.parse(String(reader.result || ''));

        const list = Array.isArray(parsed?.testCases)
          ? parsed.testCases
          : Array.isArray(parsed) ? parsed : null;

        if (!list) {
          throw new Error('Expected a JSON array or { testCases: [...] } object.');
        }

        if (testCases.length + list.length > MAX_TEST_CASES) {
          throw new Error(
            `Import exceeds the ${MAX_TEST_CASES}-test limit. Existing tests were preserved.`
          );
        }

        if (list.some(tc => !tc || typeof tc !== 'object' || Array.isArray(tc))) {
          throw new Error('Each imported test case must be an object.');
        }

        const usedIds = new Set(testCases.map(tc => tc.id));

        const sanitized = list.map((tc, idx) => {
          let id = `tc-imp-${Date.now()}-${generation}-${idx}`;

          while (usedIds.has(id)) {
            id += '-next';
          }

          usedIds.add(id);

          return {
            id,
            name: String(tc.name || `Imported Test ${idx + 1}`).slice(0, 80),
            stdin: String(tc.stdin ?? tc.rawInput ?? ''),
            expectedOutput: String(tc.expectedOutput ?? ''),
            comparisonMode: Object.hasOwn(
              COMPARISON_MODE_LABELS,
              tc.comparisonMode
            ) ? tc.comparisonMode : 'trim-trailing',
            tolerance:
              typeof tc.tolerance === 'number' &&
              Number.isFinite(tc.tolerance) &&
              tc.tolerance >= 0
                ? tc.tolerance
                : 1e-6,
            selected: tc.selected !== false,
          };
        });

        if (isCurrent()) {
          onUpdateTestCases([...testCases, ...sanitized]);
        }
      } catch (err) {
        if (isCurrent()) {
          setImportError(
            err instanceof Error ? err.message : 'Failed to import test cases.'
          );
        }
      }
    };

    reader.onerror = () => {
      if (isCurrent()) {
        setImportError('Unable to read the test case file.');
      }
    };

    reader.onabort = () => {
      if (isCurrent()) {
        setImportError('Test case import was cancelled.');
      }
    };

    try {
      reader.readAsText(file);
    } catch {
      if (isCurrent()) {
        setImportError('Unable to read the test case file.');
      }
    }
  };

  const resultMap = new Map();
  if (Array.isArray(testReport?.results)) {
    for (const r of testReport.results) {
      if (r && typeof r === 'object' && r.id != null) {
        resultMap.set(r.id, r);
      }
    }
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#30363D] light:border-slate-200">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAdd}
            disabled={running || atCapacity}
            className="px-2 py-1 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 hover:border-cyan-500/60 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Test</span>
          </button>
          {running ? (
            <button
              type="button"
              onClick={onCancelTests}
              className="px-2.5 py-1 rounded bg-rose-600 text-white hover:bg-rose-500 flex items-center gap-1"
            >
              <Square className="w-3 h-3" />
              <span>Cancel Batch</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!executable || selectedCount === 0}
              onClick={onRunSelectedTests}
              className="px-2.5 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 flex items-center gap-1"
            >
              <Play className="w-3 h-3" />
              <span>Run Selected ({selectedCount})</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <label className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900 cursor-pointer flex items-center gap-1">
            <Upload className="w-3 h-3" />
            <span>Import</span>
            <input
              type="file"
              aria-label="Import test cases"
              accept=".json,application/json"
              onChange={handleImport}
              disabled={running || atCapacity}
              className="hidden"
            />
          </label>
          <button
            type="button"
            disabled={testCases.length === 0}
            onClick={handleExport}
            className="px-2 py-1 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900 disabled:opacity-40 flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {atCapacity && (
        <p className="text-amber-400" role="status">
          Test case limit reached (50). Delete a test to add another.
        </p>
      )}

      {importError && (
        <div role="alert" className="p-2 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700">
          {importError}
        </div>
      )}

      {testCases.length === 0 ? (
        <p className="text-[#8B949E] py-2">
          No custom project test cases yet. Click &ldquo;Add Test&rdquo; to create custom stdin/expected output assertions, or use Submit for built-in curriculum suites.
        </p>
      ) : (
        <div className="space-y-2">
          {testCases.map((tc, idx) => {
            const res = resultMap.get(tc.id);
            const isEditing = editingId === tc.id;
            return (
              <div
                key={tc.id}
                className="p-2 rounded border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      aria-label={`Select ${tc.name}`}
                      checked={tc.selected !== false}
                      disabled={running}
                      onChange={(e) => handleUpdate(tc.id, { selected: e.target.checked })}
                    />
                    <span className="font-medium text-[#E6EDF3] light:text-slate-900 truncate">{tc.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-200 text-[#8B949E] light:text-slate-600">
                      {COMPARISON_MODE_LABELS[tc.comparisonMode] || tc.comparisonMode}
                    </span>
                    {res && (
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          res.passed
                            ? 'bg-emerald-500/15 text-emerald-300 light:text-emerald-700'
                            : 'bg-rose-500/15 text-rose-300 light:text-rose-700'
                        }`}
                      >
                        {res.passed ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{res.passed ? 'Passed' : res.status || 'Failed'}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!executable || running}
                      onClick={() => onRunSingleTest(tc)}
                      className="px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 text-emerald-400 light:text-emerald-700 hover:bg-[#212830] disabled:opacity-40"
                      title="Run this test"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : tc.id)}
                      disabled={running}
                      className="px-1.5 py-0.5 rounded border border-[#30363D] light:border-slate-300 text-[#8B949E] hover:text-[#E6EDF3]"
                    >
                      {isEditing ? 'Done' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={running || idx === 0}
                      className="p-1 text-[#8B949E] hover:text-[#E6EDF3] disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={running || idx === testCases.length - 1}
                      className="p-1 text-[#8B949E] hover:text-[#E6EDF3] disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(tc)}
                      disabled={running || atCapacity}
                      className="p-1 text-[#8B949E] hover:text-[#E6EDF3]"
                      title="Duplicate test"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tc.id)}
                      disabled={running}
                      className="p-1 text-[#8B949E] hover:text-rose-400"
                      title="Delete test"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-[#212830] light:border-slate-200">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#8B949E]">Test Name</span>
                      <input
                        type="text"
                        value={tc.name}
                        maxLength={80}
                        disabled={running}
                        onChange={(e) => handleUpdate(tc.id, { name: e.target.value })}
                        className="w-full px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#8B949E]">Comparison Mode</span>
                      <select
                        value={tc.comparisonMode || 'trim-trailing'}
                        disabled={running}
                        onChange={(e) => handleUpdate(tc.id, { comparisonMode: e.target.value })}
                        className="w-full px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
                      >
                        <option value="trim-trailing">Ignore trailing whitespace</option>
                        <option value="exact">Exact output</option>
                        <option value="normalize-whitespace">Whitespace-normalized</option>
                        <option value="numeric-tolerance">Numeric tolerance (1e-6)</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#8B949E]">Standard Input (stdin)</span>
                      <textarea
                        rows={3}
                        value={tc.stdin}
                        disabled={running}
                        onChange={(e) => handleUpdate(tc.id, { stdin: e.target.value })}
                        className="w-full px-2 py-1 rounded font-mono bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] text-[#8B949E]">Expected Output</span>
                      <textarea
                        rows={3}
                        value={tc.expectedOutput}
                        disabled={running}
                        onChange={(e) => handleUpdate(tc.id, { expectedOutput: e.target.value })}
                        className="w-full px-2 py-1 rounded font-mono bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
                      />
                    </label>
                  </div>
                )}

                {res && !res.passed && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                    <div className="p-1.5 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200">
                      <div className="text-[#8B949E] mb-0.5">Expected:</div>
                      <pre className="whitespace-pre-wrap text-emerald-300 light:text-emerald-700">{res.expectedOutput || '(empty)'}</pre>
                    </div>
                    <div className="p-1.5 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-200">
                      <div className="text-[#8B949E] mb-0.5">Actual:</div>
                      <pre className="whitespace-pre-wrap text-rose-300 light:text-rose-700">{res.actualOutput || res.error || '(empty)'}</pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
