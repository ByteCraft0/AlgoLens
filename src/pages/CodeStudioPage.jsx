import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import {
  Code2,
  Play,
  Square,
  Send,
  RotateCcw,
  Save,
  GitCompare,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightOpen,
  PanelRightClose,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Info,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useOptionalTheme } from '../context/ThemeContext.jsx';
import { useOptionalSettings } from '../context/SettingsContext.jsx';
import { CODE_STUDIO_EXAMPLES } from '../codestudio/examples.js';
import { CODE_STUDIO_LIMITS } from '../codestudio/interpreter/limits.js';
import { createCodeStudioWorkerClient } from '../codestudio/codeStudioWorkerClient.js';
import {
  listProjects,
  saveProject,
  createProject,
  renameProject,
  deleteProject,
  createFileInProject,
  renameFileInProject,
  duplicateFileInProject,
  deleteFileInProject,
  exportProjectBundle,
  importProjectBundle,
  getStudioPrefs,
  saveStudioPrefs,
  getExtensionForLanguage,
} from '../codestudio/projectStorage.js';
import {
  EXAMPLE_TEST_SUITES,
  PYTHON_EXAMPLE_SUITES,
  evaluateTestSuite,
  loadCurriculumImplementationForStudio,
  loadPracticeStarterChallenges,
} from '../codestudio/curriculumIntegration.js';
import {
  createPythonSandboxClient,
  PYTHON_RUNTIME_STATUS,
} from '../codestudio/pythonSandboxClient.js';
import {
  analyzeSourceDiagnostics,
  getStudioLanguageMeta,
  registerStudioCompletions,
  registerStudioMonacoThemes,
} from '../codestudio/languageSupport.js';
import { createMascotController, MASCOT_STATES } from '../codestudio/mascot/mascotStateMachine.js';
import { FileExplorerSidebar } from '../components/codestudio/FileExplorerSidebar.jsx';
import { StudioBottomPanel } from '../components/codestudio/StudioBottomPanel.jsx';
import { StudioDebugInspector } from '../components/codestudio/StudioDebugInspector.jsx';

const MonacoEditor = lazy(async () => {
  const [{ default: Editor, loader }, monaco] = await Promise.all([
    import('@monaco-editor/react'),
    import('monaco-editor/esm/vs/editor/editor.api'),
  ]);
  loader.config({ monaco });
  registerStudioCompletions(monaco);
  registerStudioMonacoThemes(monaco);
  return { default: Editor };
});

const MonacoDiffEditor = lazy(async () => {
  const [{ DiffEditor, loader }, monaco] = await Promise.all([
    import('@monaco-editor/react'),
    import('monaco-editor/esm/vs/editor/editor.api'),
  ]);
  loader.config({ monaco });
  registerStudioMonacoThemes(monaco);
  return { default: DiffEditor };
});

const MascotStage = lazy(() =>
  import('../codestudio/mascot/MascotStage.jsx').then((m) => ({ default: m.MascotStage }))
);

function useOptionalQueryParams() {
  const inRouter = useInRouterContext();
  if (!inRouter) return [new URLSearchParams(), () => {}];
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useSearchParams();
}

export function CodeStudioPage() {
  const themeCtx = useOptionalTheme();
  const settingsCtx = useOptionalSettings();
  const isDark = themeCtx ? themeCtx.isDark : true;
  const reducedMotion = Boolean(settingsCtx?.effectiveReducedMotion);

  const [searchParams, setSearchParams] = useOptionalQueryParams();

  const [projects, setProjects] = useState(() => listProjects());
  const [activeProjectId, setActiveProjectId] = useState(() => listProjects()[0]?.id || 'starter-workspace');
  const [prefs, setPrefs] = useState(() => getStudioPrefs());
  const [dirtyFileIds, setDirtyFileIds] = useState(() => new Set());
  const [saveStatus, setSaveStatus] = useState('Saved locally');

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const activeFile = useMemo(
    () => activeProject.files.find((f) => f.id === activeProject.activeFileId) || activeProject.files[0],
    [activeProject]
  );

  const source = activeFile?.content || '';
  const rawInput = activeProject?.rawInput || '';
  const languageView = activeFile?.language || 'js-subset';
  const langMeta = getStudioLanguageMeta(languageView);

  // Layout panels (Explorer 228px default on desktop, Debug Inspector collapsed by default)
  const [explorerOpen, setExplorerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [inspectorCollapsed, setInspectorCollapsed] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const preZenPanelsRef = useRef({ explorerOpen: true, inspectorCollapsed: true });

  const [bottomTab, setBottomTab] = useState('output');
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [practiceChallenges, setPracticeChallenges] = useState([]);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });

  // Execution & Debugging
  const [breakpoints, setBreakpoints] = useState(() => new Set());
  const [bpLineInput, setBpLineInput] = useState('1');
  const [running, setRunning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trace, setTrace] = useState(null);
  const [traceStale, setTraceStale] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [execError, setExecError] = useState(null);
  const [testReport, setTestReport] = useState(null);
  const [pythonOutput, setPythonOutput] = useState(null);
  const [pythonRuntimeInfo, setPythonRuntimeInfo] = useState({
    status: PYTHON_RUNTIME_STATUS.IDLE,
    pythonVersion: null,
    initDurationMs: null,
  });

  // Mascot state machine
  const [mascotState, setMascotState] = useState(MASCOT_STATES.HIDDEN);
  const mascotCtrlRef = useRef(null);
  const runSeqRef = useRef(0);
  const activeRunIdRef = useRef(null);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const workerClientRef = useRef(null);
  const pythonClientRef = useRef(null);
  const autosaveTimerRef = useRef(null);

  // Initialize worker client & mascot controller once per route entry
  useEffect(() => {
    workerClientRef.current = createCodeStudioWorkerClient();
    const ctrl = createMascotController({
      onStateChange: setMascotState,
      reducedMotion,
      enabled: prefs.mascotAnimations,
    });
    mascotCtrlRef.current = ctrl;
    ctrl.startEntrance();

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      ctrl.dispose();
      mascotCtrlRef.current = null;
      workerClientRef.current?.dispose();
      workerClientRef.current = null;
      pythonClientRef.current?.dispose();
      pythonClientRef.current = null;
      window.dispatchEvent(new CustomEvent('algolens:studio-zen', { detail: { zenMode: false } }));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync mascot preferences without replaying entrance
  useEffect(() => {
    mascotCtrlRef.current?.updatePreferences({
      reducedMotion,
      enabled: prefs.mascotAnimations,
    });
  }, [reducedMotion, prefs.mascotAnimations]);

  // Recalculate Monaco layout after panel transitions or resizing
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      editorRef.current?.layout?.();
    });
    return () => cancelAnimationFrame(raf);
  }, [
    explorerOpen,
    prefs.explorerWidth,
    inspectorCollapsed,
    prefs.inspectorWidth,
    bottomCollapsed,
    prefs.bottomHeight,
    zenMode,
  ]);

  const toggleZenMode = useCallback(() => {
    setZenMode((prev) => {
      const next = !prev;
      if (next) {
        preZenPanelsRef.current = { explorerOpen, inspectorCollapsed };
        setExplorerOpen(false);
        setInspectorCollapsed(true);
      } else {
        setExplorerOpen(preZenPanelsRef.current.explorerOpen);
        setInspectorCollapsed(preZenPanelsRef.current.inspectorCollapsed);
      }
      window.dispatchEvent(new CustomEvent('algolens:studio-zen', { detail: { zenMode: next } }));
      return next;
    });
  }, [explorerOpen, inspectorCollapsed]);

  // Exit Focus Mode on Escape (only when Focus Mode is active and settings popover isn't open)
  useEffect(() => {
    if (!zenMode) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape' && !showSettings) {
        toggleZenMode();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [zenMode, showSettings, toggleZenMode]);

  // Handle deep-link ?algorithm=<id>&lang=<lang>
  useEffect(() => {
    const algoId = searchParams.get('algorithm');
    const lang = searchParams.get('lang') || 'javascript';
    if (!algoId) return;
    let cancelled = false;
    loadCurriculumImplementationForStudio(algoId, lang)
      .then((fileSpec) => {
        if (cancelled) return;
        setProjects((prev) => {
          const currentProj = prev.find((p) => p.id === activeProjectId) || prev[0];
          const res = createFileInProject(currentProj, fileSpec);
          if (res.error) return prev;
          return saveProject(res.project);
        });
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('algorithm');
        nextParams.delete('lang');
        setSearchParams(nextParams, { replace: true });
      })
      .catch((err) => {
        if (!cancelled) setExecError(err instanceof Error ? err.message : 'Could not import algorithm.');
      });
    return () => {
      cancelled = true;
    };
  }, [searchParams, setSearchParams, activeProjectId]);

  const events = useMemo(() => trace?.events || [], [trace]);
  const currentEvent = events[stepIndex] || null;

  const problems = useMemo(
    () => analyzeSourceDiagnostics(source, languageView),
    [source, languageView]
  );

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco?.editor?.setModelMarkers) return;
    const model = editor.getModel?.();
    if (!model) return;
    const markers = problems.map((p) => ({
      startLineNumber: p.line,
      startColumn: p.column,
      endLineNumber: p.line,
      endColumn: p.column + 1,
      message: p.message,
      severity: monaco.MarkerSeverity?.Error || 8,
      source: p.source,
    }));
    monaco.editor.setModelMarkers(model, 'algolens-ast', markers);
  }, [problems]);

  useEffect(() => {
    if (!isPlaying || events.length === 0) return undefined;
    const timer = setInterval(() => {
      setStepIndex((prev) => {
        const next = prev + 1;
        if (next >= events.length) {
          setIsPlaying(false);
          return prev;
        }
        const nextEvt = events[next];
        if (nextEvt && breakpoints.has(nextEvt.line)) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 240);
    return () => clearInterval(timer);
  }, [isPlaying, events, breakpoints]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || typeof editor.deltaDecorations !== 'function') return;
    const nextDecorations = [];
    if (currentEvent?.line) {
      nextDecorations.push({
        range: {
          startLineNumber: currentEvent.line,
          startColumn: 1,
          endLineNumber: currentEvent.line,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: 'bg-cyan-500/15 border-l-2 border-cyan-400',
        },
      });
    }
    for (const line of breakpoints) {
      nextDecorations.push({
        range: {
          startLineNumber: line,
          startColumn: 1,
          endLineNumber: line,
          endColumn: 1,
        },
        options: {
          isWholeLine: false,
          glyphMarginClassName: 'bg-[#C8102E] rounded-full',
        },
      });
    }
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, nextDecorations);
  }, [currentEvent?.line, breakpoints]);

  const scheduleAutosave = useCallback((updatedProject, fileIdToClear) => {
    setSaveStatus('Saving...');
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      saveProject(updatedProject);
      if (fileIdToClear) {
        setDirtyFileIds((prev) => {
          const next = new Set(prev);
          next.delete(fileIdToClear);
          return next;
        });
      }
      setSaveStatus('Saved locally');
    }, 400);
  }, []);

  const updateActiveProject = useCallback(
    (updater, { immediateSave = false, dirtyFileId = null } = {}) => {
      setProjects((prev) => {
        const current = prev.find((p) => p.id === activeProject.id) || prev[0];
        const nextProj = typeof updater === 'function' ? updater(current) : updater;
        if (immediateSave) {
          const saved = saveProject(nextProj);
          if (dirtyFileId) {
            setDirtyFileIds((d) => {
              const copy = new Set(d);
              copy.delete(dirtyFileId);
              return copy;
            });
          }
          setSaveStatus('Saved locally');
          return saved;
        }
        if (dirtyFileId) {
          setDirtyFileIds((d) => new Set(d).add(dirtyFileId));
        }
        scheduleAutosave(nextProj, dirtyFileId);
        return prev.map((p) => (p.id === nextProj.id ? nextProj : p));
      });
    },
    [activeProject.id, scheduleAutosave]
  );

  const invalidateTrace = useCallback(() => {
    setIsPlaying(false);
    setTraceStale(true);
  }, []);

  const handleSourceChange = (nextVal) => {
    const val = nextVal ?? '';
    invalidateTrace();
    updateActiveProject(
      (proj) => ({
        ...proj,
        files: proj.files.map((f) =>
          f.id === activeFile.id ? { ...f, content: val, updatedAt: new Date().toISOString() } : f
        ),
      }),
      { dirtyFileId: activeFile.id }
    );
  };

  const handleInputChange = (nextVal) => {
    invalidateTrace();
    updateActiveProject((proj) => ({ ...proj, rawInput: nextVal }));
  };

  const handleManualSave = useCallback(() => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setProjects(saveProject(activeProject));
    setDirtyFileIds(new Set());
    setSaveStatus('Saved locally');
  }, [activeProject]);

  const toggleBreakpoint = useCallback((lineNumber) => {
    const line = Math.max(1, Math.floor(Number(lineNumber) || 1));
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });
  }, []);

  const ensurePythonClient = useCallback(() => {
    if (!pythonClientRef.current) {
      pythonClientRef.current = createPythonSandboxClient({
        onStatusChange: (info) => {
          setPythonRuntimeInfo({
            status: info.status,
            pythonVersion: info.pythonVersion || null,
            initDurationMs: info.initDurationMs ?? null,
          });
        },
      });
    }
    return pythonClientRef.current;
  }, []);

  const handleRun = useCallback(async () => {
    if (running || !langMeta.executable) return;
    runSeqRef.current += 1;
    const runId = `run-${runSeqRef.current}`;
    activeRunIdRef.current = runId;

    setRunning(true);
    setIsPlaying(false);
    setExecError(null);
    setTraceStale(false);
    setBottomCollapsed(false);
    setBottomTab('output');

    if (languageView === 'python') {
      setTrace(null);
      setPythonOutput(null);
      const pyClient = ensurePythonClient();
      try {
        // Initialize Pyodide BEFORE launching the full-screen web overlay so it never stays stuck during cold-start download
        if (pyClient.getStatus() !== PYTHON_RUNTIME_STATUS.READY) {
          await pyClient.initialize();
        }
        if (activeRunIdRef.current !== runId) return;
        mascotCtrlRef.current?.startExecution(runId);

        const pyResult = await pyClient.execute({ source, rawInput });
        if (activeRunIdRef.current !== runId) return;
        setPythonOutput(pyResult);
        if (!pyResult.ok && pyResult.error) {
          setExecError(pyResult.error);
        }
        mascotCtrlRef.current?.completeExecution(runId, { ok: Boolean(pyResult.ok) });
      } catch (err) {
        if (err?.name === 'AbortError') {
          mascotCtrlRef.current?.cancelExecution(runId);
        } else {
          setExecError(err instanceof Error ? err.message : 'Python execution failed.');
          mascotCtrlRef.current?.completeExecution(runId, { ok: false });
        }
      } finally {
        if (activeRunIdRef.current === runId) {
          setRunning(false);
        }
      }
      return;
    }

    setPythonOutput(null);
    mascotCtrlRef.current?.startExecution(runId);

    try {
      const result = await workerClientRef.current.execute({ source, rawInput });
      if (activeRunIdRef.current !== runId) return;
      setTrace(result);
      if (!result.ok && result.error) {
        setExecError(result.error);
      }

      const evts = result.events || [];
      if (evts.length > 0 && breakpoints.size > 0) {
        const bpIdx = evts.findIndex((e) => breakpoints.has(e.line));
        setStepIndex(bpIdx >= 0 ? bpIdx : 0);
      } else {
        setStepIndex(0);
      }

      mascotCtrlRef.current?.completeExecution(runId, { ok: Boolean(result.ok) });
    } catch (err) {
      if (err?.name === 'AbortError') {
        mascotCtrlRef.current?.cancelExecution(runId);
      } else {
        setExecError(err instanceof Error ? err.message : 'Execution failed.');
        mascotCtrlRef.current?.completeExecution(runId, { ok: false });
      }
    } finally {
      if (activeRunIdRef.current === runId) {
        setRunning(false);
      }
    }
  }, [running, langMeta.executable, languageView, source, rawInput, breakpoints, ensurePythonClient]);

  const handleSubmit = useCallback(async () => {
    if (running || !langMeta.executable) return;
    runSeqRef.current += 1;
    const runId = `submit-${runSeqRef.current}`;
    activeRunIdRef.current = runId;

    setRunning(true);
    setIsPlaying(false);
    setExecError(null);
    setBottomCollapsed(false);
    setBottomTab('tests');

    if (languageView === 'python') {
      const pyClient = ensurePythonClient();
      try {
        if (pyClient.getStatus() !== PYTHON_RUNTIME_STATUS.READY) {
          await pyClient.initialize();
        }
        if (activeRunIdRef.current !== runId) return;
        mascotCtrlRef.current?.startExecution(runId);

        const algoId = activeFile?.reference?.algorithmId;
        const suite = algoId ? PYTHON_EXAMPLE_SUITES[algoId] : null;
        const report = await evaluateTestSuite(pyClient, source, suite);
        if (activeRunIdRef.current !== runId) return;
        setTestReport(report);

        const pyResult = await pyClient.execute({ source, rawInput });
        if (activeRunIdRef.current !== runId) return;
        setPythonOutput(pyResult);

        const ok = report.supported ? report.allPassed : Boolean(pyResult.ok);
        mascotCtrlRef.current?.completeExecution(runId, { ok });
      } catch (err) {
        if (err?.name === 'AbortError') {
          mascotCtrlRef.current?.cancelExecution(runId);
        } else {
          setExecError(err instanceof Error ? err.message : 'Python evaluation failed.');
          mascotCtrlRef.current?.completeExecution(runId, { ok: false });
        }
      } finally {
        if (activeRunIdRef.current === runId) {
          setRunning(false);
        }
      }
      return;
    }

    mascotCtrlRef.current?.startExecution(runId);

    try {
      const algoId = activeFile?.reference?.algorithmId;
      const suite = algoId ? EXAMPLE_TEST_SUITES[algoId] : null;
      const report = await evaluateTestSuite(workerClientRef.current, source, suite);
      if (activeRunIdRef.current !== runId) return;
      setTestReport(report);

      const traceRes = await workerClientRef.current.execute({ source, rawInput });
      if (activeRunIdRef.current !== runId) return;
      setTrace(traceRes);
      setStepIndex(Math.max(0, (traceRes.events?.length || 1) - 1));
      setTraceStale(false);

      const ok = report.supported ? report.allPassed : Boolean(traceRes.ok);
      mascotCtrlRef.current?.completeExecution(runId, { ok });
    } catch (err) {
      if (err?.name === 'AbortError') {
        mascotCtrlRef.current?.cancelExecution(runId);
      } else {
        setExecError(err instanceof Error ? err.message : 'Submit evaluation failed.');
        mascotCtrlRef.current?.completeExecution(runId, { ok: false });
      }
    } finally {
      if (activeRunIdRef.current === runId) {
        setRunning(false);
      }
    }
  }, [running, langMeta.executable, languageView, activeFile, source, rawInput, ensurePythonClient]);

  const handleCancel = useCallback(() => {
    workerClientRef.current?.cancel();
    pythonClientRef.current?.cancel();
    mascotCtrlRef.current?.cancelExecution(activeRunIdRef.current);
    setRunning(false);
  }, []);

  // Scoped keyboard shortcuts: Ctrl/Cmd+S, Ctrl/Cmd+Enter (never captures Space)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleManualSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualSave, handleRun]);

  const handleContinue = () => {
    if (events.length === 0) return;
    setIsPlaying(false);
    for (let i = stepIndex + 1; i < events.length; i += 1) {
      if (breakpoints.has(events[i].line)) {
        setStepIndex(i);
        return;
      }
    }
    setStepIndex(events.length - 1);
  };

  const handleStepOver = () => {
    if (events.length === 0 || stepIndex >= events.length - 1) return;
    const baseDepth = events[stepIndex]?.callStack?.length || 1;
    for (let i = stepIndex + 1; i < events.length; i += 1) {
      if ((events[i].callStack?.length || 1) <= baseDepth) {
        setStepIndex(i);
        return;
      }
    }
    setStepIndex(events.length - 1);
  };

  const handleStepOut = () => {
    if (events.length === 0 || stepIndex >= events.length - 1) return;
    const baseDepth = events[stepIndex]?.callStack?.length || 1;
    if (baseDepth <= 1) {
      setStepIndex(events.length - 1);
      return;
    }
    for (let i = stepIndex + 1; i < events.length; i += 1) {
      if ((events[i].callStack?.length || 1) < baseDepth) {
        setStepIndex(i);
        return;
      }
    }
    setStepIndex(events.length - 1);
  };

  const handleSelectExample = (id) => {
    const ex = CODE_STUDIO_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    const res = createFileInProject(activeProject, {
      name: `${ex.id}.js`,
      language: 'js-subset',
      content: ex.source,
      reference: {
        algorithmId: ex.id,
        language: 'javascript',
        title: ex.title,
        originalSource: ex.source,
        kind: 'curriculum',
      },
    });
    if (!res.error) {
      updateActiveProject({ ...res.project, rawInput: ex.rawInput }, { immediateSave: true });
      setTrace(null);
      setTraceStale(false);
      setStepIndex(0);
      setExecError(null);
      setTestReport(null);
    }
  };

  const handleImportCurriculum = async (algoId, langId) => {
    try {
      const fileSpec = await loadCurriculumImplementationForStudio(algoId, langId);
      const res = createFileInProject(activeProject, fileSpec);
      if (res.error) {
        setExecError(res.error);
        return;
      }
      updateActiveProject(res.project, { immediateSave: true });
      setCompareMode(false);
      setTrace(null);
      setExecError(null);
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Failed to import curriculum code.');
    }
  };

  const handleImportPracticeChallenge = (challenge) => {
    const ext = getExtensionForLanguage(challenge.language);
    const res = createFileInProject(activeProject, {
      name: `${challenge.id}${ext}`,
      language: challenge.language,
      content: challenge.source,
      reference: {
        algorithmId: challenge.exampleId || challenge.id,
        language: challenge.language,
        title: challenge.title,
        originalSource: challenge.source,
        kind: 'challenge',
      },
    });
    if (!res.error) {
      updateActiveProject(
        { ...res.project, rawInput: challenge.rawInput || activeProject.rawInput },
        { immediateSave: true }
      );
      setTrace(null);
      setExecError(null);
    }
  };

  const handleDownloadFile = (file) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportProject = () => {
    const json = exportProjectBundle(activeProject);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.replace(/[^a-z0-9-_]/gi, '_')}.algolens.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProjectJson = (rawJson) => {
    try {
      const { project, projects: nextList } = importProjectBundle(rawJson);
      setProjects(nextList);
      setActiveProjectId(project.id);
      setExecError(null);
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Project import failed.');
    }
  };

  const handleRestoreOriginal = () => {
    if (!activeFile?.reference?.originalSource) return;
    const orig = activeFile.reference.originalSource;
    updateActiveProject(
      (proj) => ({
        ...proj,
        files: proj.files.map((f) =>
          f.id === activeFile.id ? { ...f, content: orig, updatedAt: new Date().toISOString() } : f
        ),
      }),
      { immediateSave: true, dirtyFileId: activeFile.id }
    );
    setConfirmRestore(false);
    invalidateTrace();
  };

  const updatePref = (updates) => {
    const next = saveStudioPrefs(updates);
    setPrefs(next);
  };

  const startHorizontalResize = (side, startX, initialWidth, minW, maxW, prefKey) => {
    const onMove = (ev) => {
      const delta = side === 'left' ? ev.clientX - startX : startX - ev.clientX;
      const nextW = Math.min(maxW, Math.max(minW, Math.round(initialWidth + delta)));
      updatePref({ [prefKey]: nextW });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const resolvedEditorTheme = useMemo(() => {
    if (prefs.editorTheme === 'auto') {
      return isDark ? 'algolens-dark' : 'algolens-light';
    }
    if (prefs.editorTheme === 'vs-dark') return 'algolens-dark';
    if (prefs.editorTheme === 'light') return 'algolens-light';
    return prefs.editorTheme;
  }, [prefs.editorTheme, isDark]);

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco || monacoRef.current;
    if (monaco) registerStudioMonacoThemes(monaco);
    if (typeof editor.onMouseDown === 'function') {
      editor.onMouseDown((e) => {
        if (e?.target?.position?.lineNumber && e?.target?.type === 2) {
          toggleBreakpoint(e.target.position.lineNumber);
        }
      });
    }
    if (typeof editor.onDidChangeCursorPosition === 'function') {
      editor.onDidChangeCursorPosition((e) => {
        if (e?.position) {
          setCursorPos({ line: e.position.lineNumber, column: e.position.column });
        }
      });
    }
    requestAnimationFrame(() => editor.layout?.());
  };

  return (
    <div
      data-testid="developer-studio-root"
      data-zen-mode={zenMode ? 'true' : 'false'}
      className="flex flex-col h-full overflow-hidden bg-[#0D1117] light:bg-slate-50 text-[#E6EDF3] light:text-slate-900 relative"
    >
      {/* Lazy-loaded WebByte Mascot & Web-Shooting Overlay */}
      <Suspense fallback={null}>
        <MascotStage
          state={mascotState}
          enabled={prefs.mascotAnimations}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      {/* Compact Single-Row Command Toolbar (reserves right decorative anchor area for WebByte on >= sm) */}
      <header className="shrink-0 border-b border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 sm:pr-28 lg:pr-32">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            aria-label={explorerOpen ? 'Collapse Explorer' : 'Expand Explorer'}
            onClick={() => setExplorerOpen((v) => !v)}
            className="p-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-100 hover:bg-[#212830]"
          >
            {explorerOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
          </button>
          <Code2 className="w-4 h-4 text-[#C8102E] shrink-0" />
          <h1 className="text-xs sm:text-sm font-bold tracking-tight truncate">
            Code Studio — Developer Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Execution Language Mode"
            value={languageView}
            onChange={(e) => {
              const nextLang = e.target.value;
              updateActiveProject(
                (proj) => ({
                  ...proj,
                  files: proj.files.map((f) =>
                    f.id === activeFile.id ? { ...f, language: nextLang } : f
                  ),
                }),
                { immediateSave: true }
              );
            }}
            className="rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 px-2 py-1 text-xs"
          >
            <option value="js-subset">Educational JavaScript — Executable</option>
            <option value="python">Python — Executable</option>
            <option value="c">C99 — Editing Only</option>
            <option value="cpp">C++17 — Editing Only</option>
            <option value="java">Java 17 — Editing Only</option>
          </select>

          <button
            type="button"
            onClick={handleManualSave}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium hover:bg-[#212830]"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Save</span>
          </button>

          {activeFile?.reference?.originalSource && (
            <>
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${
                  compareMode
                    ? 'border-[#C8102E] bg-[#C8102E]/15 text-[#F1F5F9] light:text-[#C8102E]'
                    : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Compare</span>
              </button>

              {confirmRestore ? (
                <div className="flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs">
                  <span>Restore?</span>
                  <button
                    type="button"
                    onClick={handleRestoreOriginal}
                    className="font-bold text-amber-300 light:text-amber-800 hover:underline"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRestore(false)}
                    className="text-[#8B949E] hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRestore(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Restore</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            aria-label={inspectorCollapsed ? 'Expand Debug Inspector' : 'Collapse Debug Inspector'}
            onClick={() => setInspectorCollapsed((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${
              !inspectorCollapsed
                ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300 light:text-cyan-800'
                : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50'
            }`}
          >
            {inspectorCollapsed ? (
              <PanelRightOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelRightClose className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline">Inspector</span>
          </button>

          <button
            type="button"
            aria-label={zenMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
            onClick={toggleZenMode}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${
              zenMode
                ? 'border-[#C8102E] bg-[#C8102E]/20 text-[#F1F5F9] light:text-[#C8102E]'
                : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50'
            }`}
          >
            {zenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{zenMode ? 'Exit Focus' : 'Focus Mode'}</span>
          </button>

          {/* Settings Toggle */}
          <div className="relative">
            <button
              type="button"
              aria-label="Studio Settings"
              onClick={() => setShowSettings((v) => !v)}
              className="p-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 hover:bg-[#212830]"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>

            {showSettings && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-xl p-3 z-50 space-y-2.5 text-xs">
                <div className="font-semibold border-b border-[#30363D] light:border-slate-200 pb-1.5">
                  Developer Studio Settings
                </div>
                <label className="flex items-center justify-between">
                  <span>Font Size ({prefs.fontSize}px)</span>
                  <input
                    type="range"
                    min={11}
                    max={20}
                    value={prefs.fontSize}
                    onChange={(e) => updatePref({ fontSize: Number(e.target.value) })}
                    className="w-24"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Editor Theme</span>
                  <select
                    value={prefs.editorTheme}
                    onChange={(e) => updatePref({ editorTheme: e.target.value })}
                    className="rounded border border-[#30363D] bg-[#0D1117] light:bg-slate-100 px-1.5 py-0.5"
                  >
                    <option value="auto">Auto</option>
                    <option value="algolens-dark">AlgoLens Dark</option>
                    <option value="algolens-light">AlgoLens Light</option>
                  </select>
                </label>
                <label className="flex items-center justify-between">
                  <span>Minimap</span>
                  <input
                    type="checkbox"
                    checked={prefs.minimap}
                    onChange={(e) => updatePref({ minimap: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Word Wrap</span>
                  <input
                    type="checkbox"
                    checked={prefs.wordWrap === 'on'}
                    onChange={(e) => updatePref({ wordWrap: e.target.checked ? 'on' : 'off' })}
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Mascot Animations</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.mascotAnimations}
                    aria-label="Mascot Animations"
                    onClick={() => updatePref({ mascotAnimations: !prefs.mascotAnimations })}
                    className={`px-2 py-0.5 rounded font-semibold ${
                      prefs.mascotAnimations
                        ? 'bg-[#C8102E] text-white'
                        : 'bg-[#212830] text-[#8B949E]'
                    }`}
                  >
                    {prefs.mascotAnimations ? 'On' : 'Off'}
                  </button>
                </label>
              </div>
            )}
          </div>

          {running ? (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={!langMeta.executable}
                onClick={handleRun}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#123A70] hover:bg-[#194c91] disabled:opacity-45 text-white text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run & Trace</span>
              </button>
              <button
                type="button"
                disabled={!langMeta.executable}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#C8102E] hover:bg-[#e01b3b] disabled:opacity-45 text-white text-xs font-bold"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit</span>
              </button>
            </>
          )}
        </div>
      </header>

      {!langMeta.executable && (
        <div className="shrink-0 border-b border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200 light:text-amber-900 flex items-center gap-2">
          <Info className="w-3.5 h-3.5 shrink-0 text-amber-400" />
          <span>{langMeta.note}</span>
        </div>
      )}

      {languageView === 'python' && (
        <div
          data-testid="python-runtime-banner"
          className="shrink-0 border-b border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200 light:text-cyan-900 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
            <span>
              {pythonRuntimeInfo.status === PYTHON_RUNTIME_STATUS.INITIALIZING
                ? 'Initializing isolated Python 3 WebAssembly runtime (Pyodide 0.27.4)...'
                : pythonRuntimeInfo.status === PYTHON_RUNTIME_STATUS.READY
                  ? `Isolated Python ${pythonRuntimeInfo.pythonVersion || '3'} runtime ready (opaque-origin sandbox).`
                  : pythonRuntimeInfo.status === PYTHON_RUNTIME_STATUS.RUNNING
                    ? `Executing Python ${pythonRuntimeInfo.pythonVersion || '3'} in isolated sandbox...`
                    : langMeta.note}
            </span>
          </div>
          {pythonRuntimeInfo.status === PYTHON_RUNTIME_STATUS.READY && (
            <button
              type="button"
              onClick={() => {
                pythonClientRef.current?.resetEnvironment();
                setPythonOutput(null);
              }}
              className="px-2 py-0.5 rounded border border-cyan-500/40 hover:bg-cyan-500/20 text-[11px] font-medium"
            >
              Reset Python Runtime
            </button>
          )}
        </div>
      )}

      {/* Main IDE Workbench */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {explorerOpen && (
          <>
            <div
              data-testid="studio-explorer-pane"
              className="shrink-0 h-full overflow-hidden"
              style={{ width: `${prefs.explorerWidth}px` }}
            >
              <FileExplorerSidebar
                projects={projects}
                activeProject={activeProject}
                activeFileId={activeFile?.id}
                dirtyFileIds={dirtyFileIds}
                onSelectProject={(id) => {
                  setActiveProjectId(id);
                  setTrace(null);
                  setExecError(null);
                  setCompareMode(false);
                }}
                onCreateProject={() => {
                  const { project, projects: nextList } = createProject({
                    name: `Project ${projects.length + 1}`,
                  });
                  setProjects(nextList);
                  setActiveProjectId(project.id);
                }}
                onRenameProject={(id, name) => setProjects(renameProject(id, name))}
                onDeleteProject={(id) => {
                  const nextList = deleteProject(id);
                  setProjects(nextList);
                  setActiveProjectId(nextList[0].id);
                }}
                onExportProject={handleExportProject}
                onImportProjectJson={handleImportProjectJson}
                onSelectFile={(fileId) => {
                  updateActiveProject(
                    (proj) => ({
                      ...proj,
                      activeFileId: fileId,
                      openFileIds: proj.openFileIds.includes(fileId)
                        ? proj.openFileIds
                        : [...proj.openFileIds, fileId],
                    }),
                    { immediateSave: true }
                  );
                  setCompareMode(false);
                }}
                onCreateFile={(name) => {
                  const res = createFileInProject(activeProject, { name });
                  if (res.error) setExecError(res.error);
                  else updateActiveProject(res.project, { immediateSave: true });
                }}
                onRenameFile={(fileId, name) =>
                  updateActiveProject((proj) => renameFileInProject(proj, fileId, name), {
                    immediateSave: true,
                  })
                }
                onDuplicateFile={(fileId) => {
                  const res = duplicateFileInProject(activeProject, fileId);
                  if (res.error) setExecError(res.error);
                  else updateActiveProject(res.project, { immediateSave: true });
                }}
                onDeleteFile={(fileId) =>
                  updateActiveProject((proj) => deleteFileInProject(proj, fileId), {
                    immediateSave: true,
                  })
                }
                onDownloadFile={handleDownloadFile}
                onImportCurriculum={handleImportCurriculum}
                onSelectExample={handleSelectExample}
                onLoadPracticeChallenges={() => {
                  loadPracticeStarterChallenges().then(setPracticeChallenges).catch(() => {});
                }}
                practiceChallenges={practiceChallenges}
                onImportPracticeChallenge={handleImportPracticeChallenge}
              />
            </div>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize File Explorer"
              onMouseDown={(e) =>
                startHorizontalResize('left', e.clientX, prefs.explorerWidth, 180, 360, 'explorerWidth')
              }
              className="w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-[#C8102E]/60 transition-colors hidden md:block"
            />
          </>
        )}

        {/* Center Dominant Editor + Resizable Bottom Panel */}
        <div
          data-testid="studio-editor-column"
          className="flex-1 flex flex-col min-w-0 min-h-0"
        >
          {/* Compact File-Tab Strip */}
          <div className="h-8 shrink-0 bg-[#010409] light:bg-slate-200 border-b border-[#30363D] light:border-slate-300 flex items-center justify-between px-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              {activeProject.openFileIds.map((fid) => {
                const f = activeProject.files.find((item) => item.id === fid);
                if (!f) return null;
                const isActive = f.id === activeFile?.id;
                const isDirty = dirtyFileIds.has(f.id);
                return (
                  <div
                    key={f.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-t text-xs font-mono border-t-2 ${
                      isActive
                        ? 'bg-[#0D1117] light:bg-white border-[#C8102E] text-[#E6EDF3] light:text-slate-900'
                        : 'bg-[#161B22] light:bg-slate-100 border-transparent text-[#8B949E]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveProject((proj) => ({ ...proj, activeFileId: f.id }), {
                          immediateSave: true,
                        })
                      }
                      className="truncate max-w-[140px]"
                    >
                      {f.name}
                    </button>
                    {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                    {activeProject.openFileIds.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Close tab ${f.name}`}
                        onClick={() =>
                          updateActiveProject(
                            (proj) => {
                              const nextOpen = proj.openFileIds.filter((id) => id !== f.id);
                              return {
                                ...proj,
                                openFileIds: nextOpen,
                                activeFileId: proj.activeFileId === f.id ? nextOpen[0] : proj.activeFileId,
                              };
                            },
                            { immediateSave: true }
                          )
                        }
                        className="hover:text-rose-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-[#8B949E]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {CODE_STUDIO_LIMITS.MAX_INSTRUCTIONS} ops / {CODE_STUDIO_LIMITS.WALL_CLOCK_TIMEOUT_MS}ms
              </span>
              {currentEvent?.line && <span className="text-cyan-400">L{currentEvent.line}</span>}
            </div>
          </div>

          {/* Monaco Editor / Diff Editor (takes all remaining vertical & horizontal space) */}
          <div className="flex-1 min-h-0 relative bg-[#0D1117] light:bg-white">
            <Suspense
              fallback={
                <textarea
                  aria-label="Code Editor Fallback"
                  value={source}
                  onChange={(e) => handleSourceChange(e.target.value)}
                  className="w-full h-full p-3 font-mono text-xs bg-[#0D1117] text-[#E6EDF3] resize-none outline-none"
                />
              }
            >
              {compareMode && activeFile?.reference?.originalSource ? (
                <MonacoDiffEditor
                  height="100%"
                  language={langMeta.monacoId}
                  theme={resolvedEditorTheme}
                  original={activeFile.reference.originalSource}
                  modified={source}
                  options={{
                    readOnly: true,
                    fontSize: prefs.fontSize,
                    minimap: { enabled: false },
                    automaticLayout: true,
                  }}
                />
              ) : (
                <MonacoEditor
                  height="100%"
                  path={activeFile?.name || 'main.js'}
                  language={langMeta.monacoId}
                  theme={resolvedEditorTheme}
                  value={source}
                  onChange={handleSourceChange}
                  onMount={handleEditorMount}
                  options={{
                    minimap: { enabled: prefs.minimap },
                    fontSize: prefs.fontSize,
                    wordWrap: prefs.wordWrap,
                    glyphMargin: true,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                    autoIndent: 'full',
                    matchBrackets: 'always',
                  }}
                />
              )}
            </Suspense>
          </div>

          {/* Bottom Resizable & Collapsible Panels */}
          <StudioBottomPanel
            activeTab={bottomTab}
            onSelectTab={setBottomTab}
            collapsed={bottomCollapsed}
            onToggleCollapse={() => setBottomCollapsed((v) => !v)}
            height={prefs.bottomHeight}
            onChangeHeight={(h) => updatePref({ bottomHeight: h })}
            rawInput={rawInput}
            onInputChange={handleInputChange}
            problems={problems}
            onJumpToLine={(line) => {
              editorRef.current?.revealLineInCenter?.(line);
              editorRef.current?.setPosition?.({ lineNumber: line, column: 1 });
              editorRef.current?.focus?.();
            }}
            execError={execError}
            currentEvent={currentEvent}
            pythonOutput={pythonOutput}
            supportsTimeTravel={langMeta.supportsTimeTravel}
            events={events}
            stepIndex={stepIndex}
            onStepChange={(idx) => {
              setIsPlaying(false);
              setStepIndex(idx);
            }}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onContinue={handleContinue}
            onStepOver={handleStepOver}
            onStepOut={handleStepOut}
            traceStale={traceStale}
            testReport={testReport}
          />
        </div>

        {/* Right Collapsible & Resizable Debugging Inspector (0px reserved when collapsed) */}
        {!inspectorCollapsed && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize Debug Inspector"
              onMouseDown={(e) =>
                startHorizontalResize('right', e.clientX, prefs.inspectorWidth, 220, 380, 'inspectorWidth')
              }
              className="w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-[#C8102E]/60 transition-colors hidden sm:block"
            />
            <div
              data-testid="studio-inspector-pane"
              className="shrink-0 h-full overflow-hidden hidden sm:block"
              style={{ width: `${prefs.inspectorWidth}px` }}
            >
              <StudioDebugInspector
                collapsed={false}
                onToggleCollapse={() => setInspectorCollapsed(true)}
                breakpoints={breakpoints}
                bpLineInput={bpLineInput}
                onBpLineInputChange={setBpLineInput}
                onToggleBreakpoint={toggleBreakpoint}
                onClearBreakpoints={() => setBreakpoints(new Set())}
                currentEvent={currentEvent}
              />
            </div>
          </>
        )}
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-6 shrink-0 px-3 border-t border-[#30363D] light:border-slate-300 bg-[#010409] light:bg-slate-200 flex items-center justify-between text-[11px] font-mono text-[#8B949E] light:text-slate-700">
        <div className="flex items-center gap-3 truncate">
          <span className="text-[#E6EDF3] light:text-slate-900 font-semibold">{langMeta.label}</span>
          <span>
            Ln {cursorPos.line}, Col {cursorPos.column}
          </span>
          <span className="hidden sm:inline">Spaces: 2</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            {saveStatus}
          </span>
          <span className="hidden md:inline" data-testid="mascot-status-label">
            WebByte: {prefs.mascotAnimations ? mascotState : 'Off'}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default CodeStudioPage;
