import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Trash2, Upload } from 'lucide-react';
import {
  AUTOCOMPLETE_PRESETS,
  TrieAutocompleteEngine,
  normalizeTrieWord,
} from '../../systems/trieAutocomplete.js';
import { SystemsLabShell } from '../../components/systems/SystemsLabShell.jsx';
import { PlaybackControls } from '../../components/controls/PlaybackControls.jsx';

function buildEngineFromWords(words) {
  const engine = new TrieAutocompleteEngine();
  for (const w of words) {
    engine.insert(w, 1);
  }
  return engine;
}

export default function AutocompleteLabPage() {
  const defaultPreset = AUTOCOMPLETE_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState(defaultPreset.id);
  const [wordsInput, setWordsInput] = useState(defaultPreset.words);
  const [prefix, setPrefix] = useState(defaultPreset.prefix);
  const [limit, setLimit] = useState(6);
  const [newWord, setNewWord] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const resetPlayback = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };
  const [lastPrunedIds, setLastPrunedIds] = useState([]);

  const engine = useMemo(() => buildEngineFromWords(wordsInput), [wordsInput]);
  const snapshot = useMemo(() => engine.getSnapshot(), [engine]);

  const queryResult = useMemo(() => engine.autocomplete(prefix, limit), [engine, prefix, limit]);
  const linearCompare = useMemo(
    () => engine.linearScanCompare(prefix, limit),
    [engine, prefix, limit]
  );

  const steps = queryResult.steps;
  const clampedStep = steps.length > 0
    ? Math.max(0, Math.min(stepIndex, steps.length - 1))
    : 0;

  useEffect(() => {
    if (!isPlaying) return undefined;

    if (clampedStep >= steps.length - 1) {
      setIsPlaying(false);
      return undefined;
    }

    const timer = setTimeout(() => {
      setStepIndex(previous =>
        Math.min(previous + 1, steps.length - 1)
      );
    }, Math.round(600 / speed));

    return () => clearTimeout(timer);
  }, [isPlaying, clampedStep, queryResult, steps.length, speed]);

  const togglePlayback = () => {
    if (steps.length <= 1) return;

    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (clampedStep >= steps.length - 1) {
      setStepIndex(0);
    }

    setIsPlaying(true);
  };

  const seekPlayback = (step) => {
    if (!Number.isFinite(step)) return;

    setIsPlaying(false);
    setStepIndex(
      Math.max(0, Math.min(
        Math.trunc(step), steps.length - 1
      ))
    );
  };
  const activeStep = steps[clampedStep] || null;
  const highlightedPathSet = new Set(activeStep?.pathIds || queryResult.traversalPathIds || []);
  const prunedSet = new Set(lastPrunedIds);

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setWordsInput([...preset.words]);
    setPrefix(preset.prefix);
    setLastPrunedIds([]);
    setStatusError('');
    resetPlayback();
  };

  const handleInsertWord = (e) => {
    e.preventDefault();
    const norm = normalizeTrieWord(newWord);
    if (!norm) {
      setStatusError('Enter a valid word containing alphanumeric, "_" or "-" characters.');
      return;
    }
    if (wordsInput.length >= 200) {
      setStatusError('Dictionary capacity reached (200 entries). Delete a word before inserting.');
      return;
    }
    setStatusError('');
    setLastPrunedIds([]);
    setWordsInput((prev) => prev.length < 200 ? [...prev, norm] : prev);
    setNewWord('');
    resetPlayback();
  };

  const handleDeleteWord = (word) => {
    const temp = buildEngineFromWords(wordsInput);
    const res = temp.delete(word);
    if (res.deleted) {
      setLastPrunedIds(res.prunedNodeIds || []);
      setWordsInput((prev) => prev.filter((w) => normalizeTrieWord(w) !== word));
      resetPlayback();
    }
  };

  const handleImportBulk = () => {
    const parsed = bulkText
      .split(/[\n,;\s]+/)
      .map(normalizeTrieWord)
      .filter(Boolean);
    if (parsed.length === 0) {
      setStatusError('No valid normalized words found in imported text.');
      return;
    }
    setStatusError('');
    setLastPrunedIds([]);
    setWordsInput(parsed.slice(0, 200));
    setShowImport(false);
    setBulkText('');
    resetPlayback();
  };

  const telemetry = [
    { label: 'Trie Nodes', value: snapshot.nodeCount },
    { label: 'Stored Words', value: snapshot.wordCount },
    { label: 'Matching Words', value: queryResult.matchingWordCount },
    { label: 'Suggestions Shown', value: queryResult.suggestions.length },
    { label: 'Trie Comparisons', value: queryResult.charComparisons },
    { label: 'Linear Scan Comps', value: linearCompare.charComparisons },
  ];

  const uniqueStoredWords = Array.from(engine.wordMap.entries());

  return (
    <SystemsLabShell
      title="Trie Autocomplete Engine"
      subtitle="Interactive prefix tree supporting insertion, bottom-up deletion with node pruning, deterministic ranking, and linear-scan comparison."
      icon={Search}
      accentClass="text-cyan-400 light:text-cyan-700"
      algorithmId="sys-autocomplete"
      relatedWorkspaceLink={{ label: 'Open Trie Search Workspace →', to: '/workspace/trees/trie-searching' }}
      presets={AUTOCOMPLETE_PRESETS}
      activePresetId={activePresetId}
      onSelectPreset={handleSelectPreset}
      onReset={() => handleSelectPreset(defaultPreset)}
      telemetry={telemetry}
      complexityNote="Insertion & exact lookup take O(L) where L is word length. Autocomplete takes O(p) to reach the prefix node plus output-sensitive subtrie traversal to enumerate and rank k matching words — it is NOT O(1). Normalization: lowercase, trimmed, [a-z0-9_-]."
    >
      {statusError && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300 light:text-rose-800">
          {statusError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Controls & Live Search Bar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
            <label htmlFor="ac-prefix" className="block text-xs font-mono text-[#8B949E] light:text-slate-600">
              Live Prefix Search
            </label>
            <input
              id="ac-prefix"
              type="text"
              value={prefix}
              onChange={(e) => {
                setPrefix(e.target.value);
                resetPlayback();
              }}
              placeholder="Type prefix (empty lists top words)..."
              className="w-full px-3 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-sm font-mono text-[#E6EDF3] light:text-slate-900 focus:outline-none focus:border-cyan-400"
            />

            <label className="flex items-center justify-between text-xs font-mono text-[#8B949E] light:text-slate-600">
              <span>Suggestion Limit: {limit}</span>
              <input
                type="range"
                min={1}
                max={15}
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  resetPlayback();
                }}
                className="w-28 accent-cyan-400"
              />
            </label>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-mono uppercase text-[#8B949E]">
                Ranked Suggestions ({queryResult.suggestions.length})
              </div>
              {queryResult.suggestions.length === 0 ? (
                <div className="rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 px-3 py-2 text-xs text-[#8B949E]">
                  No words match prefix &quot;{normalizeTrieWord(prefix)}&quot;.
                </div>
              ) : (
                <ul className="space-y-1">
                  {queryResult.suggestions.map((s) => (
                    <li
                      key={s.word}
                      className="flex items-center justify-between rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 px-3 py-1.5 text-xs font-mono"
                    >
                      <span className="text-cyan-300 light:text-cyan-800 font-semibold">{s.word}</span>
                      <span className="text-[#8B949E]">freq {s.weight}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Dictionary Editor */}
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-[#8B949E]">
                Dictionary ({uniqueStoredWords.length} unique)
              </span>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="inline-flex items-center gap-1 text-xs text-cyan-400 light:text-cyan-700 hover:underline"
              >
                <Upload className="w-3 h-3" /> Import Text
              </button>
            </div>

            {showImport && (
              <div className="space-y-2">
                <textarea
                  rows={3}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Paste space or comma-separated words..."
                  className="w-full rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 p-2 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleImportBulk}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 text-[#010409] text-xs font-semibold"
                >
                  Load Dictionary
                </button>
              </div>
            )}

            <form onSubmit={handleInsertWord} className="flex gap-2">
              <input
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Insert word..."
                aria-label="Insert word into trie"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-mono text-[#E6EDF3] light:text-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 text-[#010409] text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {uniqueStoredWords.map(([w, freq]) => (
                <span
                  key={w}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[11px] font-mono text-[#E6EDF3] light:text-slate-800"
                >
                  <span>
                    {w}
                    {freq > 1 ? `×${freq}` : ''}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete ${w}`}
                    onClick={() => handleDeleteWord(w)}
                    className="text-[#8B949E] hover:text-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Trie Structure Visualization & Step Playback */}
        <div className="lg:col-span-8 space-y-3">
          <div className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#212830] light:border-slate-200 pb-2 text-xs font-mono">
              <span className="text-[#E6EDF3] light:text-slate-800">
                {activeStep?.explanation || 'Ready'}
              </span>
              <span className="text-[#8B949E]">
                Est. Trie Memory: {snapshot.estimatedBytes} B · Nodes Visited: {queryResult.nodesVisited}
              </span>
            </div>

            {/* Level-by-level Trie Node Matrix */}
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {Array.from(
                snapshot.nodes.reduce((acc, n) => {
                  const arr = acc.get(n.depth) || [];
                  arr.push(n);
                  acc.set(n.depth, arr);
                  return acc;
                }, new Map())
              ).map(([depth, nodesAtDepth]) => (
                <div key={depth} className="flex items-start gap-2">
                  <span className="w-12 shrink-0 text-[10px] font-mono text-[#8B949E] pt-1.5">
                    L{depth}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {nodesAtDepth.slice(0, 28).map((n) => {
                      const inPath = highlightedPathSet.has(n.id);
                      const isPruned = prunedSet.has(n.id);
                      return (
                        <div
                          key={n.id}
                          title={n.prefix || 'ROOT'}
                          className={`px-2 py-1 rounded-md border text-xs font-mono transition-colors ${
                            isPruned
                              ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                              : inPath
                                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 light:text-cyan-900 font-bold'
                                : n.isTerminal
                                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 light:text-emerald-800'
                                  : 'border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white text-[#C9D1D9] light:text-slate-700'
                          }`}
                        >
                          <span>{n.char}</span>
                          {n.isTerminal && <span className="ml-1 text-[10px] text-emerald-400">●</span>}
                        </div>
                      );
                    })}
                    {nodesAtDepth.length > 28 && (
                      <span className="text-[11px] font-mono text-[#8B949E] self-center">
                        +{nodesAtDepth.length - 28} more
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {steps.length > 0 && (
            <PlaybackControls
              isPlaying={isPlaying}
              isCompleted={clampedStep >= steps.length - 1}
              status={clampedStep >= steps.length - 1
                ? 'completed'
                : isPlaying ? 'playing' : 'paused'}
              currentStep={clampedStep}
              totalSteps={steps.length}
              speed={speed}
              onTogglePlay={togglePlayback}
              onRestart={resetPlayback}
              onPrevStep={() => seekPlayback(clampedStep - 1)}
              onNextStep={() => seekPlayback(clampedStep + 1)}
              onGoToStep={seekPlayback}
              onSpeedChange={(value) => {
                if ([0.25, 0.5, 1, 1.5, 2, 4].includes(value)) {
                  setSpeed(value);
                }
              }}
            />
          )}
        </div>
      </div>
    </SystemsLabShell>
  );
}
