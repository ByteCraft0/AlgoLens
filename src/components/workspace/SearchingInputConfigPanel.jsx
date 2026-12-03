import { useEffect, useState } from 'react';
import { Sliders, AlertCircle, ArrowUpDown, Shuffle } from 'lucide-react';
import { validateSearchingInput } from '../../engine/searchingContract.js';
import { createSeededGenerator } from '../../algorithms/sorting/sortingAdapterHelpers.js';

/**
 * SearchingInputConfigPanel
 * Supports 1D array + target, 2D matrix + target, seeded generation,
 * algorithm-specific options (blockSize, startHint, rotation),
 * and explicit user-controlled ascending sort action when required.
 */
export function SearchingInputConfigPanel({
  currentInput = {},
  onApplyInput,
  disabled = false,
  presets = null,
  inputConstraints = {},
}) {
  const isMatrix = Boolean(inputConstraints?.requiresMatrix);
  const maxSize = typeof inputConstraints?.maxSize === 'number' ? inputConstraints.maxSize : 50;

  const formatMatrixText = (mat) =>
    Array.isArray(mat) ? mat.map((r) => r.join(', ')).join('\n') : '';

  const [arrayText, setArrayText] = useState(() =>
    Array.isArray(currentInput?.array) ? currentInput.array.join(', ') : ''
  );
  const [matrixText, setMatrixText] = useState(() => formatMatrixText(currentInput?.matrix));
  const [targetText, setTargetText] = useState(() =>
    currentInput?.target !== undefined ? String(currentInput.target) : '0'
  );
  const [blockSize, setBlockSize] = useState(() =>
    currentInput?.blockSize !== undefined ? String(currentInput.blockSize) : ''
  );
  const [startHint, setStartHint] = useState(() =>
    currentInput?.startHint !== undefined ? String(currentInput.startHint) : '0'
  );
  const [genSize, setGenSize] = useState(10);
  const [genSeed, setGenSeed] = useState(42);
  const [rotationAmount, setRotationAmount] = useState(3);
  const [matrixRows, setMatrixRows] = useState(4);
  const [matrixCols, setMatrixCols] = useState(4);
  const [errorMessage, setErrorMessage] = useState(null);
  const [requiresSortedPrompt, setRequiresSortedPrompt] = useState(false);

  useEffect(() => {
    if (isMatrix) {
      setMatrixText(formatMatrixText(currentInput?.matrix));
    } else if (Array.isArray(currentInput?.array)) {
      setArrayText(currentInput.array.join(', '));
    }
    if (currentInput?.target !== undefined) {
      setTargetText(String(currentInput.target));
    }
    if (currentInput?.blockSize !== undefined) {
      setBlockSize(String(currentInput.blockSize));
    }
    if (currentInput?.startHint !== undefined) {
      setStartHint(String(currentInput.startHint));
    }
    setErrorMessage(null);
    setRequiresSortedPrompt(false);
  }, [currentInput, isMatrix]);

  const parseArrayText = (raw) => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return [];
    const parts = trimmed.split(',').map((s) => s.trim()).filter((s) => s !== '');
    return parts.map(Number);
  };

  const parseMatrixText = (raw) => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return [];
    return trimmed
      .split(/\r?\n|;/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.split(',').map((s) => Number(s.trim())));
  };

  const buildPayload = (parsedArrayOrMatrix, parsedTarget) => {
    if (isMatrix) {
      return { matrix: parsedArrayOrMatrix, target: parsedTarget };
    }
    const payload = { array: parsedArrayOrMatrix, target: parsedTarget };
    if (inputConstraints?.supportsBlockSize && blockSize !== '') {
      payload.blockSize = Number(blockSize);
    }
    if (inputConstraints?.supportsStartHint && startHint !== '') {
      payload.startHint = Number(startHint);
    }
    return payload;
  };

  const submitPayload = (payload) => {
    setErrorMessage(null);
    setRequiresSortedPrompt(false);

    const check = validateSearchingInput(payload, inputConstraints);
    if (!check.isValid) {
      setErrorMessage(check.error || 'Invalid searching input.');
      setRequiresSortedPrompt(Boolean(check.requiresSortedAction));
      return;
    }

    const res = onApplyInput(check.sanitizedInput);
    if (res && !res.success) {
      setErrorMessage(res.error || 'Failed to apply input.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedTarget = targetText.trim();
    if (!trimmedTarget || Number.isNaN(Number(trimmedTarget))) {
      setErrorMessage('Target must be a finite integer.');
      setRequiresSortedPrompt(false);
      return;
    }
    const parsedTarget = Number(trimmedTarget);

    if (isMatrix) {
      const mat = parseMatrixText(matrixText);
      submitPayload(buildPayload(mat, parsedTarget));
    } else {
      const arr = parseArrayText(arrayText);
      submitPayload(buildPayload(arr, parsedTarget));
    }
  };

  const handleExplicitSortAscending = () => {
    const arr = parseArrayText(arrayText);
    if (arr.some((v) => !Number.isFinite(v) || !Number.isInteger(v))) {
      setErrorMessage('Fix non-integer values before sorting.');
      return;
    }
    const sorted = [...arr].sort((a, b) => a - b);
    setArrayText(sorted.join(', '));
    const parsedTarget = Number(targetText.trim());
    submitPayload(buildPayload(sorted, Number.isInteger(parsedTarget) ? parsedTarget : 0));
  };

  const handleSeededGenerate = () => {
    const rng = createSeededGenerator(Number(genSeed) || 42);

    if (isMatrix) {
      const rCount = Math.max(1, Math.min(10, Number(matrixRows) || 4));
      const cCount = Math.max(1, Math.min(10, Number(matrixCols) || 4));
      const mat = [];
      for (let r = 0; r < rCount; r++) {
        const row = [];
        for (let c = 0; c < cCount; c++) {
          const left = c > 0 ? row[c - 1] : 0;
          const up = r > 0 ? mat[r - 1][c] : 0;
          const base = r === 0 && c === 0 ? 1 : Math.max(left, up) + 1;
          row.push(base + Math.floor(rng() * 5));
        }
        mat.push(row);
      }
      const pickR = Math.floor(rng() * rCount);
      const pickC = Math.floor(rng() * cCount);
      const t = mat[pickR][pickC];
      setMatrixText(formatMatrixText(mat));
      setTargetText(String(t));
      submitPayload(buildPayload(mat, t));
      return;
    }

    const size = Math.max(0, Math.min(maxSize, Number(genSize) || 10));
    const raw = Array.from({ length: size }, () => Math.floor(rng() * 90) - 10);
    let generated = raw;

    if (inputConstraints?.requiresSorted) {
      generated = [...raw].sort((a, b) => a - b);
    } else if (inputConstraints?.requiresRotatedSorted) {
      const sorted = [...raw].sort((a, b) => a - b);
      const rot = size > 0 ? ((Number(rotationAmount) || 0) % size + size) % size : 0;
      generated = rot === 0 ? sorted : [...sorted.slice(rot), ...sorted.slice(0, rot)];
    } else if (inputConstraints?.requiresNearlySorted) {
      const sorted = [...raw].sort((a, b) => a - b);
      for (let i = 0; i + 1 < sorted.length; i += 2) {
        if (rng() > 0.45) {
          const tmp = sorted[i];
          sorted[i] = sorted[i + 1];
          sorted[i + 1] = tmp;
        }
      }
      generated = sorted;
    }

    const pickedTarget =
      generated.length > 0 ? generated[Math.floor(rng() * generated.length)] : 10;
    setArrayText(generated.join(', '));
    setTargetText(String(pickedTarget));
    submitPayload(buildPayload(generated, pickedTarget));
  };

  return (
    <div
      data-testid="searching-input-config"
      className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3 sm:p-4 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>Search Input Configuration</span>
        </h3>
        <span className="text-[11px] text-[#8B949E]">
          {isMatrix
            ? `2D Matrix (0–${inputConstraints?.maxRows || 10}×${inputConstraints?.maxCols || 10})`
            : `Integer Array (0–${maxSize} items)`}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          {isMatrix ? (
            <textarea
              rows={3}
              value={matrixText}
              onChange={(e) => {
                setMatrixText(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              aria-label="Sorted 2D matrix input"
              placeholder="Rows separated by newline, values by comma (e.g. 1, 4, 7)"
              disabled={disabled}
              className="flex-1 px-3 py-1.5 text-xs font-mono bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden disabled:opacity-50"
            />
          ) : (
            <input
              type="text"
              value={arrayText}
              onChange={(e) => {
                setArrayText(e.target.value);
                if (errorMessage) {
                  setErrorMessage(null);
                  setRequiresSortedPrompt(false);
                }
              }}
              aria-label="Search input array"
              placeholder="Comma-separated integers (leave empty for [])"
              disabled={disabled}
              className="flex-1 px-3 py-1.5 text-xs font-mono bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden disabled:opacity-50"
            />
          )}

          <label className="flex items-center space-x-1.5 text-xs font-mono text-[#8B949E] shrink-0">
            <span>Target:</span>
            <input
              type="text"
              value={targetText}
              onChange={(e) => {
                setTargetText(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              aria-label="Search target value"
              disabled={disabled}
              className="w-24 px-2.5 py-1.5 text-xs font-mono bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden"
            />
          </label>

          <button
            type="submit"
            disabled={disabled}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-50 shrink-0"
          >
            Apply Input
          </button>
        </div>

        {/* Seeded Generator & Algorithm-Specific Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#30363D]/60 text-[11px] font-mono text-[#8B949E]">
          <div className="flex flex-wrap items-center gap-2.5">
            {isMatrix ? (
              <>
                <label className="flex items-center space-x-1">
                  <span>Rows:</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={matrixRows}
                    onChange={(e) => setMatrixRows(Number(e.target.value))}
                    disabled={disabled}
                    className="w-12 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                  />
                </label>
                <label className="flex items-center space-x-1">
                  <span>Cols:</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={matrixCols}
                    onChange={(e) => setMatrixCols(Number(e.target.value))}
                    disabled={disabled}
                    className="w-12 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                  />
                </label>
              </>
            ) : (
              <label className="flex items-center space-x-1">
                <span>Size:</span>
                <input
                  type="number"
                  min={0}
                  max={maxSize}
                  value={genSize}
                  onChange={(e) => setGenSize(Number(e.target.value))}
                  disabled={disabled}
                  className="w-14 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}

            <label className="flex items-center space-x-1">
              <span>Seed:</span>
              <input
                type="number"
                value={genSeed}
                onChange={(e) => setGenSeed(Number(e.target.value))}
                disabled={disabled}
                className="w-16 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
              />
            </label>

            {inputConstraints?.supportsRotation && (
              <label className="flex items-center space-x-1">
                <span>Rotate k:</span>
                <input
                  type="number"
                  min={0}
                  max={maxSize}
                  value={rotationAmount}
                  onChange={(e) => setRotationAmount(Number(e.target.value))}
                  disabled={disabled}
                  className="w-14 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}

            {inputConstraints?.supportsBlockSize && (
              <label className="flex items-center space-x-1">
                <span>Block Size:</span>
                <input
                  type="number"
                  min={1}
                  max={maxSize}
                  placeholder="auto"
                  value={blockSize}
                  onChange={(e) => setBlockSize(e.target.value)}
                  disabled={disabled}
                  className="w-16 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}

            {inputConstraints?.supportsStartHint && (
              <label className="flex items-center space-x-1">
                <span>Start Hint:</span>
                <input
                  type="number"
                  min={0}
                  max={maxSize - 1}
                  value={startHint}
                  onChange={(e) => setStartHint(e.target.value)}
                  disabled={disabled}
                  className="w-14 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}

            <button
              type="button"
              onClick={handleSeededGenerate}
              disabled={disabled}
              className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] text-indigo-300 light:text-indigo-700 hover:border-indigo-500/50 transition-colors"
            >
              <Shuffle className="w-3 h-3" />
              <span>Generate Valid Input</span>
            </button>
          </div>

          {inputConstraints?.restrictionNote && (
            <span className="text-[10px] text-[#8B949E]">{inputConstraints.restrictionNote}</span>
          )}
        </div>
      </form>

      {errorMessage && (
        <div
          data-testid="searching-validation-error"
          className="flex flex-wrap items-center justify-between gap-2 text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg"
        >
          <div className="flex items-center space-x-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          {requiresSortedPrompt && (
            <button
              type="button"
              data-testid="explicit-sort-ascending-btn"
              onClick={handleExplicitSortAscending}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-mono text-[11px]"
              title="Sorting will reorder array elements and change their indices."
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort Input Ascending (indices will change)</span>
            </button>
          )}
        </div>
      )}

      {Array.isArray(presets) && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-[#8B949E] mr-1">Presets:</span>
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={disabled}
              onClick={() => {
                const v = typeof preset.value === 'function' ? preset.value() : preset.value;
                if (isMatrix && v.matrix) {
                  setMatrixText(formatMatrixText(v.matrix));
                } else if (Array.isArray(v.array)) {
                  setArrayText(v.array.join(', '));
                }
                setTargetText(String(v.target));
                if (v.blockSize !== undefined) setBlockSize(String(v.blockSize));
                if (v.startHint !== undefined) setStartHint(String(v.startHint));
                submitPayload(v);
              }}
              className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F0F2F5] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:border-indigo-500/40 transition-colors disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
