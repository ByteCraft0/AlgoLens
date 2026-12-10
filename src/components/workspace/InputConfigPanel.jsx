import { memo, useState, useEffect } from 'react';
import { Sliders, AlertCircle, ArrowUpAZ, ArrowDownZA } from 'lucide-react';
import { validateSortingInput } from '../../engine/sortingContract.js';

export const InputConfigPanel = memo(function InputConfigPanel({
  currentInput = [],
  onApplyInput,
  disabled = false,
  presets = null,
  supportsOrder = false,
  order = 'asc',
  onOrderChange = null,
  inputConstraints = null,
}) {
  const resolvedMinUi =
    typeof inputConstraints?.uiMinSize === 'number' ? inputConstraints.uiMinSize : 2;
  const resolvedMax =
    typeof inputConstraints?.maxSize === 'number' ? Math.min(50, inputConstraints.maxSize) : 50;

  const getArrayFromInput = (inp) => {
    if (Array.isArray(inp)) return inp;
    if (inp && typeof inp === 'object' && Array.isArray(inp.array)) return inp.array;
    return [];
  };

  const [inputValue, setInputValue] = useState(() =>
    getArrayFromInput(currentInput).join(', ')
  );
  const [errorMessage, setErrorMessage] = useState(null);
  const [currentOrder, setCurrentOrder] = useState(() => {
    if (currentInput && typeof currentInput === 'object' && currentInput.order) {
      return currentInput.order;
    }
    return order || 'asc';
  });
  const [gapSequence, setGapSequence] = useState(
    inputConstraints?.gapSequences?.[0] || 'shell'
  );
  const [radixBase, setRadixBase] = useState(
    inputConstraints?.radixBases?.includes(10) ? 10 : (inputConstraints?.radixBases?.[0] || 10)
  );
  const [bucketCount, setBucketCount] = useState(5);
  const [randomSeed, setRandomSeed] = useState(42);

  useEffect(() => {
    setInputValue(getArrayFromInput(currentInput).join(', '));
    if (currentInput && typeof currentInput === 'object' && currentInput.order) {
      setCurrentOrder(currentInput.order);
    }
  }, [currentInput]);

  const defaultPresets = [
    { label: 'Default', values: [42, 17, 89, 5, 23, 64] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
    { label: 'Reverse', values: [95, 80, 65, 50, 35, 20, 10] },
    { label: 'Presorted', values: [10, 20, 35, 50, 65, 80, 95] },
    { label: 'Nearly Sorted', values: [10, 20, 45, 35, 50, 75, 65, 90] },
    { label: 'Duplicates', values: [30, 15, 30, 10, 15, 30, 10] },
    { label: 'All Equal', values: [25, 25, 25, 25, 25, 25] },
    { label: 'With Negatives', values: [35, -20, 75, -50, 0, 42, -15] },
  ];

  const activePresets = presets || defaultPresets;

  const buildConfigExtras = () => {
    const extras = {};
    if (inputConstraints?.supportsGapSequence) extras.gapSequence = gapSequence;
    if (inputConstraints?.supportsRadixBase) extras.radixBase = Number(radixBase) || 10;
    if (inputConstraints?.supportsBucketCount) extras.bucketCount = Number(bucketCount) || 5;
    if (inputConstraints?.supportsRandomSeed) extras.randomSeed = Number(randomSeed) || 42;
    return extras;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage(null);

    const parts = inputValue.split(',').map((s) => s.trim()).filter(Boolean);
    const parsed = parts.map(Number);

    if (parsed.length < resolvedMinUi) {
      setErrorMessage(`Please provide at least ${resolvedMinUi} numbers (e.g. 10, 25, 5).`);
      return;
    }
    if (parsed.length > resolvedMax) {
      setErrorMessage(`Input is limited to ${resolvedMax} numbers for optimal visualization.`);
      return;
    }
    if (parsed.some(Number.isNaN)) {
      setErrorMessage('All values must be valid integers or decimals.');
      return;
    }

    if (inputConstraints) {
      const constraintCheck = validateSortingInput(parsed, {
        ...inputConstraints,
        minSize: resolvedMinUi,
        maxSize: resolvedMax,
      });
      if (!constraintCheck.isValid) {
        setErrorMessage(constraintCheck.error);
        return;
      }
    }

    const extras = buildConfigExtras();
    const hasExtras = Object.keys(extras).length > 0;
    const payload =
      (supportsOrder && currentOrder === 'desc') || hasExtras
        ? { array: parsed, ...(supportsOrder ? { order: currentOrder } : {}), ...extras }
        : parsed;

    const result = onApplyInput(payload);
    if (result && !result.success) {
      setErrorMessage(result.error || 'Failed to apply input.');
    }
  };

  const handleApplyPreset = (presetValues) => {
    setErrorMessage(null);
    const values = typeof presetValues === 'function' ? presetValues() : presetValues;
    setInputValue(values.join(', '));

    const extras = buildConfigExtras();
    const hasExtras = Object.keys(extras).length > 0;
    const payload =
      (supportsOrder && currentOrder === 'desc') || hasExtras
        ? { array: values, ...(supportsOrder ? { order: currentOrder } : {}), ...extras }
        : values;

    onApplyInput(payload);
  };

  const handleToggleOrder = (newOrder) => {
    if (newOrder === currentOrder) return;
    setCurrentOrder(newOrder);
    if (onOrderChange) {
      onOrderChange(newOrder);
    } else {
      const parts = inputValue.split(',').map((s) => s.trim()).filter(Boolean);
      const parsed = parts.map(Number);
      if (parsed.length >= 1 && !parsed.some(Number.isNaN)) {
        const extras = buildConfigExtras();
        const hasExtras = Object.keys(extras).length > 0;
        const payload =
          newOrder === 'desc' || hasExtras
            ? { array: parsed, order: newOrder, ...extras }
            : parsed;
        onApplyInput(payload);
      }
    }
  };

  return (
    <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3 sm:p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>Input Configuration</span>
        </h3>
        <span className="text-[11px] text-[#8B949E]">
          Custom Array ({resolvedMinUi}–{resolvedMax} items{inputConstraints?.requirePowerOfTwo ? ', 2^k' : ''})
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="e.g. 42, 17, 89, 5, 23, 64"
            disabled={disabled}
            className="w-full px-3 py-1.5 text-xs font-mono bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] focus:border-indigo-500 focus:outline-hidden disabled:opacity-50"
          />
        </div>

        {supportsOrder && (
          <div className="flex items-center space-x-1 bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => handleToggleOrder('asc')}
              disabled={disabled}
              title="Sort Ascending (Reference standard)"
              className={`px-2.5 py-1 rounded text-xs font-medium flex items-center space-x-1 transition-colors ${
                currentOrder === 'asc'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <ArrowUpAZ className="w-3.5 h-3.5" />
              <span>Asc</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleOrder('desc')}
              disabled={disabled}
              title="Sort Descending (Visualization option)"
              className={`px-2.5 py-1 rounded text-xs font-medium flex items-center space-x-1 transition-colors ${
                currentOrder === 'desc'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <ArrowDownZA className="w-3.5 h-3.5" />
              <span>Desc</span>
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={disabled}
          className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-50 shrink-0"
        >
          Apply Input
        </button>
      </form>

      {errorMessage && (
        <div className="flex items-center space-x-1.5 text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Capability-Gated Optional Parameters & Constraint Notes */}
      {(inputConstraints?.supportsGapSequence ||
        inputConstraints?.supportsRadixBase ||
        inputConstraints?.supportsBucketCount ||
        inputConstraints?.supportsRandomSeed ||
        inputConstraints?.restrictionNote) && (
        <div
          data-testid="input-optional-controls"
          className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#30363D]/60 text-[11px] font-mono text-[#8B949E]"
        >
          <div className="flex flex-wrap items-center gap-3">
            {inputConstraints?.supportsGapSequence && (
              <label className="flex items-center space-x-1.5">
                <span>Gap Seq:</span>
                <select
                  value={gapSequence}
                  onChange={(e) => setGapSequence(e.target.value)}
                  disabled={disabled}
                  className="bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                >
                  {(inputConstraints.gapSequences || ['shell', 'hibbard', 'knuth']).map((seq) => (
                    <option key={seq} value={seq}>
                      {seq}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {inputConstraints?.supportsRadixBase && (
              <label className="flex items-center space-x-1.5">
                <span>Radix Base:</span>
                <select
                  value={radixBase}
                  onChange={(e) => setRadixBase(Number(e.target.value))}
                  disabled={disabled}
                  className="bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                >
                  {(inputConstraints.radixBases || [2, 8, 10, 16]).map((b) => (
                    <option key={b} value={b}>
                      Base {b}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {inputConstraints?.supportsBucketCount && (
              <label className="flex items-center space-x-1.5">
                <span>Buckets:</span>
                <input
                  type="number"
                  min={2}
                  max={16}
                  value={bucketCount}
                  onChange={(e) => setBucketCount(Number(e.target.value))}
                  disabled={disabled}
                  className="w-14 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}
            {inputConstraints?.supportsRandomSeed && (
              <label className="flex items-center space-x-1.5">
                <span>Seed:</span>
                <input
                  type="number"
                  value={randomSeed}
                  onChange={(e) => setRandomSeed(Number(e.target.value))}
                  disabled={disabled}
                  className="w-16 bg-[#0D1117] light:bg-white border border-[#30363D] light:border-[#D0D7DE] rounded px-1.5 py-0.5 text-[#E6EDF3] light:text-[#1F2328]"
                />
              </label>
            )}
          </div>
          {inputConstraints?.restrictionNote && (
            <span className="text-[10px] text-[#8B949E]">{inputConstraints.restrictionNote}</span>
          )}
        </div>
      )}

      {/* Preset Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="text-[11px] text-[#8B949E] mr-1">Presets:</span>
        {activePresets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handleApplyPreset(preset.values)}
            disabled={disabled}
            className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F0F2F5] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:border-indigo-500/40 transition-colors disabled:opacity-50"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
});
