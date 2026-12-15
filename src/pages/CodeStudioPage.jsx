import { PROJECT_LIMITS } from '../codestudio/projectStorage.js';
import { runOwnedDocumentFormat } from '../codestudio/ownedDocumentFormat.js';
import { createDifferentialReservation } from '../intelligence/differentialReservation.js';
import { prepareGeneratedTests } from '../intelligence/generatedTestIntegration.js';
import { createEditorLifecycle } from '../codestudio/editorLifecycle.js';
import {
  parseBreakpointLine,
  clampTraceIndex,
  findFirstBreakpoint,
  navigateTrace,
  advanceTracePlayback,
} from '../codestudio/debuggerNavigation.js';

import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  Cpu,
  Columns2,
  History,
  Wand2,
  Sparkles,
  FileCode2,
  Brain,
} from 'lucide-react';
import { useOptionalTheme } from '../context/ThemeContext.jsx';
import { useOptionalSettings } from '../context/SettingsContext.jsx';
import { CODE_STUDIO_EXAMPLES } from '../codestudio/examples.js';
import { createProjectAutosave } from '../codestudio/projectAutosave.js';
import { CODE_STUDIO_LIMITS } from '../codestudio/interpreter/limits.js';
import {
  listProjects,
  saveProjectWithStatus,
  createProject,
  deleteProjectWithStatus,
  createFileInProject,
  renameFileInProjectWithStatus,
  duplicateFileInProject,
  deleteFileInProject,
  exportProjectBundle,
  importProjectBundle,
  getStudioPrefs,
  saveStudioPrefs,
  getExtensionForLanguage,
  isHeaderFilename,
  resolveProjectEntrypoint,
  setProjectEntrypoint,
} from '../codestudio/projectStorage.js';
import {
  createRevision,
  deleteRevision,
  exportProjectHistoryJson,
  listRevisions,
  pruneProjectHistory,
} from '../codestudio/versionHistory.js';
import { getSnippetsForLanguage } from '../codestudio/snippets.js';
import { registerStudioCommands, clearStudioCommands } from '../codestudio/studioCommandRegistry.js';
import { VersionHistoryModal } from '../components/codestudio/VersionHistoryModal.jsx';
import { ProjectTemplatesModal } from '../components/codestudio/ProjectTemplatesModal.jsx';
import {
  ANALYTICS_EVENT_TYPES,
  classifyErrorCategory,
  recordAnalyticsEvent,
} from '../analytics/analyticsStorage.js';
import {
  saveRecoverySnapshotWithStatus,
  clearRecoverySnapshot,
  listRecoverySnapshots,
} from '../offline/projectRecovery.js';
import { prepareRecoveredProject } from '../offline/recoveryProject.js';
import { ProjectRecoveryPanel } from '../components/codestudio/ProjectRecoveryPanel.jsx';
import { StorageManagementModal } from '../components/offline/StorageManagementModal.jsx';
import { diagnoseFileLanguageMismatch } from '../execution/languageCapabilities.js';
import {
  EXAMPLE_TEST_SUITES,
  PYTHON_EXAMPLE_SUITES,
  loadCurriculumImplementationForStudio,
  loadPracticeStarterChallenges,
} from '../codestudio/curriculumIntegration.js';
import { PYTHON_RUNTIME_STATUS } from '../codestudio/pythonSandboxClient.js';
import {
  analyzeSourceDiagnostics,
  getStudioLanguageMeta,
  registerStudioCompletions,
  registerStudioMonacoThemes,
} from '../codestudio/languageSupport.js';
import { createExecutionController } from '../execution/executionController.js';
import { EXECUTION_MODES, EXECUTION_STATUS } from '../execution/executionContract.js';
import {
  LOADING_LEVELS,
  OPERATION_STATES,
  sharedAdaptiveLoadingStore,
} from '../loading/adaptiveLoadingEngine.js';
import { createMascotController, MASCOT_STATES } from '../codestudio/mascot/mascotStateMachine.js';
import { FileExplorerSidebar } from '../components/codestudio/FileExplorerSidebar.jsx';
import { StudioBottomPanel } from '../components/codestudio/StudioBottomPanel.jsx';
import { StudioDebugInspector } from '../components/codestudio/StudioDebugInspector.jsx';
import { LanguageCapabilitySelect } from '../components/codestudio/LanguageCapabilitySelect.jsx';
import { JavaRuntimeInfoPanel } from '../components/codestudio/JavaRuntimeInfoPanel.jsx';
import { RuntimeManagerModal } from '../components/codestudio/RuntimeManagerModal.jsx';
import { SaveStatusIndicator, SaveConfirmationToast } from '../components/codestudio/SaveStatusIndicator.jsx';
import { useCompanionPreferences } from '../hooks/useCompanionPreferences.js';
import { DEFAULT_STUDIO_PREFS } from '../codestudio/projectStorage.js';

const MonacoEditor = lazy(async () => {
  const [{ default: Editor, loader }, monaco, intellisense] = await Promise.all([
    import('@monaco-editor/react'),
    import('monaco-editor/esm/vs/editor/editor.api'),
    import('../codestudio/intellisenseProvider.js'),
  ]);
  loader.config({ monaco });
  registerStudioCompletions(monaco);
  intellisense.registerEnhancedIntellisense(monaco);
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

const IntelligenceCenterPanel = lazy(() =>
  import('../components/codestudio/IntelligenceCenterPanel.jsx').then((m) => ({
    default: m.IntelligenceCenterPanel,
  }))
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
  const companionPrefs = useCompanionPreferences();
  const isDark = themeCtx ? themeCtx.isDark : true;
  const reducedMotion = Boolean(settingsCtx?.effectiveReducedMotion);

  const [searchParams, setSearchParams] = useOptionalQueryParams();

  const [projects, setProjects] = useState(() => listProjects());
  const [activeProjectId, setActiveProjectId] = useState(() => listProjects()[0]?.id || 'starter-workspace');
  const [prefs, setPrefs] = useState(() => getStudioPrefs());
  const [dirtyFileIds, setDirtyFileIds] = useState(() => new Set());
  const [saveStatus, setSaveStatus] = useState('Saved locally');
  const [saveChipState, setSaveChipState] = useState('saved');
  const [lastSavedAt, setLastSavedAt] = useState(() => Date.now());
  const [saveToast, setSaveToast] = useState(null);
  const saveToastTimerRef = useRef(null);
  const [runCelebration, setRunCelebration] = useState(null);
  const celebrationTimerRef = useRef(null);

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

  // Layout panels (Explorer 228px default on desktop, Debug Inspector collapsed by default)
  const [explorerOpen, setExplorerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [inspectorCollapsed, setInspectorCollapsed] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const preZenPanelsRef = useRef({ explorerOpen: true, inspectorCollapsed: true });

  const [bottomTab, setBottomTab] = useState('output');
  const [bottomCollapsed, setBottomCollapsed] = useState(() => Boolean(getStudioPrefs().bottomCollapsed));
  const [bottomMaximized, setBottomMaximized] = useState(() => Boolean(getStudioPrefs().bottomMaximized));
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
  const playbackOwnerRef = useRef(null);

  const stopTracePlayback = useCallback(() => {
    const owner = playbackOwnerRef.current;
    playbackOwnerRef.current = null;

    if (owner) {
      clearTimeout(owner.timer);
    }

    setIsPlaying(false);
  }, []);
  const [trace, setTrace] = useState(null);
  const [traceStale, setTraceStale] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [execError, setExecError] = useState(null);
  const [pendingRename, setPendingRename] = useState(false);
  const [testReport, setTestReport] = useState(null);
  const [pythonOutput, setPythonOutput] = useState(null);
  const [pythonRuntimeInfo, setPythonRuntimeInfo] = useState({
    status: PYTHON_RUNTIME_STATUS.UNAVAILABLE,
    pythonVersion: null,
    initDurationMs: null,
  });
  const [runtimeStates, setRuntimeStates] = useState({});
  const [runtimeManagerOpen, setRuntimeManagerOpen] = useState(false);
  const [highlightRuntimeId, setHighlightRuntimeId] = useState(null);

  // P07.7 Advanced Developer Studio state
  const [splitMode, setSplitMode] = useState('none'); // 'none' | 'vertical' | 'horizontal'
  const [secondaryFileId, setSecondaryFileId] = useState(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [recoverySnapshots, setRecoverySnapshots] = useState(
    () => listRecoverySnapshots()
  );
  const [recoveryPanelOpen, setRecoveryPanelOpen] = useState(true);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [snippetsMenuOpen, setSnippetsMenuOpen] = useState(false);
  const [intelligenceOpen, setIntelligenceOpen] = useState(false);
  const [storageModalOpen, setStorageModalOpen] = useState(false);
  const [revisions, setRevisions] = useState(() => listRevisions(activeProject?.id));
  const [compareConfig, setCompareConfig] = useState({
    sourceType: 'canonical', // 'canonical' | 'file' | 'revision'
    targetFileId: null,
    revision: null,
    inline: false,
  });
  const [formatNotice, setFormatNotice] = useState(null);

  const [customTestsRunning, setCustomTestsRunning] = useState(false);

  useEffect(() => {
    setRevisions(listRevisions(activeProject?.id));
    if (activeProject?.files?.length > 1) {
      const alt = activeProject.files.find((f) => f.id !== activeFile?.id);
      setSecondaryFileId((prev) =>
        prev && activeProject.files.some((f) => f.id === prev) ? prev : alt?.id || null
      );
    } else {
      setSecondaryFileId(null);
      setSplitMode('none');
    }
  }, [activeProject?.id, activeProject?.files, activeFile?.id]);

  const langMeta = useMemo(
    () =>
      getStudioLanguageMeta(languageView, {
        pythonStatus: pythonRuntimeInfo.status,
        pythonVersion: pythonRuntimeInfo.pythonVersion,
        runtimeStates,
      }),
    [languageView, pythonRuntimeInfo.status, pythonRuntimeInfo.pythonVersion, runtimeStates]
  );

  // Mascot state machine
  const [mascotState, setMascotState] = useState(MASCOT_STATES.HIDDEN);
  const [swingSeq, setSwingSeq] = useState(0);
  const mascotCtrlRef = useRef(null);
  const latestMascotConfigRef = useRef({
    enabled: false,
    exitEnabled: true,
    intensity: 'standard',
    speed: 'balanced',
    reducedMotion: false,
  });
  const lastFailedTargetKeyRef = useRef(null);
  const runSeqRef = useRef(0);
  const activeRunIdRef = useRef(null);

  const [differentialRunning, setDifferentialRunning] =
    useState(false);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef(null);

  const [editorEpoch, setEditorEpoch] = useState(0);

  const releaseEditorDecorations = useCallback(
    (expectedEditor = null) => {
      const owner = decorationsRef.current;

      if (!owner) return;

      if (
        expectedEditor &&
        owner.editor !== expectedEditor
      ) return;

      decorationsRef.current = null;

      try {
        if (owner.collection) {
          owner.collection.clear();
        } else if (owner.ids.length > 0) {
          if (
            typeof owner.model?.deltaDecorations === 'function'
          ) {
            owner.model.deltaDecorations(owner.ids, []);
          } else {
            owner.editor.deltaDecorations?.(
              owner.ids,
              []
            );
          }
        }
      } catch {
        // The underlying editor or model may already be disposed.
      }
    },
    []
  );
  const executionControllerRef = useRef(null);
  const autosaveCoordinatorRef = useRef(null);

  const importGenerationRef = useRef(0);
  const curriculumImportRef = useRef(null);
  const practiceLoadRef = useRef(null);
  const importMountedRef = useRef(false);

  const [importScopeEpoch, setImportScopeEpoch] = useState(0);

  const invalidateImportOperations = useCallback(() => {
    importGenerationRef.current += 1;
    curriculumImportRef.current = null;
    practiceLoadRef.current = null;
  }, []);

  useLayoutEffect(() => {
    importMountedRef.current = true;

    return () => {
      importMountedRef.current = false;
      invalidateImportOperations();
    };
  }, [invalidateImportOperations]);
  const projectsRef = useRef(projects);
  const activePersistenceProjectRef = useRef(activeProject.id);
  const unsavedProjectsRef = useRef(new Map());
  const dirtyFilesByProjectRef = useRef(new Map());

  useLayoutEffect(() => {
    projectsRef.current = projects;
    activePersistenceProjectRef.current = activeProject.id;

    setDirtyFileIds(new Set(
      dirtyFilesByProjectRef.current.get(activeProject.id) || []
    ));
  }, [projects, activeProject.id]);

  // Initialize unified execution controller & mascot controller once per route entry
  useEffect(() => {
    executionControllerRef.current = createExecutionController({
      pythonOptions: {
        onStatusChange: (info) => {
          setPythonRuntimeInfo({
            status: info.status,
            pythonVersion: info.pythonVersion || null,
            initDurationMs: info.initDurationMs ?? null,
          });
        },
      },
    });
    const rm = executionControllerRef.current.getRuntimeManager();
    setRuntimeStates(rm.getAllStates());
    const unsubRuntime = rm.subscribe(setRuntimeStates);
    rm.refreshAll().catch(() => {});

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('algolens:mascot-enter'));
    }

    const effectiveMascotEnabled = Boolean(
      prefs.mascotAnimations &&
        companionPrefs.spidyEnabled &&
        companionPrefs.celebrationWebByteReactionsEnabled !== undefined
    );
    const ctrl = createMascotController({
      onStateChange: setMascotState,
      onSwingBoost: (seq) => setSwingSeq(seq),
      reducedMotion,
      enabled: effectiveMascotEnabled,
      entranceEnabled: companionPrefs.spidyEntranceEnabled,
      exitEnabled: companionPrefs.spidyExitEnabled,
      clickSwingEnabled: companionPrefs.spidyClickSwingEnabled,
      idleEnabled: companionPrefs.spidyIdleEnabled,
      executionWebEnabled:
        companionPrefs.spidyExecutionWebEnabled &&
        companionPrefs.celebrationWebByteReactionsEnabled,
      intensity: companionPrefs.spidyIntensity,
      speed: companionPrefs.spidySpeed,
    });
    mascotCtrlRef.current = ctrl;
    // Start entrance on next animation frame so initial Studio layout & Monaco import scheduling never stutter frame 0
    const entranceRaf =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(() => ctrl.startEntrance())
        : (ctrl.startEntrance(), null);

    const onScopeChange = (e) => {
      if (e?.detail?.area === 'scope') {
        const previousRunId = activeRunIdRef.current;

        activeRunIdRef.current = null;

        if (previousRunId) {
          sharedAdaptiveLoadingStore.cancelOperation(previousRunId);
          mascotCtrlRef.current?.cancelExecution(previousRunId);
        }

        invalidateImportOperations();
        setImportScopeEpoch(previous => previous + 1);
        setPracticeChallenges([]);
        setPendingRename(false);

        autosaveCoordinatorRef.current?.cancelAll();
        unsavedProjectsRef.current.clear();
        dirtyFilesByProjectRef.current.clear();

        setRecoverySnapshots(listRecoverySnapshots());
        setRecoveryPanelOpen(true);

        setHistoryModalOpen(false);
        setRevisions([]);
        setCompareMode(false);
        setCompareConfig({
          sourceType: 'canonical',
          targetFileId: null,
          revision: null,
          inline: false,
        });

        setDirtyFileIds(new Set());
        setSaveChipState('saved');
        setSaveStatus('Saved locally');

        if (celebrationTimerRef.current) {
          clearTimeout(celebrationTimerRef.current);
          celebrationTimerRef.current = null;
        }

        executionControllerRef.current?.resetOnAccountChange();

        setRunning(false);
        setCustomTestsRunning(false);
        setIsPlaying(false);
        setBreakpoints(new Set());
        setBpLineInput('1');
        setTrace(null);
        setTraceStale(false);
        setStepIndex(0);
        setPythonOutput(null);
        setTestReport(null);
        setRunCelebration(null);
        setExecError(null);
        const refreshed = listProjects();
        projectsRef.current = refreshed;
        activePersistenceProjectRef.current = refreshed[0]?.id;
        setProjects(refreshed);
        setActiveProjectId(refreshed[0]?.id || 'starter-workspace');
      }
    };
    window.addEventListener('algolens:storage-updated', onScopeChange);

    return () => {
      const previousRunId = activeRunIdRef.current;

      activeRunIdRef.current = null;

      if (previousRunId) {
        sharedAdaptiveLoadingStore.cancelOperation(previousRunId);
        mascotCtrlRef.current?.cancelExecution(previousRunId);
      }

      if (entranceRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(entranceRaf);
      }
      unsubRuntime();
      window.removeEventListener('algolens:storage-updated', onScopeChange);
      autosaveCoordinatorRef.current?.cancelAll();
      if (saveToastTimerRef.current) clearTimeout(saveToastTimerRef.current);
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      sharedAdaptiveLoadingStore.clearByCategory('studio-execution');
      const exitCfg = latestMascotConfigRef.current;
      if (
        typeof window !== 'undefined' &&
        exitCfg.enabled &&
        exitCfg.exitEnabled &&
        !exitCfg.reducedMotion &&
        ctrl.getState() !== MASCOT_STATES.HIDDEN
      ) {
        window.dispatchEvent(
          new CustomEvent('algolens:mascot-exit', {
            detail: { intensity: exitCfg.intensity, speed: exitCfg.speed },
          })
        );
      }
      ctrl.dispose();
      mascotCtrlRef.current = null;
      executionControllerRef.current?.dispose();
      executionControllerRef.current = null;
      window.dispatchEvent(new CustomEvent('algolens:studio-zen', { detail: { zenMode: false } }));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync mascot preferences without replaying entrance
  const effectiveMascotEnabled = Boolean(prefs.mascotAnimations && companionPrefs.spidyEnabled);
  useEffect(() => {
    latestMascotConfigRef.current = {
      enabled: effectiveMascotEnabled,
      exitEnabled: companionPrefs.spidyExitEnabled,
      intensity: companionPrefs.spidyIntensity,
      speed: companionPrefs.spidySpeed,
      reducedMotion,
    };
    mascotCtrlRef.current?.updatePreferences({
      reducedMotion,
      enabled: effectiveMascotEnabled,
      entranceEnabled: companionPrefs.spidyEntranceEnabled,
      exitEnabled: companionPrefs.spidyExitEnabled,
      clickSwingEnabled: companionPrefs.spidyClickSwingEnabled,
      idleEnabled: companionPrefs.spidyIdleEnabled,
      executionWebEnabled:
        companionPrefs.spidyExecutionWebEnabled &&
        companionPrefs.celebrationWebByteReactionsEnabled,
      intensity: companionPrefs.spidyIntensity,
      speed: companionPrefs.spidySpeed,
    });
  }, [
    reducedMotion,
    effectiveMascotEnabled,
    companionPrefs.spidyEntranceEnabled,
    companionPrefs.spidyExitEnabled,
    companionPrefs.spidyClickSwingEnabled,
    companionPrefs.spidyIdleEnabled,
    companionPrefs.spidyExecutionWebEnabled,
    companionPrefs.celebrationWebByteReactionsEnabled,
    companionPrefs.spidyIntensity,
    companionPrefs.spidySpeed,
  ]);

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
          const saveRes = saveProjectWithStatus(res.project);
          if (!saveRes.ok) {
            setSaveStatus('Save failed — export recommended');
          }
          return saveRes.projects;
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

  const events = useMemo(
    () => Array.isArray(trace?.events) ? trace.events : [],
    [trace]
  );

  const currentEvent =
    events[clampTraceIndex(stepIndex, events)] || null;

  const problems = useMemo(
    () => analyzeSourceDiagnostics(source, languageView, activeFile?.name),
    [source, languageView, activeFile?.name]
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
      severity:
        p.severity === 'warning'
          ? monaco.MarkerSeverity?.Warning || 4
          : p.severity === 'info'
            ? monaco.MarkerSeverity?.Info || 2
            : monaco.MarkerSeverity?.Error || 8,
      source: p.source,
    }));
    monaco.editor.setModelMarkers(model, 'algolens-ast', markers);
  }, [problems, editorEpoch]);



  useEffect(() => {
    if (!langMeta.supportsTimeTravel && ['variables', 'callstack', 'timeline'].includes(bottomTab)) {
      setBottomTab('output');
    }
  }, [langMeta.supportsTimeTravel, bottomTab]);

  useLayoutEffect(() => {
    if (
      !isPlaying ||
      !langMeta.supportsTimeTravel ||
      traceStale ||
      running ||
      customTestsRunning ||
      events.length === 0
    ) {
      return undefined;
    }

    const transition = advanceTracePlayback(
      events,
      stepIndex,
      breakpoints
    );

    if (transition.index === stepIndex &&
        !transition.playing) {
      stopTracePlayback();
      return undefined;
    }

    const owner = { timer: null };

    playbackOwnerRef.current = owner;

    owner.timer = setTimeout(() => {
      if (playbackOwnerRef.current !== owner) return;

      playbackOwnerRef.current = null;

      setStepIndex(transition.index);
      setIsPlaying(transition.playing);
    }, 240);

    return () => {
      clearTimeout(owner.timer);

      if (playbackOwnerRef.current === owner) {
        playbackOwnerRef.current = null;
      }
    };
  }, [
    isPlaying,
    events,
    stepIndex,
    breakpoints,
    traceStale,
    running,
    customTestsRunning,
    langMeta.supportsTimeTravel,
    stopTracePlayback,
  ]);

  useEffect(() => {
    const editor = editorRef.current;

    if (!editor) return undefined;

    releaseEditorDecorations();

    const nextDecorations = [];

    const executionLine = parseBreakpointLine(
      currentEvent?.line,
      source
    );

    if (
      !traceStale &&
      langMeta.supportsTimeTravel &&
      executionLine !== null
    ) {
      nextDecorations.push({
        range: {
          startLineNumber: executionLine,
          startColumn: 1,
          endLineNumber: executionLine,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: 'bg-cyan-500/15 border-l-2 border-cyan-400',
        },
      });
    }

    if (langMeta.supportsTimeTravel) {
      for (const candidate of breakpoints) {
        const line = parseBreakpointLine(
          candidate,
          source
        );

        if (line === null) continue;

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
    }

    const owner = {
      editor,
      model: editor.getModel?.() ?? null,
      collection: null,
      ids: [],
    };

    try {
      if (
        typeof editor.createDecorationsCollection === 'function'
      ) {
        owner.collection =
          editor.createDecorationsCollection(
            nextDecorations
          );
      } else if (
        typeof editor.deltaDecorations === 'function'
      ) {
        owner.ids = editor.deltaDecorations(
          [],
          nextDecorations
        ) || [];
      }

      decorationsRef.current = owner;
    } catch {
      // A disposed editor cannot receive new decorations.
      return undefined;
    }

    return () => {
      if (decorationsRef.current === owner) {
        releaseEditorDecorations(editor);
      }
    };
  }, [
    currentEvent?.line,
    breakpoints,
    traceStale,
    source,
    activeProject.id,
    activeFile?.id,
    langMeta.supportsTimeTravel,
    editorEpoch,
    releaseEditorDecorations,
  ]);

  const showSaveToast = useCallback((toast) => {
    setSaveToast(toast);
    if (saveToastTimerRef.current) clearTimeout(saveToastTimerRef.current);
    saveToastTimerRef.current = setTimeout(() => {
      setSaveToast(null);
    }, 2600);
  }, []);

  const triggerRunCelebration = useCallback(
    (level, detail = '', { isDemo = false } = {}) => {
      if (!companionPrefs.successCelebrationEnabled) return;
      if (level === 'tests_passed' && !companionPrefs.celebrationTestsPassedEnabled) return;
      if (level === 'error_recovery' && !companionPrefs.celebrationErrorRecoveryEnabled) return;
      if (
        (level === 'execution' || level === 'compile_execute') &&
        !companionPrefs.celebrationRunEnabled
      ) {
        return;
      }

      const targetKey = `${activeProject?.id || 'default'}:${activeFile?.id || activeFile?.name || 'entry'}`;
      let effectiveLevel = level;
      let effectiveDetail = detail;
      if (
        !isDemo &&
        (level === 'execution' || level === 'compile_execute') &&
        lastFailedTargetKeyRef.current === targetKey &&
        companionPrefs.celebrationErrorRecoveryEnabled
      ) {
        lastFailedTargetKeyRef.current = null;
        effectiveLevel = 'error_recovery';
        effectiveDetail = detail ? `Error resolved · ${detail}` : 'Successful run after correction';
      }

      const durationMs = effectiveLevel === 'tests_passed' ? 2400 : 1400;
      setRunCelebration({ level: effectiveLevel, detail: effectiveDetail, isDemo, id: Date.now() });
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = setTimeout(() => {
        setRunCelebration(null);
      }, durationMs);

      if (companionPrefs.celebrationCompanionReactionsEnabled && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('algolens:companion-celebrate', {
            detail: { level: effectiveLevel, kind: 'execution', detail: effectiveDetail, isDemo },
          })
        );
      }

      if (companionPrefs.celebrationSoundEnabled && !reducedMotion && typeof window !== 'undefined') {
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(effectiveLevel === 'tests_passed' ? 660 : 523.25, ctx.currentTime);
            gain.gain.setValueAtTime(0.03, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.19);
          }
        } catch {
          // Ignore audio context restrictions
        }
      }
    },
    [
      activeProject?.id,
      activeFile?.id,
      activeFile?.name,
      companionPrefs.successCelebrationEnabled,
      companionPrefs.celebrationRunEnabled,
      companionPrefs.celebrationTestsPassedEnabled,
      companionPrefs.celebrationErrorRecoveryEnabled,
      companionPrefs.celebrationCompanionReactionsEnabled,
      companionPrefs.celebrationSoundEnabled,
      reducedMotion,
    ]
  );

  const markRunFailedForRecovery = useCallback(() => {
    const targetKey = `${activeProject?.id || 'default'}:${activeFile?.id || activeFile?.name || 'entry'}`;
    lastFailedTargetKeyRef.current = targetKey;
  }, [activeProject?.id, activeFile?.id, activeFile?.name]);

  const replaceLocalProjects = useCallback((nextProjects) => {
    projectsRef.current = nextProjects;
    setProjects(nextProjects);
  }, []);

  const mergePersistedProjects = useCallback((persistedProjects) => {
    const local = new Map(
      projectsRef.current.map(project => [project.id, project])
    );

    for (const project of persistedProjects) {
      if (!unsavedProjectsRef.current.has(project.id)) {
        local.set(project.id, project);
      }
    }

    replaceLocalProjects([...local.values()]);
  }, [replaceLocalProjects]);

  const handlePersistenceResult = useCallback(({
    project,
    projectId,
    reason,
    result,
  }) => {
    if (result.ok) {
      if (
        unsavedProjectsRef.current.get(projectId) === project
      ) {
        unsavedProjectsRef.current.delete(projectId);
      }

      dirtyFilesByProjectRef.current.delete(projectId);

      const recoveryCleared =
        clearRecoverySnapshot(projectId);

      setRecoverySnapshots(current =>
        current.filter(snapshot =>
          snapshot.projectId !== projectId ||
          !recoveryCleared
        )
      );

      if (!recoveryCleared) {
        setExecError(
          'Project saved, but recovery snapshot cleanup failed.'
        );
      }

      if (
        activePersistenceProjectRef.current === projectId
      ) {
        setDirtyFileIds(new Set());
        setLastSavedAt(Date.now());

        setSaveChipState(
          reason === 'autosave' ? 'autosaved' : 'saved'
        );

        setSaveStatus(
          reason === 'autosave'
            ? 'Autosaved locally'
            : 'Saved locally'
        );
      }

      return;
    }

    // Keep the latest unsaved snapshot in memory.
    // Never replace it with the older persisted inventory.
    unsavedProjectsRef.current.set(projectId, project);

    const recoveryResult = saveRecoverySnapshotWithStatus(project);

    if (!recoveryResult.ok) {
      setExecError(
        `${recoveryResult.error} Export your unsaved project immediately.`
      );
    }

    if (
      activePersistenceProjectRef.current === projectId
    ) {
      setSaveChipState('error');
      setSaveStatus('Save failed — export recommended');

      setExecError(
        !recoveryResult.ok
          ? `${recoveryResult.error} Export your unsaved project immediately.`
          : result.error || 'Unable to save project locally.'
      );

      showSaveToast({
        kind: 'error',
        title: 'Project save failed',
        subtitle:
          result.error ||
          'Export your project to avoid data loss.',
      });
    }
  }, [showSaveToast]);

  useLayoutEffect(() => {
    const coordinator = createProjectAutosave({
      save: saveProjectWithStatus,
      onResult: handlePersistenceResult,
    });

    autosaveCoordinatorRef.current = coordinator;

    return () => {
      coordinator.dispose();

      if (
        autosaveCoordinatorRef.current === coordinator
      ) {
        autosaveCoordinatorRef.current = null;
      }
    };
  }, [handlePersistenceResult]);

  useLayoutEffect(() => {
    if (
      unsavedProjectsRef.current.has(activeProject.id)
    ) {
      setSaveChipState('unsaved');
      setSaveStatus('Unsaved changes');
    } else {
      setSaveChipState('saved');
      setSaveStatus('Saved locally');
    }
  }, [activeProject.id]);

  const updateActiveProject = useCallback(
    (updater, {
      immediateSave = false,
      dirtyFileId = null,
    } = {}) => {
      const current = projectsRef.current.find(
        project => project.id === activeProject.id
      );

      if (!current) return false;

      const updated =
        typeof updater === 'function'
          ? updater(current)
          : updater;

      if (!updated || updated.id !== current.id) {
        return false;
      }

      const nextProject = {
        ...updated,
        updatedAt: new Date().toISOString(),
      };

      const nextProjects = projectsRef.current.map(
        project =>
          project.id === nextProject.id
            ? nextProject
            : project
      );

      unsavedProjectsRef.current.set(
        nextProject.id,
        nextProject
      );

      if (dirtyFileId) {
        const dirty = new Set(
          dirtyFilesByProjectRef.current.get(
            nextProject.id
          ) || []
        );

        dirty.add(dirtyFileId);

        dirtyFilesByProjectRef.current.set(
          nextProject.id,
          dirty
        );

        setDirtyFileIds(new Set(dirty));
      }

      replaceLocalProjects(nextProjects);

      const recoveryResult =
        saveRecoverySnapshotWithStatus(nextProject);

      if (!recoveryResult.ok) {
        setExecError(
          `${recoveryResult.error} Export your unsaved project.`
        );
      }

      const coordinator = autosaveCoordinatorRef.current;

      if (!coordinator) {
        setSaveChipState('error');
        setSaveStatus('Save failed — export recommended');
        return false;
      }

      if (immediateSave) {
        return coordinator.saveNow(
          nextProject,
          'immediate'
        ).ok;
      }

      setSaveChipState('saving');
      setSaveStatus('Saving...');

      return coordinator.enqueue(nextProject);
    },
    [activeProject.id, replaceLocalProjects]
  );

  const invalidateTrace = useCallback(() => {
    stopTracePlayback();
    setTraceStale(true);
  }, [stopTracePlayback]);

  const handleSourceChange = useCallback((nextVal) => {
    const val = nextVal ?? '';
    invalidateTrace();
    setBreakpoints(new Set());
    updateActiveProject(
      (proj) => {
        const nextProj = {
          ...proj,
          files: proj.files.map((f) =>
            f.id === activeFile.id ? { ...f, content: val, updatedAt: new Date().toISOString() } : f
          ),
        };
        return nextProj;
      },
      { dirtyFileId: activeFile.id }
    );
  }, [activeFile?.id, invalidateTrace, updateActiveProject]);

  const handleInputChange = (nextVal) => {
    invalidateTrace();
    updateActiveProject((proj) => ({ ...proj, rawInput: nextVal }));
  };

  function findCurrentRecoverySnapshot(snapshot) {
    return listRecoverySnapshots().find(item =>
      item.projectId === snapshot?.projectId &&
      JSON.stringify(item) === JSON.stringify(snapshot)
    );
  }

  function handleRecoverProject(snapshot) {
    const current = findCurrentRecoverySnapshot(snapshot);

    if (!current) {
      return {
        ok: false,
        error: 'Recovery snapshot has changed or is no longer available.',
      };
    }

    if (activeRunIdRef.current !== null) {
      return {
        ok: false,
        error: 'Stop the active execution before recovering a project.',
      };
    }

    if (
      unsavedProjectsRef.current.has(current.projectId)
    ) {
      return {
        ok: false,
        error: 'This project has newer unsaved edits in the current session. Save or export those edits first.',
      };
    }

    const original = projectsRef.current.find(
      project => project.id === current.projectId
    );

    const existingIds = new Set([
      ...projectsRef.current.map(project => project.id),
      ...listProjects().map(project => project.id),
    ]);

    let projectId;

    do {
      projectId = `recovered-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    } while (existingIds.has(projectId));

    const prepared = prepareRecoveredProject(
      current,
      original,
      { projectId }
    );

    if (!prepared.ok) return prepared;

    const project = prepared.project;

    const result = saveProjectWithStatus(project);

    if (!result.ok) {
      return {
        ok: false,
        error:
          `${result.error || 'Unable to save recovered project.'} ` +
          'Your original recovery snapshot is retained. Export it to preserve the complete source.',
      };
    }

    // Only consume the original recovery record after
    // the independent recovered project has been saved.

    mergePersistedProjects(result.projects);

    setActiveProjectId(project.id);
    setTrace(null);
    setCompareMode(false);
    setExecError(null);

    const cleared = clearRecoverySnapshot(
      current.projectId
    );

    setRecoverySnapshots(listRecoverySnapshots());

    if (!cleared) {
      showSaveToast({
        kind: 'error',
        title: 'Recovered project saved',
        subtitle:
          'The original recovery snapshot could not be removed.',
      });
    } else {
      showSaveToast({
        kind: 'success',
        title: 'Project recovered',
        subtitle: project.name,
      });
    }

    return { ok: true };
  }

  function handleExportRecoverySnapshot(snapshot) {
    const current = findCurrentRecoverySnapshot(snapshot);

    if (!current) {
      return {
        ok: false,
        error: 'Recovery snapshot is no longer available.',
      };
    }

    const original = projectsRef.current.find(
      project => project.id === current.projectId
    );

    const prepared = prepareRecoveredProject(
      current,
      original,
      {
        projectId: `recovery-export-${Date.now()}`,
      }
    );

    if (!prepared.ok) return prepared;

    const json = exportProjectBundle(prepared.project);

    const blob = new Blob(
      [json],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);

    try {
      const anchor = document.createElement('a');

      anchor.href = url;
      anchor.download = 'algolens-recovered-project.json';

      anchor.click();

      return { ok: true };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function handleDiscardRecoverySnapshot(snapshot) {
    const current = findCurrentRecoverySnapshot(snapshot);

    if (!current) {
      return {
        ok: false,
        error: 'Recovery snapshot has changed or is no longer available.',
      };
    }

    if (
      unsavedProjectsRef.current.has(current.projectId)
    ) {
      return {
        ok: false,
        error: 'Cannot discard recovery protection for current unsaved edits.',
      };
    }

    const cleared = clearRecoverySnapshot(
      current.projectId
    );

    if (!cleared) {
      return {
        ok: false,
        error: 'Unable to discard the recovery snapshot.',
      };
    }

    setRecoverySnapshots(listRecoverySnapshots());

    return { ok: true };
  }

  const handleManualSave = useCallback(() => {
    const latestProject = projectsRef.current.find(
      project => project.id === activeProject.id
    );

    if (!latestProject) return;

    const saveRes =
      autosaveCoordinatorRef.current?.saveNow(
        latestProject,
        'manual'
      ) || {
        ok: false,
        error: 'Project persistence is unavailable.',
      };
    if (saveRes.ok) {
      setDirtyFileIds(new Set());
      const now = Date.now();
      setLastSavedAt(now);
      setSaveChipState('saved');
      setSaveStatus('Saved locally');
      clearRecoverySnapshot(activeProject.id);
      if (activeFile) {
        createRevision({
          projectId: activeProject.id,
          fileId: activeFile.id,
          filename: activeFile.name,
          language: activeFile.language,
          content: activeFile.content,
          kind: 'auto',
          label: 'Saved Checkpoint',
        });
        setRevisions(listRevisions(activeProject.id));
      }
      showSaveToast({
        kind: 'success',
        title: 'Project saved',
        subtitle: `${activeProject.name} · just now`,
      });
    } else {
      setSaveChipState('error');
      setSaveStatus('Save failed — export recommended');
      setExecError(saveRes.error || 'Unable to save project locally.');
      showSaveToast({
        kind: 'error',
        title: 'Save failed',
        subtitle: saveRes.error || 'Export your project to avoid data loss.',
      });
    }
  }, [activeProject, activeFile, showSaveToast]);

  const breakpointContextRef = useRef(null);

  useLayoutEffect(() => {
    breakpointContextRef.current = {
      projectId: activeProject.id,
      fileId: activeFile?.id,
      source,
      supported: langMeta.supportsTimeTravel,
    };

    return () => {
      breakpointContextRef.current = null;
    };
  }, [
    activeProject.id,
    activeFile?.id,
    source,
    langMeta.supportsTimeTravel,
  ]);

  const toggleBreakpoint = useCallback((lineNumber) => {
    const context = breakpointContextRef.current;

    if (
      !context?.supported ||
      activePersistenceProjectRef.current !== context.projectId
    ) return;

    const project = projectsRef.current.find(
      item => item.id === context.projectId
    );

    const file = project?.files.find(
      item => item.id === context.fileId
    );

    if (
      !file ||
      project.activeFileId !== context.fileId
    ) return;

    const line = parseBreakpointLine(
      lineNumber,
      file.content
    );

    if (line === null) return;

    setBreakpoints(prev => {
      const next = new Set(prev);

      if (next.has(line)) {
        next.delete(line);
      } else {
        next.add(line);
      }

      return next;
    });
  }, []);

  const handleCancel = useCallback(() => {
    const cancelledRunId = activeRunIdRef.current;

    setDifferentialRunning(false);

    // Invalidate before cancellation can settle any pending promise.
    activeRunIdRef.current = null;


    setCustomTestsRunning(false);
    setRunning(false);
    setIsPlaying(false);

    const cancellation = executionControllerRef.current?.cancel();

    if (cancelledRunId) {
      sharedAdaptiveLoadingStore.cancelOperation(cancelledRunId);
      mascotCtrlRef.current?.cancelExecution(cancelledRunId);
    }

    if (cancellation?.confirmed === false) {
      setExecError(
        'Execution termination could not be confirmed. Reopen Code Studio before attempting another run.'
      );
      setBottomCollapsed(false);
      setBottomTab('output');
    }
  }, []);

  const executionContextKey = JSON.stringify([
    activeProject?.id ?? null,
    activeFile?.id ?? null,
    languageView,
  ]);

  const previousExecutionContextRef = useRef(executionContextKey);

  useLayoutEffect(() => {
    if (previousExecutionContextRef.current === executionContextKey) {
      return;
    }

    previousExecutionContextRef.current = executionContextKey;

    const previousRunId = activeRunIdRef.current;

    activeRunIdRef.current = null;

    setDifferentialRunning(false);

    let cancellation = null;

    if (previousRunId) {
      cancellation = executionControllerRef.current?.cancel();

      sharedAdaptiveLoadingStore.cancelOperation(previousRunId);
      mascotCtrlRef.current?.cancelExecution(previousRunId);
    }

    if (celebrationTimerRef.current) {
      clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = null;
    }

    setRunning(false);
    setCustomTestsRunning(false);
    setIsPlaying(false);
    setBreakpoints(new Set());
    setBpLineInput('1');
    setTrace(null);
    setTraceStale(false);
    setStepIndex(0);
    setPythonOutput(null);
    setTestReport(null);
    setRunCelebration(null);

    if (cancellation?.confirmed === false) {
      setExecError(
        'Previous execution termination could not be confirmed.'
      );
    } else {
      setExecError(null);
    }
  }, [executionContextKey]);

  const executionSourceSnapshot = JSON.stringify([
    activeProject.id,
    activeFile?.id ?? null,
    languageView,
    rawInput,
    activeProject.files.map(file => [
      file.id,
      file.name,
      file.language,
      file.content,
    ]),
    activeProject.entryFileId ?? null,
  ]);

  const previousExecutionSourceRef = useRef(
    executionSourceSnapshot
  );

  useLayoutEffect(() => {
    if (
      previousExecutionSourceRef.current ===
      executionSourceSnapshot
    ) return;

    previousExecutionSourceRef.current =
      executionSourceSnapshot;

    const obsoleteRunId = activeRunIdRef.current;

    if (!obsoleteRunId) return;

    // Invalidate ownership before cancellation can settle.
    activeRunIdRef.current = null;

    setDifferentialRunning(false);

    stopTracePlayback();

    setTraceStale(true);
    setRunning(false);
    setCustomTestsRunning(false);
    setTestReport(null);
    setPythonOutput(null);
    setRunCelebration(null);

    let cancellation = null;

    try {
      cancellation =
        executionControllerRef.current?.cancel();
    } catch {
      cancellation = { confirmed: false };
    }

    sharedAdaptiveLoadingStore.cancelOperation(
      obsoleteRunId
    );

    mascotCtrlRef.current?.cancelExecution(
      obsoleteRunId
    );

    if (cancellation?.confirmed === false) {
      setExecError(
        'Source or input changed. Previous execution termination could not be confirmed.'
      );
    } else {
      setExecError(null);
    }
  }, [
    executionSourceSnapshot,
    stopTracePlayback,
  ]);

  useLayoutEffect(() => {
    setDifferentialRunning(false);
  }, [importScopeEpoch]);

  const beginDifferentialExecution = useCallback(() => {
    const controller =
      executionControllerRef.current;

    if (
      !controller ||
      activeRunIdRef.current !== null ||
      running ||
      customTestsRunning ||
      differentialRunning
    ) {
      return {
        ok: false,
        error:
          'Another execution is active or the execution controller is unavailable.',
      };
    }

    runSeqRef.current += 1;

    const operationId =
      `differential-${runSeqRef.current}`;

    activeRunIdRef.current = operationId;

    setDifferentialRunning(true);

    stopTracePlayback();

    const ownsOperation = id =>
      activeRunIdRef.current === id &&
      executionControllerRef.current === controller;

    const releaseOperation = id => {
      if (!ownsOperation(id)) return;

      activeRunIdRef.current = null;

      setDifferentialRunning(false);
    };

    const cancelOperation = id => {
      if (!ownsOperation(id)) return;

      handleCancel();
    };

    return {
      ok: true,

      reservation: createDifferentialReservation({
        controller,
        operationId,
        ownsOperation,
        releaseOperation,
        cancelOperation,
      }),
    };
  }, [
    running,
    customTestsRunning,
    differentialRunning,
    stopTracePlayback,
    handleCancel,
  ]);

  const executeRunNow = useCallback(async (requestedMode = EXECUTION_MODES.RUN) => {
    if (
      running ||
      customTestsRunning ||
      activeRunIdRef.current !== null ||
      !langMeta.executable ||
      !executionControllerRef.current
    ) return;

    const entryResolution = resolveProjectEntrypoint(activeProject, activeFile);
    if (isHeaderFilename(activeFile?.name) && (!entryResolution.valid || !entryResolution.entryFile)) {
      setExecError(entryResolution.reason || 'Header files (.h/.hpp) cannot be executed standalone.');
      setBottomCollapsed(false);
      setBottomTab('problems');
      return;
    }

    const effectiveEntry =
      langMeta.supportsMultiFile && entryResolution.valid && entryResolution.entryFile
        ? entryResolution.entryFile
        : activeFile;
    const effectiveLang = effectiveEntry?.language || languageView;
    const projectSourceFiles = (activeProject?.files || []).map((f) => ({
      name: f.name,
      content: f.content,
    }));

    runSeqRef.current += 1;
    const runId = `run-${runSeqRef.current}`;
    activeRunIdRef.current = runId;

    setRunning(true);
    setIsPlaying(false);
    setExecError(null);
    setRunCelebration(null);
    setTraceStale(false);
    setBottomCollapsed(false);
    setBottomTab('output');

    const ctrl = executionControllerRef.current;
    sharedAdaptiveLoadingStore.startOperation({
      operationId: runId,
      category: 'studio-execution',
      level: LOADING_LEVELS.EXECUTION,
      stage: effectiveLang === 'python' ? 'Initializing Python runtime...' : `Running ${langMeta.name}...`,
      cancellable: true,
      onCancel: () => {
        if (activeRunIdRef.current === runId) {
          handleCancel();
        }
      },
      initialState: OPERATION_STATES.PROCESSING,
    });

    if (effectiveLang === 'python') {
      setTrace(null);
      setPythonOutput(null);
      const pyAdapter = ctrl.getPythonAdapter();
      try {
        if (pyAdapter.getStatus() !== PYTHON_RUNTIME_STATUS.READY) {
          sharedAdaptiveLoadingStore.updateOperation(runId, {
            state: OPERATION_STATES.INITIALIZING,
            stage: 'Initializing isolated Python runtime (Pyodide 0.27.4)...',
          });
          await pyAdapter.initialize();
        }
        if (activeRunIdRef.current !== runId) return;
        sharedAdaptiveLoadingStore.updateOperation(runId, {
          state: OPERATION_STATES.PROCESSING,
          stage: 'Executing Python in isolated sandbox...',
        });
        mascotCtrlRef.current?.startExecution(runId);

        const pyResult = await ctrl.run({
          requestId: runId,
          languageId: 'python',
          entryFile: effectiveEntry?.name || 'main.py',
          sourceFiles: projectSourceFiles.length > 0 ? projectSourceFiles : [{ name: effectiveEntry?.name || 'main.py', content: source }],
          stdin: rawInput,
          mode: EXECUTION_MODES.RUN,
        });
        if (activeRunIdRef.current !== runId) return;
        if (pyResult.cancelled || pyResult.status === EXECUTION_STATUS.CANCELLED) {
          mascotCtrlRef.current?.cancelExecution(runId);
          sharedAdaptiveLoadingStore.cancelOperation(runId);
          return;
        }
        setPythonOutput(pyResult);
        recordAnalyticsEvent({
          id: runId,
          type: pyResult.ok ? ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED : pyResult.status === EXECUTION_STATUS.COMPILE_ERROR ? ANALYTICS_EVENT_TYPES.COMPILATION_FAILED : ANALYTICS_EVENT_TYPES.EXECUTION_FAILED,
          languageId: 'python',
          algorithmId: effectiveEntry?.reference?.algorithmId || null,
          status: pyResult.status,
          durationMs: pyResult.executionDurationMs,
          errorCategory: pyResult.ok ? 'none' : classifyErrorCategory(pyResult.error, pyResult.status),
        });
        if (!pyResult.ok) {
          const message = pyResult.error || 'Python execution failed.';
          setExecError(message);
          markRunFailedForRecovery();
          sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: message, timedOut: pyResult.timeout });
        } else {
          sharedAdaptiveLoadingStore.completeOperation(runId, 'Execution completed');
          if (pyResult.ok) {
            triggerRunCelebration(
              'compile_execute',
              pyResult.executionDurationMs ? `${Math.round(pyResult.executionDurationMs)}ms` : ''
            );
          }
        }
        mascotCtrlRef.current?.completeExecution(runId, { ok: Boolean(pyResult.ok) });
      } catch (err) {
        if (activeRunIdRef.current !== runId) return;

        if (err?.name === 'AbortError') {
          mascotCtrlRef.current?.cancelExecution(runId);
          sharedAdaptiveLoadingStore.cancelOperation(runId);
        } else {
          const msg = err instanceof Error ? err.message : 'Python execution failed.';
          setExecError(msg);
          sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: msg });
          mascotCtrlRef.current?.completeExecution(runId, { ok: false });
        }
      } finally {
        if (activeRunIdRef.current === runId) {
          activeRunIdRef.current = null;
          setRunning(false);
        }
      }
      return;
    }

    if (effectiveLang !== 'js-subset') {
      // Local browser-native execution (C99 / C++17 / Java 17 compatible)
      setTrace(null);
      setPythonOutput(null);
      mascotCtrlRef.current?.startExecution(runId);
      try {
        const localRes = await ctrl.run({
          requestId: runId,
          languageId: effectiveLang,
          entryFile: effectiveEntry?.name,
          sourceFiles: projectSourceFiles.length > 0 ? projectSourceFiles : [{ name: effectiveEntry?.name || `main.${effectiveLang}`, content: source }],
          stdin: rawInput,
          mode: EXECUTION_MODES.RUN,
        });
        if (activeRunIdRef.current !== runId) return;
        if (localRes.cancelled || localRes.status === EXECUTION_STATUS.CANCELLED) {
          mascotCtrlRef.current?.cancelExecution(runId);
          sharedAdaptiveLoadingStore.cancelOperation(runId);
          return;
        }
        setPythonOutput(localRes);
        recordAnalyticsEvent({
          id: runId,
          type: localRes.ok ? ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED : localRes.status === EXECUTION_STATUS.COMPILE_ERROR ? ANALYTICS_EVENT_TYPES.COMPILATION_FAILED : ANALYTICS_EVENT_TYPES.EXECUTION_FAILED,
          languageId: effectiveLang,
          algorithmId: effectiveEntry?.reference?.algorithmId || null,
          status: localRes.status,
          durationMs: localRes.executionDurationMs,
          errorCategory: localRes.ok ? 'none' : classifyErrorCategory(localRes.error, localRes.status),
        });
        if (!localRes.ok) {
          const message = localRes.error || 'Local execution failed.';
          setExecError(message);
          markRunFailedForRecovery();
          sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: message, timedOut: localRes.timeout });
        } else {
          sharedAdaptiveLoadingStore.completeOperation(runId, 'Local execution completed');
          if (localRes.ok) {
            triggerRunCelebration(
              'compile_execute',
              localRes.executionDurationMs ? `${Math.round(localRes.executionDurationMs)}ms` : ''
            );
          }
        }
        mascotCtrlRef.current?.completeExecution(runId, { ok: Boolean(localRes.ok) });
      } catch (err) {
        if (activeRunIdRef.current !== runId) return;

        if (err?.name === 'AbortError') {
          mascotCtrlRef.current?.cancelExecution(runId);
          sharedAdaptiveLoadingStore.cancelOperation(runId);
          return;
        }

        const msg = err instanceof Error ? err.message : 'Local execution failed.';
        setExecError(msg);
        sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: msg });
        mascotCtrlRef.current?.completeExecution(runId, { ok: false });
      } finally {
        if (activeRunIdRef.current === runId) {
          activeRunIdRef.current = null;
          setRunning(false);
        }
      }
      return;
    }

    setPythonOutput(null);
    mascotCtrlRef.current?.startExecution(runId);

    try {
      const result = await ctrl.run({
        requestId: runId,
        languageId: 'js-subset',
        entryFile: activeFile?.name || 'main.js',
        sourceFiles: [{ name: activeFile?.name || 'main.js', content: source }],
        stdin: rawInput,
        mode: requestedMode === EXECUTION_MODES.TRACE ? EXECUTION_MODES.TRACE : EXECUTION_MODES.RUN,
      });
      if (activeRunIdRef.current !== runId) return;
      if (result.cancelled || result.status === EXECUTION_STATUS.CANCELLED) {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
        return;
      }
      setTrace(result);
      recordAnalyticsEvent({
        id: runId,
        type: result.ok ? ANALYTICS_EVENT_TYPES.EXECUTION_COMPLETED : ANALYTICS_EVENT_TYPES.EXECUTION_FAILED,
        languageId: 'js-subset',
        algorithmId: activeFile?.reference?.algorithmId || null,
        status: result.status,
        durationMs: result.executionDurationMs,
        errorCategory: result.ok ? 'none' : classifyErrorCategory(result.error, result.status),
      });
      if (!result.ok) {
        const message = result.error || 'Execution failed.';
        setExecError(message);
        markRunFailedForRecovery();
        sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: message, timedOut: result.timeout });
      } else {
        sharedAdaptiveLoadingStore.completeOperation(runId, 'Execution completed');
        if (result.ok) {
          triggerRunCelebration(
            'execution',
            result.executionDurationMs ? `${Math.round(result.executionDurationMs)}ms` : ''
          );
        }
      }

      const evts = Array.isArray(result.events)
        ? result.events
        : [];
      if (requestedMode === EXECUTION_MODES.RUN) {
        // Normal Run displays final output immediately without requiring timeline navigation
        setStepIndex(Math.max(0, evts.length - 1));
      } else if (evts.length > 0 && breakpoints.size > 0) {
        setStepIndex(
          findFirstBreakpoint(evts, breakpoints)
        );
      } else {
        setStepIndex(0);
      }

      mascotCtrlRef.current?.completeExecution(runId, { ok: Boolean(result.ok) });
    } catch (err) {
      if (activeRunIdRef.current !== runId) return;

      if (err?.name === 'AbortError') {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
      } else {
        const msg = err instanceof Error ? err.message : 'Execution failed.';
        setExecError(msg);
        sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: msg });
        mascotCtrlRef.current?.completeExecution(runId, { ok: false });
      }
    } finally {
      if (activeRunIdRef.current === runId) {
        activeRunIdRef.current = null;
        setRunning(false);
      }
    }
  }, [running, customTestsRunning, langMeta, languageView, activeProject, activeFile, source, rawInput, breakpoints, triggerRunCelebration, markRunFailedForRecovery, handleCancel]);

  const executeSubmitNow = useCallback(async () => {
    if (
      running ||
      customTestsRunning ||
      activeRunIdRef.current !== null ||
      !langMeta.executable ||
      !executionControllerRef.current
    ) return;
    runSeqRef.current += 1;
    const runId = `submit-${runSeqRef.current}`;
    activeRunIdRef.current = runId;

    setRunning(true);
    setIsPlaying(false);
    setExecError(null);
    setRunCelebration(null);
    setBottomCollapsed(false);
    setBottomTab('tests');

    const ctrl = executionControllerRef.current;
    sharedAdaptiveLoadingStore.startOperation({
      operationId: runId,
      category: 'studio-execution',
      level: LOADING_LEVELS.EXECUTION,
      stage: 'Evaluating submission test suite...',
      cancellable: true,
      onCancel: () => {
        if (activeRunIdRef.current === runId) {
          handleCancel();
        }
      },
      initialState: OPERATION_STATES.PROCESSING,
    });

    const algoId = activeFile?.reference?.algorithmId;
    const suite =
      languageView === 'python'
        ? (algoId ? PYTHON_EXAMPLE_SUITES[algoId] : null)
        : languageView === 'js-subset'
          ? (algoId ? EXAMPLE_TEST_SUITES[algoId] : null)
          : null;

    try {
      if (languageView === 'python') {
        const pyAdapter = ctrl.getPythonAdapter();
        if (pyAdapter.getStatus() !== PYTHON_RUNTIME_STATUS.READY) {
          await pyAdapter.initialize();
        }
      }
      if (activeRunIdRef.current !== runId) return;
      mascotCtrlRef.current?.startExecution(runId);

      const report = await ctrl.submit({
        languageId: languageView,
        sourceFiles: [{ name: activeFile?.name || 'main.js', content: source }],
        entryFile: activeFile?.name || 'main.js',
        testCases: suite || [],
      });
      if (activeRunIdRef.current !== runId) return;
      setTestReport(report);

      if (report?.cancelled) {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
        return;
      }

      const res = await ctrl.run({
        requestId: `${runId}-run`,
        languageId: languageView,
        entryFile: activeFile?.name || 'main.js',
        sourceFiles: [{ name: activeFile?.name || 'main.js', content: source }],
        stdin: rawInput,
        mode: languageView === 'js-subset' ? EXECUTION_MODES.TRACE : EXECUTION_MODES.RUN,
      });
      if (activeRunIdRef.current !== runId) return;

      if (res.cancelled || res.status === EXECUTION_STATUS.CANCELLED) {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
        return;
      }

      if (languageView === 'js-subset') {
        setTrace(res);
        setStepIndex(Math.max(0, (res.events?.length || 1) - 1));
        setTraceStale(false);
      } else {
        setPythonOutput(res);
      }

      const ok = report.supported ? report.allPassed : Boolean(res.ok);
      if (ok) {
        sharedAdaptiveLoadingStore.completeOperation(runId, 'Submission evaluated');
        triggerRunCelebration(
          report.supported && report.allPassed ? 'tests_passed' : 'execution',
          report.supported ? `${report.passedCount}/${report.totalCount}` : ''
        );
      } else {
        sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: res.error || report.message });
      }
      mascotCtrlRef.current?.completeExecution(runId, { ok });
    } catch (err) {
      if (activeRunIdRef.current !== runId) return;

      if (err?.name === 'AbortError') {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
      } else {
        const msg = err instanceof Error ? err.message : 'Submit evaluation failed.';
        setExecError(msg);
        sharedAdaptiveLoadingStore.failOperation(runId, { errorMessage: msg });
        mascotCtrlRef.current?.completeExecution(runId, { ok: false });
      }
    } finally {
      if (activeRunIdRef.current === runId) {
        activeRunIdRef.current = null;
        setRunning(false);
      }
    }
  }, [running, customTestsRunning, langMeta.executable, languageView, activeFile, source, rawInput, triggerRunCelebration, handleCancel]);

  const validateBeforeExecution = useCallback(() => {
    if (
      running ||
      customTestsRunning ||
      activeRunIdRef.current !== null
    ) return false;
    if (pendingRename) {
      setExecError(
        'A file rename is pending confirmation. Press Enter or click ✓ to confirm, or Escape to cancel before running.'
      );
      setBottomCollapsed(false);
      setBottomTab('output');
      return false;
    }
    const mismatch = diagnoseFileLanguageMismatch(activeFile?.name, languageView);
    if (mismatch) {
      setExecError(mismatch.message);
      setBottomCollapsed(false);
      setBottomTab('problems');
      return false;
    }
    if (!langMeta.executable) {
      if (langMeta.requiresInstall) {
        setHighlightRuntimeId(langMeta.runtimeId || null);
        setRuntimeManagerOpen(true);
      }
      return false;
    }
    return true;
  }, [running, customTestsRunning, pendingRename, activeFile?.name, languageView, langMeta]);

  const handleRun = useCallback(() => {
    if (!validateBeforeExecution()) return;
    executeRunNow(EXECUTION_MODES.RUN);
  }, [validateBeforeExecution, executeRunNow]);

  const handleRunAndTrace = useCallback(() => {
    if (!langMeta.supportsTimeTravel) return;
    if (!validateBeforeExecution()) return;
    executeRunNow(EXECUTION_MODES.TRACE);
  }, [langMeta.supportsTimeTravel, validateBeforeExecution, executeRunNow]);

  const handleSubmit = useCallback(() => {
    if (!validateBeforeExecution()) return;
    executeSubmitNow();
  }, [validateBeforeExecution, executeSubmitNow]);

  const formatterContextRef = useRef(null);
  const formatterRequestRef = useRef(0);

  useLayoutEffect(() => {
    const context = {
      projectId: activeProject.id,
      fileId: activeFile?.id,
      source,
      language: languageView,
    };

    formatterContextRef.current = context;

    setFormatNotice('');

    return () => {
      if (formatterContextRef.current === context) {
        formatterContextRef.current = null;
      }

      formatterRequestRef.current += 1;
    };
  }, [
    activeProject.id,
    activeFile?.id,
    source,
    languageView,
    importScopeEpoch,
  ]);

  const handleFormatDocument = useCallback(async () => {
    const context = formatterContextRef.current;

    if (
      !activeFile ||
      !importMountedRef.current ||
      !context ||
      context.projectId !== activeProject.id ||
      context.fileId !== activeFile.id ||
      context.source !== source ||
      context.language !== languageView
    ) return;

    const request = ++formatterRequestRef.current;
    const generation = importGenerationRef.current;

    const ownsRequest = () => {
      if (
        !importMountedRef.current ||
        importGenerationRef.current !== generation ||
        formatterContextRef.current !== context ||
        formatterRequestRef.current !== request ||
        activePersistenceProjectRef.current !== context.projectId
      ) return false;

      const currentProject = projectsRef.current.find(
        project => project.id === context.projectId
      );

      const currentFile = currentProject?.files.find(
        file => file.id === context.fileId
      );

      return currentFile?.content === context.source;
    };

    await runOwnedDocumentFormat({
      source,
      language: languageView,
      loadFormatter: () => import('../codestudio/formatter.js'),
      isCurrent: ownsRequest,
      apply: handleSourceChange,
      notify: setFormatNotice,
    });
  }, [
    activeProject.id,
    activeFile,
    source,
    languageView,
    handleSourceChange,
  ]);

  const handleInsertSnippet = useCallback((snippetCode) => {
    if (!activeFile) return;
    const next = source.trim() ? `${source.replace(/\s+$/, '')}\n\n${snippetCode}` : snippetCode;
    handleSourceChange(next);
    setSnippetsMenuOpen(false);
  }, [activeFile, source, handleSourceChange]);

  const handleCreateFromTemplate = useCallback((tpl) => {
    if (!tpl) return;
    const { project, projects: nextList, error } = createProject({
      name: tpl.name,
      rawInput: tpl.rawInput || '',
      files: tpl.files,
      testCases: tpl.testCases || [],
    });
    if (!project) {
      setExecError(error || 'Unable to create project.');
      return;
    }
    mergePersistedProjects(nextList);
    setActiveProjectId(project.id);
    setTrace(null);
    setExecError(null);
    setCompareMode(false);
  }, [mergePersistedProjects]);

  const handleRunCustomTestCases = useCallback(async (casesToRun) => {
    if (
      !validateBeforeExecution() ||
      !executionControllerRef.current ||
      activeRunIdRef.current !== null
    ) return;

    if (!Array.isArray(casesToRun) || casesToRun.length === 0) return;

    const entryRes = resolveProjectEntrypoint(activeProject, activeFile);

    if (
      isHeaderFilename(activeFile?.name) &&
      (!entryRes.valid || !entryRes.entryFile)
    ) {
      setExecError(
        entryRes.reason ||
        'Header files (.h/.hpp) cannot be executed standalone.'
      );
      setBottomCollapsed(false);
      setBottomTab('output');
      return;
    }

    const effectiveEntry =
      langMeta.supportsMultiFile && entryRes.valid && entryRes.entryFile
        ? entryRes.entryFile
        : activeFile;

    const effectiveLang = effectiveEntry?.language || languageView;

    const projectSourceFiles =
      effectiveLang === 'js-subset'
        ? [{
          name: effectiveEntry?.name || 'main.js',
          content: effectiveEntry?.content || '',
        }]
        : (activeProject?.files || []).map(f => ({
          name: f.name,
          content: f.content,
        }));

    const testSnapshot = casesToRun.map(tc => ({ ...tc }));
    const ctrl = executionControllerRef.current;

    runSeqRef.current += 1;
    const runId = `custom-tests-${runSeqRef.current}`;

    activeRunIdRef.current = runId;

    setCustomTestsRunning(true);
    setIsPlaying(false);
    setExecError(null);
    setTestReport(null);
    setRunCelebration(null);
    setBottomCollapsed(false);
    setBottomTab('tests');

    sharedAdaptiveLoadingStore.startOperation({
      operationId: runId,
      category: 'studio-execution',
      level: LOADING_LEVELS.EXECUTION,
      stage: `Evaluating ${testSnapshot.length} custom test cases...`,
      cancellable: true,
      onCancel: () => {
        if (activeRunIdRef.current === runId) {
          handleCancel();
        }
      },
      initialState: OPERATION_STATES.PROCESSING,
    });

    try {
      mascotCtrlRef.current?.startExecution(runId);

      const report = await ctrl.submit({
        languageId: effectiveLang,
        sourceFiles: projectSourceFiles,
        entryFile: effectiveEntry?.name || 'main.js',
        testCases: testSnapshot,
      });

      if (activeRunIdRef.current !== runId) return;

      if (!report || typeof report !== 'object') {
        throw new Error('Invalid custom test execution report.');
      }

      setTestReport(report);

      if (report.cancelled) {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
        return;
      }

      if (report.supported && report.allPassed) {
        sharedAdaptiveLoadingStore.completeOperation(
          runId,
          'All custom tests passed'
        );

        mascotCtrlRef.current?.completeExecution(runId, {
          ok: true,
        });

        triggerRunCelebration(
          'tests_passed',
          `${report.passedCount}/${report.totalCount}`
        );
      } else {
        const message =
          report.message || 'One or more custom tests failed.';

        sharedAdaptiveLoadingStore.failOperation(runId, {
          errorMessage: message,
        });

        mascotCtrlRef.current?.completeExecution(runId, {
          ok: false,
        });

        if (!report.supported) {
          setExecError(message);
          setBottomTab('output');
        }
      }
    } catch (err) {
      if (activeRunIdRef.current !== runId) return;

      if (err?.name === 'AbortError') {
        mascotCtrlRef.current?.cancelExecution(runId);
        sharedAdaptiveLoadingStore.cancelOperation(runId);
        return;
      }

      const message = err instanceof Error
        ? err.message
        : 'Custom test execution failed.';

      setExecError(message);
      setBottomTab('output');

      sharedAdaptiveLoadingStore.failOperation(runId, {
        errorMessage: message,
      });

      mascotCtrlRef.current?.completeExecution(runId, {
        ok: false,
      });
    } finally {
      if (activeRunIdRef.current === runId) {
        activeRunIdRef.current = null;
        setCustomTestsRunning(false);
      }
    }
  }, [
    validateBeforeExecution,
    activeProject,
    activeFile,
    languageView,
    langMeta.supportsMultiFile,
    triggerRunCelebration,
    handleCancel,
  ]);



  // Scoped keyboard shortcuts: Ctrl/Cmd+S, Ctrl/Cmd+Enter (Run), Alt+Shift+Enter (Run & Trace), Alt+Shift+F (Format)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleManualSave();
      } else if (e.altKey && e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        handleRunAndTrace();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      } else if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleFormatDocument();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualSave, handleRun, handleRunAndTrace, handleFormatDocument]);

  const canNavigateTrace =
    langMeta.supportsTimeTravel &&
    !traceStale &&
    !running &&
    !customTestsRunning &&
    !differentialRunning &&
    events.length > 0;

  const handleTraceStepChange = (index) => {
    if (!canNavigateTrace) return;

    stopTracePlayback();

    setStepIndex(
      clampTraceIndex(index, events)
    );
  };

  const handleToggleTracePlayback = () => {
    if (isPlaying) {
      stopTracePlayback();
      return;
    }

    if (!canNavigateTrace || events.length < 2) {
      return;
    }

    if (stepIndex >= events.length - 1) {
      setStepIndex(0);
    }

    setIsPlaying(true);
  };

  const handleTraceNavigation = (action) => {
    if (!canNavigateTrace) return;

    stopTracePlayback();

    setStepIndex(previous =>
      navigateTrace(
        events,
        previous,
        action,
        breakpoints
      )
    );
  };

  const handleContinue = () => {
    handleTraceNavigation('continue');
  };

  const handleStepOver = () => {
    handleTraceNavigation('step-over');
  };

  const handleStepOut = () => {
    handleTraceNavigation('step-out');
  };

  const handleSelectExample = (id) => {
    const ex = CODE_STUDIO_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    const current = projectsRef.current.find(
      project => project.id === activeProject.id
    );

    if (
      !current ||
      activePersistenceProjectRef.current !== current.id
    ) return;

    const res = createFileInProject(current, {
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
    if (res.error) {
      setExecError(res.error);
      return;
    }

    setTrace(null);
    setTraceStale(false);
    setStepIndex(0);
    setExecError(null);
    setTestReport(null);

    updateActiveProject(
      { ...res.project, rawInput: ex.rawInput },
      { immediateSave: true }
    );
  };

  useLayoutEffect(() => {
    invalidateImportOperations();
    setPendingRename(false);
  }, [activeProject.id, invalidateImportOperations]);

  function getCurrentImportProject(operation) {
    if (
      !importMountedRef.current ||
      importGenerationRef.current !== operation.generation ||
      activePersistenceProjectRef.current !== operation.projectId
    ) {
      return null;
    }

    return projectsRef.current.find(
      project => project.id === operation.projectId
    ) || null;
  }

  const handleImportCurriculum = async (algoId, langId) => {
    if (
      !importMountedRef.current ||
      curriculumImportRef.current
    ) {
      return {
        ok: false,
        error: 'Another curriculum import is already active.',
      };
    }

    const operation = {
      projectId: activeProject.id,
      generation: importGenerationRef.current,
    };

    curriculumImportRef.current = operation;

    try {
      const fileSpec =
        await loadCurriculumImplementationForStudio(
          algoId,
          langId
        );

      if (curriculumImportRef.current !== operation) {
        return { ok: false, cancelled: true };
      }

      const current = getCurrentImportProject(operation);

      if (!current) {
        return { ok: false, cancelled: true };
      }

      // Read the latest project after loading completes.
      // Never append to a captured pre-import snapshot.

      const res = createFileInProject(current, fileSpec);

      if (res.error) {
        setExecError(res.error);

        return {
          ok: false,
          error: res.error,
        };
      }

      setCompareMode(false);
      setTrace(null);
      setExecError(null);

      const saved = updateActiveProject(
        res.project,
        { immediateSave: true }
      );

      if (!saved) {
        return {
          ok: false,
          error: 'Imported source could not be saved. Check the editor and export unsaved work.',
        };
      }

      return { ok: true };
    } catch (err) {
      if (
        curriculumImportRef.current !== operation ||
        !getCurrentImportProject(operation)
      ) {
        return { ok: false, cancelled: true };
      }

      const error = err instanceof Error
        ? err.message
        : 'Failed to import curriculum code.';

      setExecError(error);

      return { ok: false, error };
    } finally {
      if (curriculumImportRef.current === operation) {
        curriculumImportRef.current = null;
      }
    }
  };

  const handleLoadPracticeChallenges = async () => {
    if (
      !importMountedRef.current ||
      practiceLoadRef.current
    ) return;

    const operation = {
      projectId: activeProject.id,
      generation: importGenerationRef.current,
    };

    practiceLoadRef.current = operation;

    try {
      const challenges = await loadPracticeStarterChallenges();

      if (
        practiceLoadRef.current !== operation ||
        !getCurrentImportProject(operation)
      ) return;

      setPracticeChallenges(challenges);
    } catch (err) {
      if (
        practiceLoadRef.current !== operation ||
        !getCurrentImportProject(operation)
      ) return;

      setExecError(
        err instanceof Error
          ? err.message
          : 'Unable to load practice challenges.'
      );
    } finally {
      if (practiceLoadRef.current === operation) {
        practiceLoadRef.current = null;
      }
    }
  };

  const handleImportPracticeChallenge = (challenge) => {
    const current = projectsRef.current.find(
      project => project.id === activeProject.id
    );

    if (
      !current ||
      activePersistenceProjectRef.current !== current.id
    ) return;

    const ext = getExtensionForLanguage(challenge.language);
    const res = createFileInProject(current, {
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
    if (res.error) {
      setExecError(res.error);
      return;
    }

    setTrace(null);
    setExecError(null);

    updateActiveProject(
      {
        ...res.project,
        rawInput: challenge.rawInput ?? current.rawInput,
      },
      { immediateSave: true }
    );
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

  const handleExportProject = useCallback(() => {
    const json = exportProjectBundle(activeProject);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.replace(/[^a-z0-9-_]/gi, '_')}.algolens.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeProject]);

  // Register Studio commands with the global Command Palette (Ctrl+K / Cmd+K)
  useEffect(() => {
    const cmds = [
      { id: 'studio-run', name: 'Studio: Run Program', description: 'Execute active entrypoint and show final output (Ctrl+Enter)', run: handleRun },
      ...(langMeta.supportsTimeTravel
        ? [{ id: 'studio-run-trace', name: 'Studio: Run & Trace (Time-Travel)', description: 'Trace Educational JS execution step-by-step (Alt+Shift+Enter)', run: handleRunAndTrace }]
        : []),
      ...(running ? [{ id: 'studio-stop', name: 'Studio: Stop Execution', description: 'Cancel active compilation or execution', run: handleCancel }] : []),
      { id: 'studio-submit', name: 'Studio: Submit & Evaluate Tests', description: 'Run curriculum or project test suite', run: handleSubmit },
      { id: 'studio-format', name: 'Studio: Format Document', description: 'Format current file locally (Alt+Shift+F)', run: handleFormatDocument },
      { id: 'studio-runtimes', name: 'Studio: Open Runtime Manager', description: 'Manage local C/C++/Java/Python WebAssembly runtimes', run: () => setRuntimeManagerOpen(true) },
      { id: 'studio-storage', name: 'Studio: Open Storage Management Center', description: 'Inspect local storage usage and clear selective caches', run: () => setStorageModalOpen(true) },
      { id: 'studio-templates', name: 'Studio: New Project from Template', description: 'Browse project templates gallery', run: () => setTemplatesModalOpen(true) },
      { id: 'studio-history', name: 'Studio: Open Version History', description: 'View, compare, or restore local file checkpoints', run: () => setHistoryModalOpen(true) },
      { id: 'studio-split', name: 'Studio: Toggle Split Editor', description: 'Switch between single-pane and side-by-side split editor', run: () => setSplitMode((m) => (m === 'none' ? 'vertical' : 'none')) },
      { id: 'studio-compare', name: 'Studio: Toggle Diff Comparison', description: 'Compare current file against another file, revision, or canonical source', run: () => setCompareMode((v) => !v) },
      { id: 'studio-tests', name: 'Studio: Open Test Cases', description: 'Open local Test Case Manager', run: () => { setBottomCollapsed(false); setBottomTab('tests'); } },
      { id: 'studio-intelligence', name: 'Studio: Toggle Intelligence Center', description: 'Open complexity, diagnostics, test generation, and diff testing panel', run: () => setIntelligenceOpen((v) => !v) },
      { id: 'studio-zen', name: 'Studio: Toggle Focus Mode', description: 'Maximize editor workspace', run: toggleZenMode },
      { id: 'studio-export', name: 'Studio: Export Project Bundle', description: 'Download project JSON archive', run: handleExportProject },
    ];
    registerStudioCommands(cmds);
    return () => clearStudioCommands();
  }, [
    langMeta.supportsTimeTravel,
    running,
    handleRun,
    handleRunAndTrace,
    handleCancel,
    handleSubmit,
    handleFormatDocument,
    toggleZenMode,
    handleExportProject,
  ]);

  const handleImportProjectJson = (rawJson) => {
    try {
      const { project, projects: nextList } = importProjectBundle(rawJson);
      mergePersistedProjects(nextList);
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

  const editorLifecycle = useMemo(
    () => createEditorLifecycle({
      onBreakpoint: toggleBreakpoint,
      onCursorChange: setCursorPos,

      onDetach: editor => {
        releaseEditorDecorations(editor);

        if (editorRef.current === editor) {
          editorRef.current = null;
          monacoRef.current = null;
        }
      },
    }),
    [
      toggleBreakpoint,
      releaseEditorDecorations,
    ]
  );

  useLayoutEffect(() => {
    return () => {
      editorLifecycle.detach();
      releaseEditorDecorations();

      editorRef.current = null;
      monacoRef.current = null;
    };
  }, [
    editorLifecycle,
    releaseEditorDecorations,
  ]);

  const handleEditorMount = (editor, monaco) => {
    if (!editor) return;

    if (monaco) {
      registerStudioMonacoThemes(monaco);
    }

    const attached = editorLifecycle.attach(
      editor,
      monaco
    );

    if (!attached) return;

    editorRef.current = editor;
    monacoRef.current = monaco ?? null;

    setEditorEpoch(previous => previous + 1);
  };

  return (
    <div
      data-testid="developer-studio-root"
      data-zen-mode={zenMode ? 'true' : 'false'}
      className="flex flex-col h-full overflow-hidden bg-[#0D1117] light:bg-slate-50 text-[#E6EDF3] light:text-slate-900 relative"
    >
      {/* Lazy-loaded WebByte Mascot & Web-Shooting Overlay (only loaded when enabled) */}
      {effectiveMascotEnabled && (
        <Suspense fallback={null}>
          <MascotStage
            state={mascotState}
            enabled={effectiveMascotEnabled}
            reducedMotion={reducedMotion}
            intensity={companionPrefs.spidyIntensity}
            speed={companionPrefs.spidySpeed}
            idleEnabled={companionPrefs.spidyIdleEnabled}
            swingSeq={swingSeq}
            onMascotClick={() => mascotCtrlRef.current?.triggerClickSwing?.()}
          />
        </Suspense>
      )}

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
          <LanguageCapabilitySelect
            value={languageView}
            pythonStatus={pythonRuntimeInfo.status}
            pythonVersion={pythonRuntimeInfo.pythonVersion}
            runtimeStates={runtimeStates}
            onChange={(nextLang) => {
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
          />

          <button
            type="button"
            aria-label="Open Runtime Manager"
            onClick={() => {
              setHighlightRuntimeId(langMeta.runtimeId || null);
              setRuntimeManagerOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium hover:bg-[#212830]"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span className="hidden md:inline">Runtimes</span>
          </button>

          <SaveStatusIndicator
            state={saveChipState}
            lastSavedAt={lastSavedAt}
            errorMessage={saveStatus}
          />

          <button
            type="button"
            onClick={handleManualSave}
            title="Save Project (Ctrl+S)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium hover:bg-[#212830]"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={handleFormatDocument}
            title="Format Document (Alt+Shift+F)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium hover:bg-[#212830]"
          >
            <Wand2 className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden xl:inline">Format</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSnippetsMenuOpen((v) => !v)}
              title="Insert Educational Snippet"
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium hover:bg-[#212830]"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xl:inline">Snippets</span>
            </button>
            {snippetsMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-xl p-2 z-50 space-y-1 text-xs">
                <div className="px-2 py-1 font-semibold text-[#8B949E] border-b border-[#30363D] light:border-slate-200">
                  {langMeta.name} Snippets
                </div>
                {getSnippetsForLanguage(languageView).map((snip) => (
                  <button
                    key={snip.id}
                    type="button"
                    onClick={() => handleInsertSnippet(snip.code)}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[#212830] light:hover:bg-slate-100"
                  >
                    <div className="font-medium text-[#E6EDF3] light:text-slate-900">{snip.label}</div>
                    <div className="text-[10px] text-[#8B949E] truncate">{snip.description}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            title="Local Version History"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 text-xs font-medium hover:bg-[#212830]"
          >
            <History className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden xl:inline">History</span>
          </button>

          {activeProject.files.length > 1 && (
            <button
              type="button"
              onClick={() => setSplitMode((m) => (m === 'none' ? 'vertical' : m === 'vertical' ? 'horizontal' : 'none'))}
              title="Toggle Split Editor"
              className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${
                splitMode !== 'none'
                  ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300 light:text-cyan-800'
                  : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{splitMode === 'none' ? 'Split' : splitMode === 'vertical' ? 'Split V' : 'Split H'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!compareMode && !activeFile?.reference?.originalSource && activeProject.files.length > 1) {
                const other = activeProject.files.find((f) => f.id !== activeFile?.id);
                setCompareConfig((c) => ({ ...c, sourceType: 'file', targetFileId: other?.id || null }));
              }
              setCompareMode((v) => !v);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${
              compareMode
                ? 'border-[#C8102E] bg-[#C8102E]/15 text-[#F1F5F9] light:text-[#C8102E]'
                : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Compare</span>
          </button>

          {activeFile?.reference?.originalSource && (
            <>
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
            onClick={() => setIntelligenceOpen((v) => !v)}
            title="Algorithm Intelligence Center"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${
              intelligenceOpen
                ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300 light:text-cyan-800'
                : 'border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50'
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">Intelligence</span>
          </button>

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
                disabled={!langMeta.executable && !langMeta.requiresInstall}
                onClick={handleRun}
                title="Run Program (Ctrl+Enter)"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#123A70] hover:bg-[#194c91] disabled:opacity-45 text-white text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run</span>
              </button>
              {langMeta.supportsTimeTravel && (
                <button
                  type="button"
                  disabled={!langMeta.executable}
                  onClick={handleRunAndTrace}
                  title="Run & Trace Step-by-Step (Alt+Shift+Enter)"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-700 hover:bg-cyan-600 disabled:opacity-45 text-white text-xs font-bold"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Run &amp; Trace</span>
                </button>
              )}
              <button
                type="button"
                disabled={!langMeta.executable && !langMeta.requiresInstall}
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

      {languageView === 'java' && (
        <JavaRuntimeInfoPanel
          runtimeStatus={langMeta.runtimeStatus}
          onLoadExample={(code) => {
            updateActiveProject(
              (proj) => ({
                ...proj,
                files: proj.files.map((f) =>
                  f.id === activeFile.id ? { ...f, content: code } : f
                ),
              }),
              { immediateSave: true }
            );
          }}
        />
      )}

      {!langMeta.executable && !isHeaderFilename(activeFile?.name) && (
        <div className="shrink-0 border-b border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200 light:text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            <span>{langMeta.note}</span>
          </div>
          {langMeta.requiresInstall && (
            <button
              type="button"
              onClick={() => {
                setHighlightRuntimeId(langMeta.runtimeId || null);
                setRuntimeManagerOpen(true);
              }}
              className="px-2.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 font-semibold text-amber-200 light:text-amber-900"
            >
              Install Runtime
            </button>
          )}
        </div>
      )}

      {problems.some((p) => p.suggestedFilename || p.kind === 'extension-mismatch' || p.kind === 'header-file') && (
        <div
          data-testid="file-language-diagnostic-banner"
          className="shrink-0 border-b border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200 light:text-rose-900 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 shrink-0 text-rose-400" />
            <span>
              {problems.find((p) => p.suggestedFilename || p.kind === 'extension-mismatch' || p.kind === 'header-file')?.message}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {problems.find((p) => p.kind === 'extension-mismatch')?.expectedLanguageId && (
              <button
                type="button"
                onClick={() => {
                  const expected = problems.find((p) => p.kind === 'extension-mismatch')?.expectedLanguageId;
                  if (!expected || !activeFile) return;
                  updateActiveProject(
                    (proj) => ({
                      ...proj,
                      files: proj.files.map((f) =>
                        f.id === activeFile.id ? { ...f, language: expected } : f
                      ),
                    }),
                    { immediateSave: true }
                  );
                }}
                className="px-2.5 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 font-semibold"
              >
                Sync Language
              </button>
            )}
            {problems.find((p) => p.suggestedFilename) && activeFile && (
              <button
                type="button"
                onClick={() => {
                  const suggested = problems.find((p) => p.suggestedFilename)?.suggestedFilename;
                  if (!suggested) return;
                  const res = renameFileInProjectWithStatus(activeProject, activeFile.id, suggested);
                  if (res.ok) {
                    setExecError(null);
                    updateActiveProject(res.project, { immediateSave: true });
                  } else {
                    setExecError(res.error);
                  }
                }}
                className="px-2.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 font-semibold text-amber-200 light:text-amber-900"
              >
                Rename to {problems.find((p) => p.suggestedFilename)?.suggestedFilename}
              </button>
            )}
          </div>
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
                executionControllerRef.current?.getPythonAdapter()?.resetEnvironment();
                setPythonOutput(null);
              }}
              className="px-2 py-0.5 rounded border border-cyan-500/40 hover:bg-cyan-500/20 text-[11px] font-medium"
            >
              Reset Python Runtime
            </button>
          )}
        </div>
      )}

      {recoverySnapshots.length > 0 && (
        recoveryPanelOpen ? (
          <ProjectRecoveryPanel
            snapshots={recoverySnapshots}
            onRecover={handleRecoverProject}
            onExport={handleExportRecoverySnapshot}
            onDiscard={handleDiscardRecoverySnapshot}
            onClose={() => setRecoveryPanelOpen(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setRecoverySnapshots(listRecoverySnapshots());
              setRecoveryPanelOpen(true);
            }}
            className="shrink-0 bg-amber-500/10 border-b border-amber-500/40 py-1.5 px-3 text-xs text-amber-400 light:text-amber-800"
          >
            View recovery snapshots
          </button>
        )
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
                key={`${importScopeEpoch}:${activeProject.id}`}
                projects={projects}
                activeProject={activeProject}
                activeFileId={activeFile?.id}
                dirtyFileIds={dirtyFileIds}
                onSelectProject={(id) => {
                  if (id !== activeProject.id) {
                    invalidateImportOperations();
                  }

                  setActiveProjectId(id);
                  setTrace(null);
                  setExecError(null);
                  setCompareMode(false);
                }}
                onCreateProject={() => {
                  const { project, projects: nextList, error } = createProject({
                    name: `Project ${projects.length + 1}`,
                  });
                  if (!project) {
                    setExecError(error || 'Unable to create project.');
                    return;
                  }
                  mergePersistedProjects(nextList);
                  setActiveProjectId(project.id);
                }}
                onRenameProject={(id, name) => {
                  if (id !== activeProject.id) return;

                  const nextName = String(name || '')
                    .trim()
                    .slice(0, 80);

                  if (!nextName) return;

                  updateActiveProject(
                    project => ({
                      ...project,
                      name: nextName,
                    }),
                    { immediateSave: true }
                  );
                }}
                onDeleteProject={(id) => {
                  const result = deleteProjectWithStatus(id);

                  if (!result.ok) {
                    setExecError(
                      result.error || 'Unable to delete project.'
                    );

                    setBottomCollapsed(false);
                    setBottomTab('output');
                    return;
                  }

                  invalidateImportOperations();

                  autosaveCoordinatorRef.current?.cancel(id);

                  unsavedProjectsRef.current.delete(id);
                  dirtyFilesByProjectRef.current.delete(id);

                  clearRecoverySnapshot(id);

                  const surviving = projectsRef.current.filter(
                    project => project.id !== id
                  );

                  const nextList = surviving.length
                    ? surviving
                    : result.projects;

                  replaceLocalProjects(nextList);

                  setActiveProjectId(nextList[0].id);
                }}
                onExportProject={handleExportProject}
                onImportProjectJson={handleImportProjectJson}
                onImportError={setExecError}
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
                onRenameFile={(fileId, name) => {
                  const res = renameFileInProjectWithStatus(activeProject, fileId, name);
                  if (!res.ok) {
                    setExecError(res.error);
                    setBottomCollapsed(false);
                    return false;
                  }
                  setExecError(null);
                  updateActiveProject(res.project, { immediateSave: true });
                  return true;
                }}
                onPendingRenameChange={setPendingRename}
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
                onLoadPracticeChallenges={handleLoadPracticeChallenges}
                practiceChallenges={practiceChallenges}
                onImportPracticeChallenge={handleImportPracticeChallenge}
                entryFileId={activeProject?.entryFileId}
                onSetEntrypoint={(fileId) =>
                  updateActiveProject((proj) => setProjectEntrypoint(proj, fileId), {
                    immediateSave: true,
                  })
                }
                onOpenTemplates={() => setTemplatesModalOpen(true)}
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

          {/* Monaco Editor / Split Editor / Diff Editor (takes all remaining vertical & horizontal space) */}
          <div className="flex-1 min-h-0 relative bg-[#0D1117] light:bg-white flex flex-col">
            {compareMode && (
              <div className="h-8 shrink-0 px-3 border-b border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-slate-100 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[#8B949E]">Compare with:</span>
                  <select
                    aria-label="Diff Comparison Source"
                    value={compareConfig.sourceType}
                    onChange={(e) => setCompareConfig((c) => ({ ...c, sourceType: e.target.value }))}
                    className="rounded border border-[#30363D] bg-[#0D1117] light:bg-white px-2 py-0.5 text-xs"
                  >
                    {activeFile?.reference?.originalSource && <option value="canonical">Canonical Implementation (Read-Only)</option>}
                    {activeProject.files.length > 1 && <option value="file">Another Project File</option>}
                    {compareConfig.revision && <option value="revision">Selected Revision ({compareConfig.revision.label})</option>}
                  </select>
                  {compareConfig.sourceType === 'file' && (
                    <select
                      aria-label="Compare Target File"
                      value={compareConfig.targetFileId || ''}
                      onChange={(e) => setCompareConfig((c) => ({ ...c, targetFileId: e.target.value }))}
                      className="rounded border border-[#30363D] bg-[#0D1117] light:bg-white px-2 py-0.5 text-xs"
                    >
                      {activeProject.files
                        .filter((f) => f.id !== activeFile?.id)
                        .map((f) => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                    </select>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={compareConfig.inline}
                      onChange={(e) => setCompareConfig((c) => ({ ...c, inline: e.target.checked }))}
                    />
                    <span>Inline Diff</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setCompareMode(false)}
                    className="px-2 py-0.5 rounded border border-[#30363D] hover:bg-[#212830]"
                  >
                    Close Diff
                  </button>
                </div>
              </div>
            )}
            <div className="flex-1 min-h-0 relative">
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
                {compareMode ? (
                  <MonacoDiffEditor
                    height="100%"
                    language={langMeta.monacoId}
                    theme={resolvedEditorTheme}
                    original={
                      compareConfig.sourceType === 'revision' && compareConfig.revision
                        ? compareConfig.revision.content
                        : compareConfig.sourceType === 'file'
                          ? (activeProject.files.find((f) => f.id === compareConfig.targetFileId)?.content || '')
                          : (activeFile?.reference?.originalSource || '')
                    }
                    modified={source}
                    options={{
                      readOnly: true,
                      renderSideBySide: !compareConfig.inline,
                      fontSize: prefs.fontSize,
                      minimap: { enabled: false },
                      automaticLayout: true,
                    }}
                  />
                ) : splitMode !== 'none' && activeProject.files.length > 1 ? (
                  <div className={`w-full h-full flex ${splitMode === 'horizontal' ? 'flex-col' : 'flex-col md:flex-row'}`}>
                    <div className="flex-1 min-w-0 min-h-0 border-b md:border-b-0 md:border-r border-[#30363D] light:border-slate-300">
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
                    </div>
                    {(() => {
                      const secFile = activeProject.files.find((f) => f.id === secondaryFileId) || activeProject.files.find((f) => f.id !== activeFile?.id);
                      if (!secFile) return null;
                      const secLangMeta = getStudioLanguageMeta(secFile.language, {
                        pythonStatus: pythonRuntimeInfo.status,
                        pythonVersion: pythonRuntimeInfo.pythonVersion,
                        runtimeStates,
                      });
                      return (
                        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
                          <div className="h-7 shrink-0 px-2 bg-[#161B22] light:bg-slate-100 border-b border-[#30363D] light:border-slate-200 flex items-center justify-between text-xs">
                            <select
                              aria-label="Secondary Split File"
                              value={secFile.id}
                              onChange={(e) => setSecondaryFileId(e.target.value)}
                              className="bg-transparent font-mono text-xs text-[#E6EDF3] light:text-slate-900 outline-none"
                            >
                              {activeProject.files.map((f) => (
                                <option key={f.id} value={f.id} className="bg-[#161B22] text-[#E6EDF3]">
                                  {f.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              aria-label="Close Split Pane"
                              onClick={() => setSplitMode('none')}
                              className="text-[#8B949E] hover:text-[#E6EDF3]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex-1 min-h-0">
                            <MonacoEditor
                              height="100%"
                              path={`split-${secFile.id}-${secFile.name}`}
                              language={secLangMeta.monacoId}
                              theme={resolvedEditorTheme}
                              value={secFile.content}
                              onChange={(val) => {
                                updateActiveProject(
                                  (proj) => ({
                                    ...proj,
                                    files: proj.files.map((f) =>
                                      f.id === secFile.id
                                        ? { ...f, content: val ?? '', updatedAt: new Date().toISOString() }
                                        : f
                                    ),
                                  }),
                                  { dirtyFileId: secFile.id }
                                );
                              }}
                              options={{
                                minimap: { enabled: false },
                                fontSize: prefs.fontSize,
                                wordWrap: prefs.wordWrap,
                                lineNumbers: 'on',
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                tabSize: 2,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>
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
          </div>

          {/* Bottom Resizable & Collapsible Panels */}
          <StudioBottomPanel
            activeTab={bottomTab}
            onSelectTab={setBottomTab}
            collapsed={bottomCollapsed}
            onToggleCollapse={() => {
              setBottomCollapsed((v) => {
                const next = !v;
                updatePref({ bottomCollapsed: next });
                return next;
              });
            }}
            height={prefs.bottomHeight}
            onChangeHeight={(h) => updatePref({ bottomHeight: h })}
            maximized={bottomMaximized}
            onToggleMaximize={() => {
              setBottomCollapsed(false);
              setBottomMaximized((v) => {
                const next = !v;
                updatePref({ bottomMaximized: next, bottomCollapsed: false });
                return next;
              });
            }}
            onResetLayout={() => {
              setBottomCollapsed(false);
              setBottomMaximized(false);
              updatePref({
                explorerWidth: DEFAULT_STUDIO_PREFS.explorerWidth,
                inspectorWidth: DEFAULT_STUDIO_PREFS.inspectorWidth,
                bottomHeight: DEFAULT_STUDIO_PREFS.bottomHeight,
                bottomCollapsed: false,
                bottomMaximized: false,
              });
            }}
            celebration={runCelebration}
            celebrationEnabled={companionPrefs.successCelebrationEnabled}
            celebrationIntensity={companionPrefs.celebrationIntensity}
            reducedMotion={reducedMotion}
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
            onStepChange={handleTraceStepChange}
            isPlaying={isPlaying}
            onTogglePlay={handleToggleTracePlayback}
            navigationDisabled={!canNavigateTrace}
            onContinue={handleContinue}
            onStepOver={handleStepOver}
            onStepOut={handleStepOut}
            traceStale={traceStale}
            testReport={testReport}
            customTestCases={activeProject?.testCases || []}
            onUpdateCustomTestCases={(nextCases) =>
              updateActiveProject((proj) => ({ ...proj, testCases: nextCases }), { immediateSave: true })
            }
            onRunSingleCustomTest={(tc) => handleRunCustomTestCases([tc])}
            onRunSelectedCustomTests={() =>
              handleRunCustomTestCases((activeProject?.testCases || []).filter((tc) => tc.selected !== false))
            }
            onCancelCustomTests={handleCancel}
            customTestsRunning={customTestsRunning}
            executable={langMeta.executable}
          />
        </div>

        {/* Right Contextual Algorithm Intelligence Center (Lazy-loaded) */}
        {intelligenceOpen && (
          <Suspense fallback={null}>
            <IntelligenceCenterPanel
              isOpen={intelligenceOpen}
              onClose={() => setIntelligenceOpen(false)}
              source={source}
              languageId={languageView}
              filename={activeFile?.name || 'main.js'}
              projectFiles={activeProject?.files || []}
              trace={trace}
              traceStale={traceStale}
              contextId={JSON.stringify([
                importScopeEpoch,
                activeProject.id,
                activeFile?.id ?? null,
              ])}
              executionController={executionControllerRef.current}
              beginDifferentialExecution={beginDifferentialExecution}
              executionBusy={
                running ||
                customTestsRunning ||
                differentialRunning
              }
              onJumpToLine={(line) => {
                editorRef.current?.revealLineInCenter?.(line);
                editorRef.current?.setPosition?.({ lineNumber: line, column: 1 });
                editorRef.current?.focus?.();
              }}
              onApplyQuickFix={(nextCode) => handleSourceChange(nextCode)}
              onAddGeneratedTests={(cases) => {
                if (
                  activePersistenceProjectRef.current !==
                  activeProject.id
                ) {
                  return {
                    ok: false,
                    applied: false,
                    error: 'The active project has changed.',
                  };
                }

                const current = projectsRef.current.find(
                  project => project.id === activeProject.id
                );

                if (
                  !current ||
                  current.activeFileId !== activeFile?.id
                ) {
                  return {
                    ok: false,
                    applied: false,
                    error: 'The source context is no longer active.',
                  };
                }

                if (
                  Array.isArray(cases) &&
                  cases.some(item =>
                    typeof item?.stdin === 'string' &&
                    item.stdin.length >
                      PROJECT_LIMITS.MAX_INPUT_SIZE
                  )
                ) {
                  return {
                    ok: false,
                    applied: false,
                    error: `A generated input exceeds the ${PROJECT_LIMITS.MAX_INPUT_SIZE}-character project storage limit. Reduce the dataset size.`,
                  };
                }

                const prepared = prepareGeneratedTests(
                  current.testCases ?? [],
                  cases
                );

                if (!prepared.ok) {
                  return {
                    ...prepared,
                    applied: false,
                  };
                }

                const persisted = updateActiveProject(
                  project => ({
                    ...project,
                    testCases: prepared.testCases,
                  }),
                  { immediateSave: true }
                );

                const latest = projectsRef.current.find(
                  project => project.id === current.id
                );

                const applied = Boolean(
                  latest &&
                  prepared.addedTests.every(test =>
                    latest.testCases?.some(
                      item =>
                        item.id === test.id &&
                        item.stdin === test.stdin
                    )
                  )
                );

                if (applied) {
                  setBottomCollapsed(false);
                  setBottomTab('tests');
                }

                if (!persisted || !applied) {
                  return {
                    ok: false,
                    applied,
                    addedCount: applied
                      ? prepared.addedCount
                      : 0,
                    error: applied
                      ? 'Generated inputs were added but could not be saved. Use Save Project to retry, or export your unsaved project.'
                      : 'Generated inputs could not be added.',
                  };
                }

                return {
                  ok: true,
                  applied: true,
                  addedCount: prepared.addedCount,
                  error: null,
                };
              }}
            />
          </Suspense>
        )}

        {/* Right Collapsible & Resizable Debugging Inspector (Educational JS Debugger only) */}
        {langMeta.supportsDebugger && !inspectorCollapsed && (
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
          {formatNotice && <span className="text-sky-400">{formatNotice}</span>}
          <span className="flex items-center gap-1" data-testid="studio-save-status">
            <CheckCircle2
              className={`w-3 h-3 ${
                saveStatus.startsWith('Save failed') ? 'text-rose-400' : 'text-emerald-400'
              }`}
            />
            {saveStatus}
          </span>
          <span className="hidden md:inline" data-testid="mascot-status-label">
            WebByte: {effectiveMascotEnabled ? mascotState : 'Off'}
          </span>
        </div>
      </footer>

      <SaveConfirmationToast
        toast={saveToast}
        reducedMotion={reducedMotion}
        onDismiss={() => setSaveToast(null)}
      />

      <RuntimeManagerModal
        open={runtimeManagerOpen}
        onClose={() => {
          setRuntimeManagerOpen(false);
          setHighlightRuntimeId(null);
        }}
        runtimeStates={runtimeStates}
        highlightRuntimeId={highlightRuntimeId}
        onInstall={(runtimeId) => {
          executionControllerRef.current?.getRuntimeManager()?.installRuntime(runtimeId).catch(() => {});
        }}
        onCancelInstall={(runtimeId) => {
          executionControllerRef.current?.getRuntimeManager()?.cancelInstall(runtimeId);
        }}
        onRemove={(runtimeId) => {
          executionControllerRef.current?.getRuntimeManager()?.removeRuntime(runtimeId).catch(() => {});
        }}
        onRefresh={() => {
          executionControllerRef.current?.getRuntimeManager()?.refreshAll().catch(() => {});
        }}
      />

      <VersionHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        revisions={revisions}
        activeFile={activeFile}
        onCreateCheckpoint={(label) => {
          const current = projectsRef.current.find(
            project => project.id === activeProject.id
          );

          const file = current?.files.find(
            item => item.id === activeFile?.id
          );

          if (
            !file ||
            activePersistenceProjectRef.current !== current.id
          ) {
            return {
              ok: false,
              error: 'The active file has changed.',
            };
          }

          const result = createRevision({
            projectId: current.id,
            fileId: file.id,
            filename: file.name,
            language: file.language,
            content: file.content,
            kind: 'manual',
            label,
          });

          if (result.ok) {
            setRevisions(listRevisions(current.id));
          }

          return result;
        }}
        onRestoreRevision={(rev) => {
          const current = projectsRef.current.find(
            project => project.id === activeProject.id
          );

          const file = current?.files.find(
            item => item.id === activeFile?.id
          );

          if (
            !file ||
            activePersistenceProjectRef.current !== current.id ||
            !rev ||
            rev.projectId !== current.id ||
            rev.fileId !== file.id
          ) {
            return {
              ok: false,
              error: 'This revision does not belong to the active file.',
            };
          }

          const storedRevision = listRevisions(
            current.id,
            file.id
          ).find(item => item.id === rev.id);

          if (!storedRevision) {
            return {
              ok: false,
              error: 'This revision is no longer available.',
            };
          }

          if (activeRunIdRef.current !== null) {
            return {
              ok: false,
              error: 'Stop the active execution before restoring a revision.',
            };
          }

          const backup = createRevision({
            projectId: current.id,
            fileId: file.id,
            filename: file.name,
            language: file.language,
            content: file.content,
            kind: 'manual',
            label: 'Pre-Restore Backup',
          });

          if (!backup.ok) {
            return {
              ok: false,
              error:
                backup.error ||
                'Unable to create a pre-restore backup.',
            };
          }

          const accepted = updateActiveProject(
            project => ({
              ...project,
              files: project.files.map(item =>
                item.id === file.id
                  ? {
                    ...item,
                    content: storedRevision.content,
                    updatedAt: new Date().toISOString(),
                  }
                  : item
              ),
            }),
            { dirtyFileId: file.id }
          );

          if (!accepted) {
            return {
              ok: false,
              error: 'Restoration could not be scheduled for saving.',
            };
          }

          invalidateTrace();
          setCompareMode(false);
          setExecError(null);
          setRevisions(listRevisions(current.id));

          return { ok: true };
        }}
        onCompareRevision={(rev) => {
          setCompareConfig({ sourceType: 'revision', targetFileId: null, revision: rev, inline: false });
          setCompareMode(true);
        }}
        onDeleteRevision={(revId) => {
          const result = deleteRevision(activeProject.id, revId);

          if (result.ok) {
            setRevisions(listRevisions(activeProject.id));
          }

          return result;
        }}
        onPruneOld={() => {
          const result = pruneProjectHistory(activeProject.id, 5);

          if (result.ok) {
            setRevisions(listRevisions(activeProject.id));
          }

          return result;
        }}
        onExportHistory={() => {
          const json = exportProjectHistoryJson(activeProject.id);
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${activeProject.name.replace(/\s+/g, '_')}_history.json`;
          a.click();
          URL.revokeObjectURL(url);
        }}
      />

      <ProjectTemplatesModal
        isOpen={templatesModalOpen}
        onClose={() => setTemplatesModalOpen(false)}
        onCreateFromTemplate={handleCreateFromTemplate}
      />

      <StorageManagementModal
        isOpen={storageModalOpen}
        onClose={() => setStorageModalOpen(false)}
        runtimeStates={runtimeStates}
        onRemoveRuntime={(runtimeId) =>
          executionControllerRef.current?.getRuntimeManager()?.removeRuntime(runtimeId).catch(() => {})
        }
      />
    </div>
  );
}

export default CodeStudioPage;
