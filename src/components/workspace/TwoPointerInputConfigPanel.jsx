import { useEffect, useState } from 'react';
import { Sliders, AlertCircle, ArrowUpDown, Shuffle } from 'lucide-react';
import {
  validateSingleTwoPointerInput,
  validateDualTwoPointerInput,
} from '../../engine/twoPointerContract.js';
import { generateTwoPointerDataset } from '../../algorithms/twoPointers/twoPointerAdapterHelpers.js';

/**
 * TwoPointerInputConfigPanel
 * Supports single array, dual arrays (arrayA / arrayB), target sum / element,
 * threshold pivot, algorithm-specific strategy toggles, presets, deterministic seed generator,
 * and an explicit "Sort Input Ascending" action when sorted inputs are required.
 */
export function TwoPointerInputConfigPanel({
  currentInput = {},
  onApplyInput,
  disabled = false,
  presets = null,
  inputConstraints = {},
}) {
  const isDual = Boolean(inputConstraints?.supportsDualArrays);
  const maxSize = typeof inputConstraints?.maxSize === 'number' ? inputConstraints.maxSize : 50;

  const [arrayText, setArrayText] = useState(() =>
    Array.isArray(currentInput?.array) ? currentInput.array.join(', ') : ''
  );
  const [arrayAText, setArrayAText] = useState(() =>
    Array.isArray(currentInput?.arrayA) ? currentInput.arrayA.join(', ') : ''
  );
  const [arrayBText, setArrayBText] = useState(() =>
    Array.isArray(currentInput?.arrayB) ? currentInput.arrayB.join(', ') : ''
  );
  const [targetText, setTargetText] = useState(() =>
    currentInput?.target !== undefined ? String(currentInput.target) : '0'
  );
  const [pivotText, setPivotText] = useState(() =>
    currentInput?.pivot !== undefined ? String(currentInput.pivot) : '5'
  );
  const [findAllPairs, setFindAllPairs] = useState(() => Boolean(currentInput?.findAllPairs));
  const [strategy, setStrategy] = useState(() => currentInput?.strategy || 'fill-tail');
  const [variant, setVariant] = useState(() => currentInput?.variant || 'dnf');

  const [genSize, setGenSize] = useState(() => Math.min(12, maxSize));
  const [genSeed, setGenSeed] = useState(42);
  const [errorMessage, setErrorMessage] = useState(null);
  const [requiresSortedPrompt, setRequiresSortedPrompt] = useState(false);

  useEffect(() => {
    if (isDual) {
      if (Array.isArray(currentInput?.arrayA)) setArrayAText(currentInput.arrayA.join(', '));
      if (Array.isArray(currentInput?.arrayB)) setArrayBText(currentInput.arrayB.join(', '));
    } else if (Array.isArray(currentInput?.array)) {
      setArrayText(currentInput.array.join(', '));
    }
    if (currentInput?.target !== undefined) setTargetText(String(currentInput.target));
    if (currentInput?.pivot !== undefined) setPivotText(String(currentInput.pivot));
    if (currentInput?.findAllPairs !== undefined) setFindAllPairs(Boolean(currentInput.findAllPairs));
    if (currentInput?.strategy !== undefined) setStrategy(currentInput.strategy);
    if (currentInput?.variant !== undefined) setVariant(currentInput.variant);
    setGenSize((prev) => Math.min(prev, maxSize));
    setErrorMessage(null);
    setRequiresSortedPrompt(false);
  }, [currentInput, isDual, maxSize]);

  const parseArrayText = (raw) => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return [];
    const parts = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '');
    return parts.map(Number);
  };

  const buildPayloadFromValues = (vals) => {
    if (isDual) {
      return { arrayA: vals.arrayA, arrayB: vals.arrayB };
    }
    const payload = { array: vals.array };
    if (inputConstraints?.supportsTarget) {
      payload.target = Number(targetText);
    }
    if (inputConstraints?.supportsPivot) {
      payload.pivot = Number(pivotText);
    }
    if (inputConstraints?.supportsAllPairsMode) {
      payload.findAllPairs = findAllPairs;
    }
    if (inputConstraints?.supportsMoveZeroesStrategy) {
      payload.strategy = strategy;
    }
    if (inputConstraints?.supportsDutchFlagPreset) {
      payload.variant = variant;
    }
    return payload;
  };

  const validateAndApply = (payload) => {
    const validation = isDual
      ? validateDualTwoPointerInput({
          arrayA: payload.arrayA,
          arrayB: payload.arrayB,
          constraints: inputConstraints,
        })
      : validateSingleTwoPointerInput({
          array: payload.array,
          target: payload.target,
          pivot: payload.pivot,
          constraints: inputConstraints,
        });

    if (!validation.valid) {
      setErrorMessage(validation.error);
      setRequiresSortedPrompt(Boolean(validation.requiresSortedAction));
      return false;
    }

    setErrorMessage(null);
    setRequiresSortedPrompt(false);
    onApplyInput && onApplyInput(payload);
    return true;
  };

  const handleApply = (e) => {
    e.preventDefault();
    const payload = isDual
      ? buildPayloadFromValues({
          arrayA: parseArrayText(arrayAText),
          arrayB: parseArrayText(arrayBText),
        })
      : buildPayloadFromValues({
          array: parseArrayText(arrayText),
        });
    validateAndApply(payload);
  };

  const handleExplicitSortAscending = () => {
    if (isDual) {
      const a = parseArrayText(arrayAText).sort((x, y) => x - y);
      const b = parseArrayText(arrayBText).sort((x, y) => x - y);
      setArrayAText(a.join(', '));
      setArrayBText(b.join(', '));
      validateAndApply(buildPayloadFromValues({ arrayA: a, arrayB: b }));
      return;
    }
    const sorted = parseArrayText(arrayText).sort((x, y) => x - y);
    setArrayText(sorted.join(', '));
    validateAndApply(buildPayloadFromValues({ array: sorted }));
  };

  const handleGenerateSeeded = () => {
    const safeSize = Math.max(0, Math.min(maxSize, Number(genSize) || 10));
    const seed = Number(genSeed) || 42;
    if (isDual) {
      const a = generateTwoPointerDataset('sorted', Math.min(maxSize, Math.ceil(safeSize / 2)), seed);
      const b = generateTwoPointerDataset(
        'sorted',
        Math.min(maxSize, Math.floor(safeSize / 2)),
        seed + 17
      );
      setArrayAText(a.join(', '));
      setArrayBText(b.join(', '));
      validateAndApply(buildPayloadFromValues({ arrayA: a, arrayB: b }));
      return;
    }

    let kind = 'unsorted';
    if (inputConstraints?.requiresDutchFlagValues) {
      kind = 'dutchFlag';
    } else if (inputConstraints?.requiresNonNegative) {
      kind = 'nonNegativeHeights';
    } else if (inputConstraints?.supportsMoveZeroesStrategy) {
      kind = 'zerosHeavy';
    } else if (inputConstraints?.requiresSorted) {
      kind = 'sorted';
    }

    const generated = generateTwoPointerDataset(kind, safeSize, seed);
    setArrayText(generated.join(', '));
    validateAndApply(buildPayloadFromValues({ array: generated }));
  };

  return (
    <div
      data-testid="two-pointer-input-config-panel"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D]/40 pb-2">
        <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>Two-Pointer Input &amp; Dataset Controls</span>
        </div>
        {inputConstraints?.restrictionNote && (
          <span className="text-[11px] font-mono text-[#8B949E]">
            {inputConstraints.restrictionNote}
          </span>
        )}
      </div>

      {/* Presets */}
      {Array.isArray(presets) && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#8B949E] mr-1">Presets:</span>
          {presets.map((preset, idx) => (
            <button
              key={`${preset.label}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => validateAndApply(preset.input)}
              className="px-2 py-1 rounded text-[11px] font-mono bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F6F8FA] border border-[#30363D] hover:border-indigo-400 text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] transition-colors disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Custom Input Form */}
      <form onSubmit={handleApply} className="space-y-3">
        {isDual ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-mono text-[#8B949E]">Array A (sorted ascending)</span>
              <input
                type="text"
                data-testid="tp-array-a-input"
                value={arrayAText}
                onChange={(e) => setArrayAText(e.target.value)}
                disabled={disabled}
                className="w-full px-3 py-1.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-mono text-[#8B949E]">Array B (sorted ascending)</span>
              <input
                type="text"
                data-testid="tp-array-b-input"
                value={arrayBText}
                onChange={(e) => setArrayBText(e.target.value)}
                disabled={disabled}
                className="w-full px-3 py-1.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
              />
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label
              className={`block space-y-1 ${
                inputConstraints?.supportsTarget || inputConstraints?.supportsPivot
                  ? 'md:col-span-8'
                  : 'md:col-span-12'
              }`}
            >
              <span className="text-[11px] font-mono text-[#8B949E]">
                Input Array (comma-separated, max {maxSize})
              </span>
              <input
                type="text"
                data-testid="tp-array-input"
                value={arrayText}
                onChange={(e) => setArrayText(e.target.value)}
                disabled={disabled}
                className="w-full px-3 py-1.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
              />
            </label>

            {inputConstraints?.supportsTarget && (
              <label className="block space-y-1 md:col-span-4">
                <span className="text-[11px] font-mono text-[#8B949E]">Target Value</span>
                <input
                  type="number"
                  data-testid="tp-target-input"
                  value={targetText}
                  onChange={(e) => setTargetText(e.target.value)}
                  disabled={disabled}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}

            {inputConstraints?.supportsPivot && (
              <label className="block space-y-1 md:col-span-4">
                <span className="text-[11px] font-mono text-[#8B949E]">Pivot Threshold</span>
                <input
                  type="number"
                  data-testid="tp-pivot-input"
                  value={pivotText}
                  onChange={(e) => setPivotText(e.target.value)}
                  disabled={disabled}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-xs font-mono text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}
          </div>
        )}

        {/* Option Controls + Apply */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            {inputConstraints?.supportsAllPairsMode && (
              <label className="inline-flex items-center space-x-2 text-xs text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] cursor-pointer">
                <input
                  type="checkbox"
                  checked={findAllPairs}
                  onChange={(e) => setFindAllPairs(e.target.checked)}
                  disabled={disabled}
                  className="rounded border-[#30363D]"
                />
                <span>Collect all unique matching pairs</span>
              </label>
            )}

            {inputConstraints?.supportsMoveZeroesStrategy && (
              <label className="inline-flex items-center space-x-2 text-xs font-mono text-[#8B949E]">
                <span>Strategy:</span>
                <select
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value)}
                  disabled={disabled}
                  className="px-2 py-1 rounded bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
                >
                  <option value="fill-tail">Fill-Tail (Canonical C99)</option>
                  <option value="single-pass-swap">Single-Pass Swap</option>
                </select>
              </label>
            )}

            {inputConstraints?.supportsDutchFlagPreset && (
              <label className="inline-flex items-center space-x-2 text-xs font-mono text-[#8B949E]">
                <span>Framing:</span>
                <select
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                  disabled={disabled}
                  className="px-2 py-1 rounded bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
                >
                  <option value="dnf">Dutch National Flag (0/1/2)</option>
                  <option value="sort-colors">Sort Colors (LeetCode 75)</option>
                </select>
              </label>
            )}

            <div className="flex items-center gap-1.5 text-xs font-mono">
              <span className="text-[#8B949E]">Seeded n=</span>
              <input
                type="number"
                min={0}
                max={maxSize}
                value={genSize}
                onChange={(e) => setGenSize(Number(e.target.value))}
                disabled={disabled}
                className="w-14 px-2 py-1 rounded bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
              />
              <span className="text-[#8B949E]">seed=</span>
              <input
                type="number"
                value={genSeed}
                onChange={(e) => setGenSeed(Number(e.target.value))}
                disabled={disabled}
                className="w-14 px-2 py-1 rounded bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]"
              />
              <button
                type="button"
                disabled={disabled}
                onClick={handleGenerateSeeded}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-[#1C2128] light:bg-white border border-[#30363D] light:border-[#D0D7DE] hover:border-cyan-400 text-cyan-300 light:text-cyan-700 text-xs transition-colors"
              >
                <Shuffle className="w-3 h-3" />
                <span>Generate</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={disabled}
            data-testid="tp-apply-btn"
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            Apply Input
          </button>
        </div>
      </form>

      {errorMessage && (
        <div
          data-testid="tp-input-error"
          className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs text-rose-300 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          {requiresSortedPrompt && (
            <button
              type="button"
              data-testid="tp-sort-ascending-btn"
              onClick={handleExplicitSortAscending}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort Input Ascending</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
