import { useEffect, useState } from 'react';
import { Code2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { AdvancedAlgorithmId, ADVANCED_LIMITS } from '../../algorithms/advanced/contracts.js';

const baseInputClass =
  'rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2.5 py-1.5 text-xs font-mono text-[#E6EDF3] light:text-slate-900 outline-none focus:border-cyan-500 transition-colors';
const fieldClass = `w-full ${baseInputClass}`;
const labelClass = 'block text-[11px] font-mono text-[#8B949E] light:text-slate-600 mb-1';

function parseNumList(raw) {
  if (!String(raw).trim()) return [];
  return String(raw)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((v) => Number(v));
}

function formatNumList(arr) {
  return Array.isArray(arr) ? arr.join(', ') : '';
}

function TableEditor({ title, columns, rows, onChangeRows, onAddRow, addLabel }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className={labelClass}>{title}</span>
        <button
          type="button"
          onClick={onAddRow}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#2B313A] light:border-slate-300 text-[11px] font-mono text-cyan-400 light:text-cyan-700 hover:bg-[#1C2128] light:hover:bg-slate-100"
        >
          <Plus className="w-3 h-3" />
          <span>{addLabel}</span>
        </button>
      </div>
      <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            {columns.map((col) => (
              <input
                key={col.key}
                type={col.type || 'text'}
                aria-label={`${col.label} row ${idx + 1}`}
                placeholder={col.label}
                value={row[col.key] ?? ''}
                onChange={(e) => {
                  const val =
                    col.type === 'number'
                      ? e.target.value === ''
                        ? ''
                        : Number(e.target.value)
                      : e.target.value;
                  const next = rows.map((r, i) => (i === idx ? { ...r, [col.key]: val } : r));
                  onChangeRows(next);
                }}
                className={`${baseInputClass} ${col.width ? `${col.width} shrink-0` : 'flex-1 min-w-[3.25rem]'}`}
              />
            ))}
            <button
              type="button"
              onClick={() => onChangeRows(rows.filter((_, i) => i !== idx))}
              disabled={rows.length <= 1}
              aria-label={`Remove row ${idx + 1}`}
              className="p-1.5 rounded text-[#8B949E] hover:text-rose-400 disabled:opacity-30 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Structured graphical input editors for all 25 Phase 06 Advanced Algorithms,
 * with an optional collapsible Advanced JSON editor.
 */
export function AdvancedInputConfigPanel({
  algorithmId,
  value,
  error,
  onApply,
  onReset,
}) {
  const [draft, setDraft] = useState(() => value || {});
  const [listTextA, setListTextA] = useState('');
  const [listTextB, setListTextB] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(value || {}, null, 2));
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    const next = value || {};
    setDraft(next);
    setJsonText(JSON.stringify(next, null, 2));
    setLocalError(null);

    if (next.items && Array.isArray(next.items) && typeof next.items[0] !== 'object') {
      setListTextA(formatNumList(next.items));
    } else if (next.candidates) {
      setListTextA(formatNumList(next.candidates));
    } else if (next.nums) {
      setListTextA(formatNumList(next.nums));
    } else if (next.coins) {
      setListTextA(formatNumList(next.coins));
    } else if (next.dims) {
      setListTextA(formatNumList(next.dims));
    } else if (next.prices) {
      setListTextA(formatNumList(next.prices));
    } else if (next.arrivals) {
      setListTextA(formatNumList(next.arrivals));
      setListTextB(formatNumList(next.departures));
    } else {
      setListTextA('');
      setListTextB('');
    }
  }, [algorithmId, value]);

  const commitDraft = (nextObj) => {
    setLocalError(null);
    setDraft(nextObj);
    setJsonText(JSON.stringify(nextObj, null, 2));
    onApply(nextObj);
  };

  const handleApplyStructured = (e) => {
    e?.preventDefault();
    setLocalError(null);
    let next = { ...draft };

    if (
      algorithmId === AdvancedAlgorithmId.RECURSIVE_SUBSETS ||
      algorithmId === AdvancedAlgorithmId.PERMUTATIONS ||
      algorithmId === AdvancedAlgorithmId.SUBSET_SUM
    ) {
      const nums = parseNumList(listTextA);
      if (nums.some((n) => !Number.isFinite(n))) {
        setLocalError('Items must be valid numbers.');
        return;
      }
      next = { ...next, items: nums };
    } else if (algorithmId === AdvancedAlgorithmId.COMBINATION_SUM) {
      const nums = parseNumList(listTextA);
      if (nums.some((n) => !Number.isFinite(n))) {
        setLocalError('Candidates must be valid numbers.');
        return;
      }
      next = { ...next, candidates: nums };
    } else if (
      algorithmId === AdvancedAlgorithmId.JUMP_GAME ||
      algorithmId === AdvancedAlgorithmId.LIS
    ) {
      const nums = parseNumList(listTextA);
      if (nums.some((n) => !Number.isFinite(n))) {
        setLocalError('Sequence must contain valid numbers.');
        return;
      }
      next = { ...next, nums };
    } else if (
      algorithmId === AdvancedAlgorithmId.COIN_CHANGE_MIN ||
      algorithmId === AdvancedAlgorithmId.COIN_CHANGE_COUNT
    ) {
      const nums = parseNumList(listTextA);
      if (nums.some((n) => !Number.isFinite(n))) {
        setLocalError('Coin denominations must be valid numbers.');
        return;
      }
      next = { ...next, coins: nums };
    } else if (algorithmId === AdvancedAlgorithmId.MATRIX_CHAIN) {
      const nums = parseNumList(listTextA);
      if (nums.some((n) => !Number.isFinite(n))) {
        setLocalError('Dimensions must be valid numbers.');
        return;
      }
      next = { ...next, dims: nums };
    } else if (algorithmId === AdvancedAlgorithmId.ROD_CUTTING) {
      const nums = parseNumList(listTextA);
      if (nums.some((n) => !Number.isFinite(n))) {
        setLocalError('Prices must be valid numbers.');
        return;
      }
      next = { ...next, prices: nums };
    } else if (algorithmId === AdvancedAlgorithmId.MINIMUM_PLATFORMS) {
      const arr = parseNumList(listTextA);
      const dep = parseNumList(listTextB);
      if (arr.some((n) => !Number.isFinite(n)) || dep.some((n) => !Number.isFinite(n))) {
        setLocalError('Arrival and departure times must be valid numbers.');
        return;
      }
      next = { ...next, arrivals: arr, departures: dep };
    }

    commitDraft(next);
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setLocalError('Invalid JSON input format.');
        return;
      }
      commitDraft(parsed);
    } catch {
      setLocalError('Invalid JSON input format.');
    }
  };

  const renderStructuredFields = () => {
    switch (algorithmId) {
      case AdvancedAlgorithmId.FIB_RECURSION:
      case AdvancedAlgorithmId.FIB_DP: {
        const max =
          algorithmId === AdvancedAlgorithmId.FIB_RECURSION
            ? ADVANCED_LIMITS.MAX_FIB_RECURSIVE
            : ADVANCED_LIMITS.MAX_FIB_DP;
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-fib-n" className={labelClass}>
                Fibonacci Index n (0 – {max})
              </label>
              <input
                id="adv-fib-n"
                type="number"
                min={0}
                max={max}
                value={draft.n ?? 0}
                onChange={(e) => setDraft({ ...draft, n: Number(e.target.value) })}
                className={fieldClass}
              />
            </div>
          </div>
        );
      }

      case AdvancedAlgorithmId.TOWER_OF_HANOI:
        return (
          <div>
            <label htmlFor="adv-hanoi-disks" className={labelClass}>
              Disk Count (1 – {ADVANCED_LIMITS.MAX_HANOI_DISKS})
            </label>
            <input
              id="adv-hanoi-disks"
              type="number"
              min={1}
              max={ADVANCED_LIMITS.MAX_HANOI_DISKS}
              value={draft.disks ?? 3}
              onChange={(e) => setDraft({ ...draft, disks: Number(e.target.value) })}
              className={fieldClass}
            />
          </div>
        );

      case AdvancedAlgorithmId.N_QUEENS:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-queens-n" className={labelClass}>
                Board Size N (1 – {ADVANCED_LIMITS.MAX_QUEENS})
              </label>
              <input
                id="adv-queens-n"
                type="number"
                min={1}
                max={ADVANCED_LIMITS.MAX_QUEENS}
                value={draft.n ?? 4}
                onChange={(e) => setDraft({ ...draft, n: Number(e.target.value) })}
                className={fieldClass}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-mono text-[#E6EDF3] light:text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.findAll)}
                onChange={(e) => setDraft({ ...draft, findAll: e.target.checked })}
                className="accent-cyan-400"
              />
              <span>Enumerate all solutions (capped)</span>
            </label>
          </div>
        );

      case AdvancedAlgorithmId.RECURSIVE_SUBSETS:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-subsets-items" className={labelClass}>
                Elements (comma-separated, max {ADVANCED_LIMITS.MAX_SUBSET_ITEMS})
              </label>
              <input
                id="adv-subsets-items"
                type="text"
                value={listTextA}
                onChange={(e) => setListTextA(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-subsets-target" className={labelClass}>
                Optional Highlight Sum Target
              </label>
              <input
                id="adv-subsets-target"
                type="number"
                value={draft.target ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    target: e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
                placeholder="Optional"
                className={fieldClass}
              />
            </div>
          </div>
        );

      case AdvancedAlgorithmId.PERMUTATIONS:
      case AdvancedAlgorithmId.JUMP_GAME:
      case AdvancedAlgorithmId.LIS: {
        const lbl =
          algorithmId === AdvancedAlgorithmId.PERMUTATIONS
            ? `Items (max ${ADVANCED_LIMITS.MAX_PERMUTATION_ITEMS})`
            : algorithmId === AdvancedAlgorithmId.JUMP_GAME
              ? 'Max Jump Lengths (non-negative integers)'
              : 'Integer Sequence';
        return (
          <div>
            <label htmlFor="adv-single-list" className={labelClass}>
              {lbl}
            </label>
            <input
              id="adv-single-list"
              type="text"
              value={listTextA}
              onChange={(e) => setListTextA(e.target.value)}
              className={fieldClass}
            />
          </div>
        );
      }

      case AdvancedAlgorithmId.COMBINATION_SUM:
      case AdvancedAlgorithmId.SUBSET_SUM: {
        const isComb = algorithmId === AdvancedAlgorithmId.COMBINATION_SUM;
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-sum-list" className={labelClass}>
                {isComb ? 'Positive Candidates (comma-separated)' : 'Items (non-negative integers)'}
              </label>
              <input
                id="adv-sum-list"
                type="text"
                value={listTextA}
                onChange={(e) => setListTextA(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-sum-target" className={labelClass}>
                Target Sum
              </label>
              <input
                id="adv-sum-target"
                type="number"
                value={draft.target ?? 0}
                onChange={(e) => setDraft({ ...draft, target: Number(e.target.value) })}
                className={fieldClass}
              />
            </div>
          </div>
        );
      }

      case AdvancedAlgorithmId.COIN_CHANGE_MIN:
      case AdvancedAlgorithmId.COIN_CHANGE_COUNT:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-coins" className={labelClass}>
                Coin Denominations (positive integers)
              </label>
              <input
                id="adv-coins"
                type="text"
                value={listTextA}
                onChange={(e) => setListTextA(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-amount" className={labelClass}>
                Target Amount (0 – {ADVANCED_LIMITS.MAX_DP_CAPACITY})
              </label>
              <input
                id="adv-amount"
                type="number"
                min={0}
                max={ADVANCED_LIMITS.MAX_DP_CAPACITY}
                value={draft.amount ?? 0}
                onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })}
                className={fieldClass}
              />
            </div>
          </div>
        );

      case AdvancedAlgorithmId.MATRIX_CHAIN: {
        const parsedDims = parseNumList(listTextA).filter((n) => Number.isFinite(n) && n > 0);
        return (
          <div className="space-y-2">
            <div>
              <label htmlFor="adv-dims" className={labelClass}>
                Matrix Dimensions Chain p0, p1, ..., pn (3 – {ADVANCED_LIMITS.MAX_MATRIX_CHAIN + 1} values)
              </label>
              <input
                id="adv-dims"
                type="text"
                value={listTextA}
                onChange={(e) => setListTextA(e.target.value)}
                className={fieldClass}
              />
            </div>
            {parsedDims.length >= 2 && (
              <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
                Chain:{' '}
                {parsedDims
                  .slice(0, -1)
                  .map((d, i) => `M${i + 1}(${d}×${parsedDims[i + 1]})`)
                  .join(' · ')}
              </div>
            )}
          </div>
        );
      }

      case AdvancedAlgorithmId.ROD_CUTTING:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-rod-len" className={labelClass}>
                Rod Length n
              </label>
              <input
                id="adv-rod-len"
                type="number"
                min={1}
                max={12}
                value={draft.length ?? 4}
                onChange={(e) => setDraft({ ...draft, length: Number(e.target.value) })}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-rod-prices" className={labelClass}>
                Prices for Lengths 1..n (comma-separated)
              </label>
              <input
                id="adv-rod-prices"
                type="text"
                value={listTextA}
                onChange={(e) => setListTextA(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>
        );

      case AdvancedAlgorithmId.LCS:
      case AdvancedAlgorithmId.EDIT_DISTANCE:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-str-a" className={labelClass}>
                First String (max {ADVANCED_LIMITS.MAX_STRING_LEN} chars)
              </label>
              <input
                id="adv-str-a"
                type="text"
                value={draft.strA ?? ''}
                onChange={(e) => setDraft({ ...draft, strA: e.target.value })}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-str-b" className={labelClass}>
                Second String (max {ADVANCED_LIMITS.MAX_STRING_LEN} chars)
              </label>
              <input
                id="adv-str-b"
                type="text"
                value={draft.strB ?? ''}
                onChange={(e) => setDraft({ ...draft, strB: e.target.value })}
                className={fieldClass}
              />
            </div>
          </div>
        );

      case AdvancedAlgorithmId.MINIMUM_PLATFORMS:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-arrivals" className={labelClass}>
                Arrival Times (HHMM integers)
              </label>
              <input
                id="adv-arrivals"
                type="text"
                value={listTextA}
                onChange={(e) => setListTextA(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-departures" className={labelClass}>
                Departure Times (HHMM integers)
              </label>
              <input
                id="adv-departures"
                type="text"
                value={listTextB}
                onChange={(e) => setListTextB(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>
        );

      case AdvancedAlgorithmId.SUDOKU_SOLVER: {
        const board = Array.isArray(draft.board) ? draft.board : [];
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={labelClass}>9×9 Sudoku Clue Grid (0 = blank)</span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    board: Array.from({ length: 9 }, () => Array(9).fill(0)),
                  })
                }
                className="text-[11px] font-mono text-[#8B949E] hover:text-cyan-400"
              >
                Clear Grid
              </button>
            </div>
            <div className="grid grid-cols-9 gap-0.5 bg-[#0D1117] light:bg-slate-100 p-1.5 rounded-lg border border-[#2B313A] light:border-slate-300">
              {board.map((row, r) =>
                row.map((cell, c) => (
                  <input
                    key={`${r}-${c}`}
                    type="number"
                    min={0}
                    max={9}
                    aria-label={`Sudoku row ${r + 1} col ${c + 1}`}
                    value={cell}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(9, Number(e.target.value) || 0));
                      const nextBoard = board.map((rw, ri) =>
                        ri === r ? rw.map((cv, ci) => (ci === c ? v : cv)) : rw
                      );
                      setDraft({ ...draft, board: nextBoard });
                    }}
                    className="w-full h-7 text-center text-[11px] font-mono rounded bg-[#141920] light:bg-white border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
                  />
                ))
              )}
            </div>
          </div>
        );
      }

      case AdvancedAlgorithmId.RAT_IN_A_MAZE: {
        const maze = Array.isArray(draft.maze) ? draft.maze : [];
        const rows = maze.length;
        const cols = maze[0]?.length || 0;
        const resizeMaze = (nextDim) => {
          const d = Math.max(2, Math.min(7, nextDim));
          const next = Array.from({ length: d }, (_, r) =>
            Array.from({ length: d }, (_, c) => (maze[r]?.[c] !== undefined ? maze[r][c] : 1))
          );
          next[0][0] = 1;
          next[d - 1][d - 1] = 1;
          setDraft({ maze: next });
        };
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className={labelClass}>Maze Grid (click cells to toggle wall/open)</span>
              <select
                aria-label="Maze size"
                value={rows}
                onChange={(e) => resizeMaze(Number(e.target.value))}
                className="px-2 py-1 rounded bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[11px] font-mono text-[#E6EDF3] light:text-slate-900"
              >
                {[3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    {d}×{d}
                  </option>
                ))}
              </select>
            </div>
            <div
              className="grid gap-1 w-fit"
              style={{ gridTemplateColumns: `repeat(${Math.max(1, cols)}, minmax(0, 2.25rem))` }}
            >
              {maze.map((row, r) =>
                row.map((cell, c) => {
                  const locked = (r === 0 && c === 0) || (r === rows - 1 && c === cols - 1);
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        const nextMaze = maze.map((rw, ri) =>
                          ri === r ? rw.map((cv, ci) => (ci === c ? (cv === 1 ? 0 : 1) : cv)) : rw
                        );
                        setDraft({ maze: nextMaze });
                      }}
                      className={`h-8 rounded border text-[11px] font-mono font-bold transition-colors ${
                        locked
                          ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 light:text-cyan-700'
                          : cell === 1
                            ? 'border-[#2B313A] light:border-slate-300 bg-[#141920] light:bg-white text-emerald-400 light:text-emerald-700 hover:border-cyan-400'
                            : 'border-[#21262D] light:border-slate-300 bg-[#090D12] light:bg-slate-200 text-[#8B949E]'
                      }`}
                    >
                      {r === 0 && c === 0 ? 'S' : r === rows - 1 && c === cols - 1 ? 'E' : cell}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );
      }

      case AdvancedAlgorithmId.WORD_SEARCH: {
        const grid = Array.isArray(draft.grid) ? draft.grid : [];
        const rowsText = grid.map((r) => r.join('')).join('\n');
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-ws-word" className={labelClass}>
                Target Word
              </label>
              <input
                id="adv-ws-word"
                type="text"
                value={draft.word ?? ''}
                onChange={(e) => setDraft({ ...draft, word: e.target.value.toUpperCase() })}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adv-ws-grid" className={labelClass}>
                Character Grid (one row per line)
              </label>
              <textarea
                id="adv-ws-grid"
                rows={4}
                value={rowsText}
                onChange={(e) => {
                  const lines = e.target.value
                    .split('\n')
                    .map((l) => l.trim().toUpperCase().split(''))
                    .filter((l) => l.length > 0);
                  if (lines.length > 0) {
                    setDraft({ ...draft, grid: lines });
                  }
                }}
                className={fieldClass}
              />
            </div>
          </div>
        );
      }

      case AdvancedAlgorithmId.ACTIVITY_SELECTION:
        return (
          <TableEditor
            title="Activities (ID, Start, Finish)"
            columns={[
              { key: 'id', label: 'ID', width: 'w-14' },
              { key: 'start', label: 'Start', type: 'number' },
              { key: 'finish', label: 'Finish', type: 'number' },
            ]}
            rows={draft.activities || []}
            onChangeRows={(activities) => setDraft({ ...draft, activities })}
            onAddRow={() => {
              const rows = draft.activities || [];
              setDraft({
                ...draft,
                activities: [...rows, { id: `A${rows.length + 1}`, start: 1, finish: 3 }],
              });
            }}
            addLabel="Add Activity"
          />
        );

      case AdvancedAlgorithmId.FRACTIONAL_KNAPSACK:
      case AdvancedAlgorithmId.ZERO_ONE_KNAPSACK:
        return (
          <div className="space-y-3">
            <div>
              <label htmlFor="adv-knapsack-cap" className={labelClass}>
                Knapsack Capacity W (0 – {ADVANCED_LIMITS.MAX_DP_CAPACITY})
              </label>
              <input
                id="adv-knapsack-cap"
                type="number"
                min={0}
                max={ADVANCED_LIMITS.MAX_DP_CAPACITY}
                value={draft.capacity ?? 0}
                onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })}
                className={fieldClass}
              />
            </div>
            <TableEditor
              title="Items (ID, Weight, Value)"
              columns={[
                { key: 'id', label: 'ID', width: 'w-14' },
                { key: 'weight', label: 'Wt', type: 'number' },
                { key: 'value', label: 'Val', type: 'number' },
              ]}
              rows={draft.items || []}
              onChangeRows={(items) => setDraft({ ...draft, items })}
              onAddRow={() => {
                const rows = draft.items || [];
                setDraft({
                  ...draft,
                  items: [...rows, { id: `I${rows.length + 1}`, weight: 2, value: 6 }],
                });
              }}
              addLabel="Add Item"
            />
          </div>
        );

      case AdvancedAlgorithmId.JOB_SEQUENCING:
        return (
          <TableEditor
            title="Jobs (ID, Deadline, Profit)"
            columns={[
              { key: 'id', label: 'ID', width: 'w-14' },
              { key: 'deadline', label: 'Due', type: 'number' },
              { key: 'profit', label: 'Profit', type: 'number' },
            ]}
            rows={draft.jobs || []}
            onChangeRows={(jobs) => setDraft({ ...draft, jobs })}
            onAddRow={() => {
              const rows = draft.jobs || [];
              setDraft({
                ...draft,
                jobs: [...rows, { id: `J${rows.length + 1}`, deadline: 2, profit: 30 }],
              });
            }}
            addLabel="Add Job"
          />
        );

      case AdvancedAlgorithmId.HUFFMAN_CODING:
        return (
          <TableEditor
            title="Symbol Frequencies"
            columns={[
              { key: 'symbol', label: 'Sym', width: 'w-16' },
              { key: 'freq', label: 'Frequency', type: 'number' },
            ]}
            rows={draft.frequencies || []}
            onChangeRows={(frequencies) => setDraft({ ...draft, frequencies })}
            onAddRow={() => {
              const rows = draft.frequencies || [];
              const nextChar = String.fromCharCode(97 + (rows.length % 26));
              setDraft({
                ...draft,
                frequencies: [...rows, { symbol: nextChar, freq: 10 }],
              });
            }}
            addLabel="Add Symbol"
          />
        );

      default:
        return null;
    }
  };

  const displayError = localError || error;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
          Structured Input
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-[11px] font-mono text-[#8B949E] hover:text-cyan-400 light:hover:text-cyan-700"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Default</span>
        </button>
      </div>

      <form onSubmit={handleApplyStructured} className="space-y-3">
        {renderStructuredFields()}

        {displayError && (
          <div className="text-xs font-mono text-rose-400 light:text-rose-700 bg-rose-500/10 border border-rose-500/25 rounded-lg p-2">
            {displayError}
          </div>
        )}

        <button
          type="submit"
          className="w-full px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold algolens-press"
        >
          Apply Input &amp; Re-run
        </button>
      </form>

      {/* Optional Advanced JSON Editor */}
      <div className="pt-2 border-t border-[#2B313A] light:border-slate-200 space-y-2">
        <button
          type="button"
          onClick={() => setShowJson((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#8B949E] light:text-slate-600 hover:text-cyan-400 light:hover:text-cyan-700"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>{showJson ? 'Hide Advanced JSON' : 'Edit Raw JSON (Optional)'}</span>
        </button>

        {showJson && (
          <div className="space-y-2">
            <textarea
              rows={7}
              aria-label="Algorithm input JSON"
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className={fieldClass}
            />
            <button
              type="button"
              onClick={handleApplyJson}
              className="w-full px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#10151B] light:bg-slate-100 hover:border-cyan-400 text-xs font-mono font-semibold text-[#E6EDF3] light:text-slate-900"
            >
              Apply JSON Input
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
