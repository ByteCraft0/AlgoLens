import {
  getGeneratorPresets,
  getGeneratorSizeBounds,
  validateGeneratorConfiguration,
} from '../../intelligence/generatorConfiguration.js';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  FlaskConical,
  GitCompare,
  Play,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { analyzeComplexity } from '../../intelligence/complexityAnalyzer.js';
import { detectEducationalBugs } from '../../intelligence/bugDetector.js';
import { generateDataset } from '../../intelligence/testGenerator.js';
import { runDifferentialTest } from '../../intelligence/differentialTester.js';
import { buildVisualizationFromTrace } from '../../intelligence/sourceVisualizer.js';

function safeAnalysis(action, validate, message) {
  try {
    const value = action();

    if (!validate(value)) {
      return { value: null, error: message };
    }

    return { value, error: null };
  } catch {
    return { value: null, error: message };
  }
}

function isText(value) {
  return typeof value === 'string';
}

function isTextList(value) {
  return Array.isArray(value) &&
    value.every(isText);
}

function validComplexity(value) {
  return Boolean(
    value &&
    typeof value.supported === 'boolean' &&
    value.timeComplexity &&
    ['worst', 'best', 'average'].every(
      key => isText(value.timeComplexity[key])
    ) &&
    isText(value.auxiliarySpace) &&
    isText(value.recursionDepth) &&
    isText(value.confidence) &&
    isTextList(value.facts) &&
    isTextList(value.assumptions) &&
    (
      value.warnings === undefined ||
      isTextList(value.warnings)
    ) &&
    (
      value.disclaimer === undefined ||
      isText(value.disclaimer)
    ) &&
    Array.isArray(value.evidenceLines) &&
    value.evidenceLines.every(item =>
      item &&
      Number.isSafeInteger(item.line) &&
      isText(item.role) &&
      isText(item.snippet)
    )
  );
}

function validDiagnostics(value) {
  return Array.isArray(value) &&
    value.every(item =>
      item &&
      isText(item.id) &&
      Number.isSafeInteger(item.line) &&
      isText(item.category) &&
      isText(item.certainty) &&
      isText(item.message) &&
      isText(item.suggestion) &&
      (
        !item.quickFix ||
        (
          isText(item.quickFix.title) &&
          typeof item.quickFix.apply === 'function'
        )
      )
    ) &&
    new Set(value.map(item => item.id)).size ===
      value.length;
}

function validVisualization(value) {
  return Boolean(
    value &&
    typeof value.supported === 'boolean' &&
    (
      value.supported
        ? Number.isSafeInteger(value.totalFrames) &&
          value.totalFrames > 0
        : isText(value.reason)
    )
  );
}

const TABS = [
  { id: 'complexity', label: 'Complexity', icon: Brain },
  { id: 'diagnostics', label: 'Diagnostics', icon: AlertTriangle },
  { id: 'testgen', label: 'Test Gen', icon: Sparkles },
  { id: 'difftest', label: 'Diff Test', icon: GitCompare },
  { id: 'visualize', label: 'Visualize', icon: Activity },
];

export function IntelligenceCenterPanel({
  isOpen,
  onClose,
  source,
  languageId,
  filename,
  projectFiles = [],
  trace,
  traceStale = false,
  contextId = '',
  executionController,
  beginDifferentialExecution,
  executionBusy = false,
  onJumpToLine,
  onApplyQuickFix,
  onAddGeneratedTests,
}) {
  const [activeTab, setActiveTab] = useState('complexity');
  const [previewFix, setPreviewFix] = useState(null);
  const [fixError, setFixError] = useState(null);
  const appliedPreviewRef = useRef(null);

  useLayoutEffect(() => {
    setPreviewFix(null);
    setFixError(null);
  }, [source, languageId, filename, contextId, isOpen]);

  const jumpToSourceLine = line => {
    if (
      typeof source !== 'string' ||
      !Number.isSafeInteger(line) ||
      line < 1 ||
      line > source.split(/\r\n|\r|\n/).length
    ) return;

    onJumpToLine?.(line);
  };

  const handlePreviewFix = diagnostic => {
    setFixError(null);
    setPreviewFix(null);

    try {
      if (
        typeof source !== 'string' ||
        typeof diagnostic?.quickFix?.apply !== 'function'
      ) {
        throw new Error('Quick fix is unavailable.');
      }

      const proposedSource =
        diagnostic.quickFix.apply(source);

      if (typeof proposedSource !== 'string') {
        throw new Error(
          'Quick fix did not produce valid source code.'
        );
      }

      if (proposedSource === source) {
        throw new Error(
          'Quick fix did not change the source.'
        );
      }

      setPreviewFix({
        id: diagnostic.id,
        title: diagnostic.quickFix.title,
        originalSource: source,
        proposedSource,
        languageId,
        filename,
        contextId,
      });
    } catch (error) {
      setFixError(
        error instanceof Error
          ? error.message
          : 'Unable to generate quick-fix preview.'
      );
    }
  };

  const handleApplyFix = () => {
    if (
      !previewFix ||
      appliedPreviewRef.current === previewFix
    ) return;

    if (
      previewFix.originalSource !== source ||
      previewFix.languageId !== languageId ||
      previewFix.filename !== filename ||
      previewFix.contextId !== contextId
    ) {
      setPreviewFix(null);

      setFixError(
        'Source context changed. Preview the fix again.'
      );

      return;
    }

    try {
      if (typeof onApplyQuickFix !== 'function') {
        throw new Error('Quick-fix application is unavailable.');
      }

      appliedPreviewRef.current = previewFix;

      const result = onApplyQuickFix(
        previewFix.proposedSource
      );

      if (result === false || result?.ok === false) {
        throw new Error(
          result?.error || 'Unable to apply quick fix.'
        );
      }

      setPreviewFix(null);
      setFixError(null);
    } catch (error) {
      appliedPreviewRef.current = null;

      setFixError(
        error instanceof Error
          ? error.message
          : 'Unable to apply quick fix.'
      );
    }
  };

  // Test Gen state
  const [genStructure, setGenStructure] = useState('int-array');
  const [genPreset, setGenPreset] = useState('random');
  const [genSize, setGenSize] = useState(8);
  const [genSeed, setGenSeed] = useState(42);
  const [genCount, setGenCount] = useState(3);
  const [generatedCases, setGeneratedCases] = useState([]);
  const [generationError, setGenerationError] = useState(null);
  const [generationNotice, setGenerationNotice] = useState(null);
  const [datasetSaved, setDatasetSaved] = useState(false);

  const generatedOwnerRef = useRef(null);

  const generatorValidation =
    validateGeneratorConfiguration({
      structure: genStructure,
      preset: genPreset,
      size: genSize,
      seed: genSeed,
      count: genCount,
    });

  const sizeBounds = getGeneratorSizeBounds(
    genStructure
  );

  const availablePresets = getGeneratorPresets(
    genStructure
  );

  const fixedSize =
    genStructure === 'int' ||
    genPreset === 'empty' ||
    genPreset === 'single';

  useLayoutEffect(() => {
    generatedOwnerRef.current = null;

    setGeneratedCases([]);
    setDatasetSaved(false);
    setGenerationError(null);
    setGenerationNotice(null);

    return () => {
      generatedOwnerRef.current = null;
    };
  }, [
    contextId,
    source,
    filename,
    languageId,
    isOpen,
    genStructure,
    genPreset,
    genSize,
    genSeed,
    genCount,
  ]);

  const handleStructureChange = structure => {
    const presets = getGeneratorPresets(structure);

    if (presets.length === 0) return;

    const bounds = getGeneratorSizeBounds(
      structure
    );

    setGenStructure(structure);

    if (!presets.includes(genPreset)) {
      setGenPreset('random');
    }

    setGenSize(previous => {
      const number = Number(previous);

      return Number.isSafeInteger(number)
        ? Math.max(
            bounds.min,
            Math.min(bounds.max, number)
          )
        : bounds.min;
    });
  };

  // Differential Testing state
  const [diffTargetId, setDiffTargetId] = useState('');
  const [diffRunning, setDiffRunning] = useState(false);
  const [diffReport, setDiffReport] = useState(null);
  const [diffError, setDiffError] = useState(null);
  const diffOwnerRef = useRef(null);

  const complexityResult = useMemo(
    () => isOpen && activeTab === 'complexity'
      ? safeAnalysis(
          () => analyzeComplexity(source, languageId),
          validComplexity,
          'Complexity analysis failed or returned invalid data.'
        )
      : { value: null, error: null },
    [isOpen, activeTab, source, languageId]
  );

  const complexity = complexityResult.value;

  const diagnosticsResult = useMemo(
    () => isOpen && activeTab === 'diagnostics'
      ? safeAnalysis(
          () => detectEducationalBugs(
            source,
            languageId,
            filename
          ),
          validDiagnostics,
          'Diagnostics failed or returned invalid data.'
        )
      : { value: [], error: null },
    [isOpen, activeTab, source, languageId, filename]
  );

  const diagnostics =
    diagnosticsResult.value ?? [];

  const visualization = useMemo(
    () => {
      if (!isOpen || activeTab !== 'visualize') {
        return null;
      }

      if (traceStale) {
        return {
          supported: false,
          reason:
            'The execution trace is stale. Run the current source again before visualizing.',
        };
      }

      const result = safeAnalysis(
        () => buildVisualizationFromTrace(
          trace,
          languageId
        ),
        validVisualization,
        'Visualization failed or returned invalid data.'
      );

      return result.value ?? {
        supported: false,
        reason: result.error,
      };
    },
    [
      isOpen,
      activeTab,
      trace,
      traceStale,
      languageId,
    ]
  );

  const otherFiles = (
    Array.isArray(projectFiles) ? projectFiles : []
  ).filter(file =>
    file &&
    typeof file.id === 'string' &&
    typeof file.name === 'string' &&
    typeof file.content === 'string' &&
    file.name !== filename &&
    !/\.(?:h|hpp)$/i.test(file.name)
  );

  const selectedRefFile =
    otherFiles.find(file => file.id === diffTargetId) ||
    (!diffTargetId ? otherFiles[0] : null) ||
    null;

  const differentialContext = JSON.stringify([
    contextId,
    source,
    filename,
    languageId,
    selectedRefFile?.id ?? null,
    selectedRefFile?.name ?? null,
    selectedRefFile?.content ?? null,
    selectedRefFile?.language ?? null,
    generatedCases.map(item => [item.id, item.stdin]),
  ]);

  useLayoutEffect(() => {
    setDiffReport(null);
    setDiffError(null);
    setDiffRunning(false);

    return () => {
      const owner = diffOwnerRef.current;
      diffOwnerRef.current = null;
      try {
        owner?.reservation?.cancel();
      } catch (error) {
        console.error(
          'Differential reservation cleanup failed.',
          error
        );
      }
    };
  }, [
    differentialContext,
    isOpen,
    activeTab,
    executionController,
  ]);

  if (!isOpen) return null;

  const handleGenerate = () => {
    generatedOwnerRef.current = null;

    setGeneratedCases([]);
    setDatasetSaved(false);
    setGenerationNotice(null);
    setGenerationError(null);

    if (!generatorValidation.ok) {
      setGenerationError(
        generatorValidation.error
      );

      return;
    }

    try {
      const cases = generateDataset(
        generatorValidation.configuration
      );

      if (
        !Array.isArray(cases) ||
        cases.length !==
          generatorValidation.configuration.count ||
        cases.some(item =>
          !item || typeof item.stdin !== 'string'
        )
      ) {
        throw new Error(
          'The generator returned an invalid dataset.'
        );
      }

      generatedOwnerRef.current = {
        cases,
        contextId,
        source,
        filename,
        languageId,
        saved: false,
        saving: false,
      };

      setGeneratedCases(cases);
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : 'Unable to generate inputs.'
      );
    }
  };

  const handleSaveGeneratedTests = () => {
    const owner = generatedOwnerRef.current;

    if (
      !owner ||
      owner.saved ||
      owner.saving ||
      owner.contextId !== contextId ||
      owner.source !== source ||
      owner.filename !== filename ||
      owner.languageId !== languageId ||
      owner.cases !== generatedCases ||
      typeof onAddGeneratedTests !== 'function'
    ) return;

    owner.saving = true;

    setGenerationError(null);
    setGenerationNotice(null);

    try {
      const result = onAddGeneratedTests(
        owner.cases
      );

      if (generatedOwnerRef.current !== owner) {
        return;
      }

      if (result?.applied === true ||
          result?.ok === true) {
        owner.saved = true;
        setDatasetSaved(true);
      }

      if (result?.ok !== true) {
        setGenerationError(
          result?.error ||
            'Generated test persistence was not confirmed.'
        );

        return;
      }

      setGenerationNotice(
        `${result.addedCount} generated inputs saved as unselected test drafts. Supply or verify their expected outputs before running them.`
      );
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : 'Unable to add generated tests.'
      );
    } finally {
      owner.saving = false;
    }
  };

  const handleCancelDiff = () => {
    const owner = diffOwnerRef.current;
    if (!owner) return;

    diffOwnerRef.current = null;

    try {
      owner.reservation?.cancel();
      setDiffError('Differential testing cancelled.');
    } catch {
      setDiffError(
        'Execution cancellation could not be confirmed.'
      );
    } finally {
      setDiffRunning(false);
    }
  };

  const handleRunDiff = async () => {
    if (
      diffOwnerRef.current ||
      executionBusy ||
      !selectedRefFile ||
      !executionController
    ) return;

    setDiffReport(null);
    setDiffError(null);

    let reservation = null;
    let owner = null;

    try {
      if (typeof beginDifferentialExecution === 'function') {
        const result = beginDifferentialExecution();

        if (!result?.ok || !result.reservation) {
          setDiffError(
            result?.error ||
              'Unable to reserve differential execution.'
          );
          return;
        }

        reservation = result.reservation;
      }

      owner = {
        reservation,
        context: differentialContext,
      };

      diffOwnerRef.current = owner;
      setDiffRunning(true);

      const isCancelled = () =>
        diffOwnerRef.current !== owner ||
        (
          reservation !== null &&
          !reservation.isActive()
        );

      const inputs = generatedCases.length > 0
        ? generatedCases
        : generateDataset({
            structure: 'int-array',
            preset: 'random',
            size: 6,
            seed: 42,
            count: 3,
          });

      const report = await runDifferentialTest({
        controller:
          reservation?.controller || executionController,

        candidate: {
          languageId,
          entryFile: filename,
          source,
        },

        reference: {
          languageId: selectedRefFile.language,
          entryFile: selectedRefFile.name,
          source: selectedRefFile.content,
          label: selectedRefFile.name,
        },

        testInputs: inputs,
        isCancelled,
      });

      if (diffOwnerRef.current !== owner) return;

      if (isCancelled()) {
        setDiffError(
          'Differential execution is no longer active.'
        );
        return;
      }

      if (
        !report ||
        typeof report.ok !== 'boolean' ||
        typeof report.message !== 'string' ||
        !Array.isArray(report.results) ||
        report.results.some(item =>
          !item ||
          !Number.isSafeInteger(item.caseNumber) ||
          typeof item.name !== 'string' ||
          typeof item.matched !== 'boolean' ||
          [
            item.candidateError,
            item.referenceError,
            item.candidateOutput,
            item.referenceOutput,
          ].some(value =>
            value !== undefined &&
            value !== null &&
            typeof value !== 'string'
          )
        )
      ) {
        throw new Error(
          'Differential execution returned an invalid report.'
        );
      }

      setDiffReport(report);
    } catch (error) {
      if (owner && diffOwnerRef.current !== owner) return;

      setDiffError(
        error instanceof Error
          ? error.message
          : 'Differential testing failed unexpectedly.'
      );
    } finally {
      try {
        reservation?.release();
      } catch {
        if (diffOwnerRef.current === owner) {
          setDiffError(
            'Execution reservation cleanup failed.'
          );
        }
      }

      if (owner && diffOwnerRef.current === owner) {
        diffOwnerRef.current = null;
        setDiffRunning(false);
      }
    }
  };

  return (
    <aside
      aria-label="Algorithm Intelligence Center"
      className="w-80 shrink-0 h-full border-l border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex flex-col text-xs overflow-hidden"
    >
      <div className="px-3 py-2 border-b border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-[#E6EDF3] light:text-slate-900">
          <Brain className="w-4 h-4 text-cyan-400" />
          <span>Intelligence Center</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Intelligence Center"
          className="p-1 rounded text-[#8B949E] hover:text-[#E6EDF3]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex border-b border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-slate-100 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-2 py-1.5 flex items-center gap-1 whitespace-nowrap border-b-2 text-[11px] font-medium ${
                active
                  ? 'border-cyan-400 text-[#E6EDF3] light:text-slate-900'
                  : 'border-transparent text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'complexity' &&
          complexityResult.error && (
            <p role="alert" className="text-rose-400">
              {complexityResult.error}
            </p>
          )}

        {activeTab === 'complexity' &&
          complexity?.supported === false && (
            <div
              role="status"
              className="p-2.5 rounded border border-[#30363D] light:border-slate-200 text-[#8B949E]"
            >
              Complexity analysis is unavailable for the current source.
            </div>
          )}

        {activeTab === 'complexity' && complexity && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">Estimated Time (Worst)</span>
                <span className="font-mono font-bold text-cyan-400 light:text-cyan-700">
                  {complexity.timeComplexity.worst}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">Best / Average</span>
                <span className="font-mono text-[#E6EDF3] light:text-slate-900">
                  {complexity.timeComplexity.best} / {complexity.timeComplexity.average}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">Auxiliary Space</span>
                <span className="font-mono text-emerald-400 light:text-emerald-700">
                  {complexity.auxiliarySpace}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">Recursion Depth</span>
                <span className="font-mono">{complexity.recursionDepth}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8B949E]">Confidence</span>
                <span className="px-1.5 py-0.5 rounded bg-[#212830] light:bg-slate-100 font-semibold">
                  {complexity.confidence}
                </span>
              </div>
            </div>

            {complexity.facts.length > 0 && (
              <div>
                <div className="font-semibold text-[#E6EDF3] light:text-slate-900 mb-1">Detected Structural Patterns</div>
                <ul className="list-disc pl-4 space-y-1 text-[#8B949E]">
                  {complexity.facts.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
            )}

            {complexity.assumptions.length > 0 && (
              <div>
                <div className="font-semibold text-[#E6EDF3] light:text-slate-900 mb-1">Assumptions</div>
                <ul className="list-disc pl-4 space-y-1 text-[#8B949E]">
                  {complexity.assumptions.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
            )}

            {complexity.evidenceLines.length > 0 && (
              <div>
                <div className="font-semibold text-[#E6EDF3] light:text-slate-900 mb-1">Source Evidence</div>
                <div className="space-y-1">
                  {complexity.evidenceLines.map((ev, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => jumpToSourceLine(ev.line)}
                      className="w-full text-left p-1.5 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white hover:border-cyan-500/60 font-mono text-[11px]"
                    >
                      <span className="text-cyan-400">L{ev.line}</span> ({ev.role}): {ev.snippet}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(complexity.warnings) &&
              complexity.warnings.length > 0 && (
                <div
                  role="status"
                  className="space-y-1 text-amber-300 light:text-amber-700"
                >
                  <div className="font-semibold">
                    Analysis Warnings
                  </div>

                  <ul className="list-disc pl-4">
                    {complexity.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

            <p className="text-[10px] text-[#8B949E] italic">
              {complexity.disclaimer ||
                'Static heuristic estimate; not a formal proof.'}
            </p>
          </div>
        )}

        {activeTab === 'diagnostics' && (
          <div className="space-y-2.5">
            {fixError && (
              <div
                role="alert"
                className="p-2 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700"
              >
                {fixError}
              </div>
            )}
            {diagnosticsResult.error ? (
              <p role="alert" className="text-rose-400">
                {diagnosticsResult.error}
              </p>
            ) : diagnostics.length === 0 ? (
              <div className="p-3 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 light:text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>No static educational bug patterns detected in {filename}.</span>
              </div>
            ) : (
              diagnostics.map((d) => (
                <div
                  key={d.id}
                  className="p-2.5 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-300 light:text-amber-700">
                      {d.category} • {d.certainty}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpToSourceLine(d.line)}
                      className="font-mono text-cyan-400 hover:underline"
                    >
                      Line {d.line}
                    </button>
                  </div>
                  <p className="text-[#E6EDF3] light:text-slate-900">{d.message}</p>
                  <p className="text-[#8B949E]">{d.suggestion}</p>
                  {d.quickFix && (
                    <div className="pt-1">
                      {previewFix?.id === d.id ? (
                        <div className="p-2 rounded bg-[#0D1117] light:bg-slate-50 border border-cyan-500/40 space-y-2">
                          <div className="font-semibold text-cyan-300 light:text-cyan-700">
                            Preview: {previewFix.title}
                          </div>

                          <pre
                            aria-label="Proposed Source Preview"
                            className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-[#161B22] light:bg-white p-2 font-mono text-[11px]"
                          >
                            {previewFix.proposedSource}
                          </pre>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleApplyFix}
                              className="px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                            >
                              Apply Fix
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewFix(null)}
                              className="px-2 py-1 rounded border border-[#30363D]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePreviewFix(d)}
                          className="px-2 py-1 rounded bg-[#212830] light:bg-slate-100 border border-[#30363D] light:border-slate-300 hover:border-cyan-500/60 flex items-center gap-1"
                        >
                          <Wrench className="w-3 h-3" />
                          <span>Preview Quick Fix</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'testgen' && (
          <div className="space-y-2.5">
            {(!generatorValidation.ok || generationError) && (
              <div
                role="alert"
                className="p-2 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700"
              >
                {generationError || generatorValidation.error}
              </div>
            )}

            {generationNotice && (
              <div
                role="status"
                className="p-2 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 light:text-emerald-700"
              >
                {generationNotice}
              </div>
            )}

            <p className="text-[11px] text-[#8B949E]">
              Generated datasets contain inputs only.
              Expected outputs must be supplied or verified separately.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[#8B949E]">Structure</span>
                <select
                  value={genStructure}
                  onChange={(e) => handleStructureChange(e.target.value)}
                  className="w-full px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300"
                >
                  <option value="int-array">Integer Array</option>
                  <option value="int">Integer</option>
                  <option value="string">String</option>
                  <option value="string-array">String Array</option>
                  <option value="matrix">Matrix</option>
                  <option value="graph">Graph</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[#8B949E]">Preset</span>
                <select
                  value={genPreset}
                  onChange={(e) => setGenPreset(e.target.value)}
                  className="w-full px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300"
                >
                  {availablePresets.map(preset => (
                    <option
                      key={preset}
                      value={preset}
                    >
                      {preset
                        .split('-')
                        .map(word =>
                          word.charAt(0).toUpperCase() +
                          word.slice(1)
                        )
                        .join(' ')}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[#8B949E]">Size</span>
                <input
                  type="number"
                  aria-label="Dataset Size"
                  min={sizeBounds.min}
                  max={sizeBounds.max}
                  step={1}
                  disabled={fixedSize}
                  value={
                    fixedSize
                      ? genPreset === 'empty' ? 0 : 1
                      : genSize
                  }
                  onChange={(e) => setGenSize(e.target.value)}
                  className="w-full px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#8B949E]">Seed / Count</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    aria-label="Dataset Seed"
                    min={1}
                    max={4294967295}
                    step={1}
                    value={genSeed}
                    onChange={(e) => setGenSeed(e.target.value)}
                    className="w-1/2 px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300"
                  />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    aria-label="Dataset Count"
                    step={1}
                    value={genCount}
                    onChange={(e) => setGenCount(e.target.value)}
                    className="w-1/2 px-2 py-1 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300"
                  />
                </div>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!generatorValidation.ok}
                onClick={handleGenerate}
                className="flex-1 py-1.5 rounded bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                Generate Seeded Inputs
              </button>
              {generatedCases.length > 0 && onAddGeneratedTests && (
                <button
                  type="button"
                  disabled={datasetSaved} onClick={handleSaveGeneratedTests}
                  className="px-2.5 py-1.5 rounded border border-emerald-500/50 text-emerald-300 light:text-emerald-700 hover:bg-emerald-500/10"
                >
                  {datasetSaved ? 'Added to Tests' : 'Save to Tests'}
                </button>
              )}
            </div>

            {generatedCases.map((tc) => (
              <div
                key={tc.id}
                className="p-2 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white font-mono text-[11px]"
              >
                <div className="text-[#8B949E] mb-1">{tc.name} (seed {tc.seed})</div>
                <pre className="whitespace-pre-wrap text-[#E6EDF3] light:text-slate-900">{tc.stdin}</pre>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'difftest' && (
          <div className="space-y-2.5">
            {diffError && (
              <div
                role="alert"
                className="p-2 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700"
              >
                {diffError}
              </div>
            )}

            {executionBusy && !diffRunning && (
              <p className="text-[#8B949E]">
                Another execution is active.
              </p>
            )}

            {diffRunning && (
              <button
                type="button"
                onClick={handleCancelDiff}
                className="w-full py-1.5 rounded border border-rose-500/50 text-rose-300 light:text-rose-700"
              >
                Cancel Differential Test
              </button>
            )}

            <p className="text-[10px] text-[#8B949E]">
              Matching outputs are finite checks, not proof of correctness.
            </p>
            {otherFiles.length === 0 ? (
              <p className="text-[#8B949E]">
                Add a second file to this project (e.g., brute-force vs optimized or another language) to run differential testing on identical seeded inputs.
              </p>
            ) : (
              <>
                <label className="block space-y-1">
                  <span className="text-[#8B949E]">Reference Implementation File</span>
                  <select
                    value={selectedRefFile?.id || ''}
                    disabled={diffRunning}
                    onChange={(e) => setDiffTargetId(e.target.value)}
                    className="w-full px-2 py-1.5 rounded bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300"
                  >
                    {otherFiles.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.language})
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={diffRunning || executionBusy || !selectedRefFile || !executionController}
                  onClick={handleRunDiff}
                  className="w-full py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 font-medium flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{diffRunning ? 'Running Differential Checks...' : 'Run Differential Test'}</span>
                </button>
                {diffReport && (
                  <div className="space-y-2">
                    <div
                      className={`p-2 rounded border ${
                        diffReport.ok
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 light:text-emerald-700'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-300 light:text-rose-700'
                      }`}
                    >
                      {diffReport.message}
                    </div>
                    {diffReport.results.map((r) => (
                      <div
                        key={r.caseNumber}
                        className="p-2 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white font-mono text-[11px]"
                      >
                        <div className="font-semibold">
                          {r.outcome === 'execution-failure' ? 'EXECUTION FAILURE' : r.matched ? 'MATCH' : 'MISMATCH'}: {r.name}
                        </div>
                        {!r.matched && (
                          <div className="mt-1 text-[#8B949E]">
                            <div>Candidate: {r.candidateError || r.candidateOutput || '(empty)'}</div>
                            <div>Reference: {r.referenceError || r.referenceOutput || '(empty)'}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'visualize' && visualization && (
          <div className="space-y-2.5">
            {!visualization.supported ? (
              <div className="p-2.5 rounded border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white text-[#8B949E]">
                {visualization.reason}
              </div>
            ) : (
              <div className="p-2.5 rounded border border-emerald-500/30 bg-emerald-500/10 space-y-2">
                <div className="font-semibold text-emerald-300 light:text-emerald-800">
                  {visualization.totalFrames} execution frames captured
                </div>
                <p className="text-[#8B949E]">
                  Frames are generated directly from your Educational JS AST execution trace.
                </p>

                {visualization.snapshotLimited && (
                  <p role="status" className="text-amber-400">
                    Some snapshot values were shortened or omitted to keep visualization bounded.
                  </p>
                )}

                {visualization.truncated && (
                  <p
                    role="status"
                    className="text-amber-400 light:text-amber-700"
                  >
                    Partial visualization: displaying {visualization.totalFrames}
                    {' '}frames from {visualization.sourceEventCount}
                    {' '}recorded events.
                    {visualization.budgetTruncated ? 'The snapshot budget was reached.' : 'The visualization frame limit was reached.'}
                  </p>
                )}

                {visualization.skippedEvents > 0 && (
                  <p
                    role="status"
                    className="text-amber-400 light:text-amber-700"
                  >
                    {visualization.skippedEvents} invalid trace events were omitted.
                  </p>
                )}

                {trace?.ok === false && (
                  <p
                    role="status"
                    className="text-amber-400 light:text-amber-700"
                  >
                    Partial execution trace. The program did not complete successfully.
                  </p>
                )}
              </div>
            )}
            <Link
              to="/labs/custom-visualizer"
              className="w-full py-1.5 px-3 rounded bg-[#212830] light:bg-slate-200 border border-[#30363D] light:border-slate-300 hover:border-cyan-500/60 flex items-center justify-center gap-1.5 font-medium"
            >
              <FlaskConical className="w-3.5 h-3.5 text-cyan-400" />
              <span>Open Custom Visualizer Lab</span>
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
