import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FileCode2,
  FolderOpen,
  Plus,
  Copy,
  Trash2,
  Download,
  Upload,
  Edit3,
  BookOpen,
  Sparkles,
  Check,
  X,
  PlayCircle,
  Layers,
} from 'lucide-react';
import { isHeaderFilename } from '../../codestudio/projectStorage.js';
import {
  getCurriculumCatalog,
  getSupportedLanguageOptions,
} from '../../codestudio/curriculumIntegration.js';
import { CODE_STUDIO_EXAMPLES } from '../../codestudio/examples.js';

export function FileExplorerSidebar({
  projects,
  activeProject,
  activeFileId,
  dirtyFileIds,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onExportProject,
  onImportProjectJson,
  onImportError,
  onSelectFile,
  onCreateFile,
  onRenameFile,
  onDuplicateFile,
  onDeleteFile,
  onDownloadFile,
  onImportCurriculum,
  onSelectExample,
  onLoadPracticeChallenges,
  practiceChallenges,
  onImportPracticeChallenge,
  onPendingRenameChange,
  entryFileId,
  onSetEntrypoint,
  onOpenTemplates,
}) {
  const [newFileName, setNewFileName] = useState('');
  const [showNewFile, setShowNewFile] = useState(false);
  const [renamingFileId, setRenamingFileId] = useState(null);
  const [renameFileVal, setRenameFileVal] = useState('');
  const [renamingProject, setRenamingProject] = useState(false);
  const [renameProjVal, setRenameProjVal] = useState('');

  useEffect(() => {
    onPendingRenameChange?.(Boolean(renamingFileId));
  }, [renamingFileId, onPendingRenameChange]);

  const [explorerSection, setExplorerSection] = useState('files'); // 'files' | 'curriculum' | 'challenges'
  const [algoSearch, setAlgoSearch] = useState('');
  const [selectedAlgoId, setSelectedAlgoId] = useState('bubble-sort');
  const [selectedLangId, setSelectedLangId] = useState('javascript');
  const [importingAlgo, setImportingAlgo] = useState(false);
  const [importError, setImportError] = useState(null);

  const mountedRef = useRef(false);
  const generationRef = useRef(0);
  const fileReaderRef = useRef(null);
  const curriculumOperationRef = useRef(null);

  useLayoutEffect(() => {
    mountedRef.current = true;
    generationRef.current += 1;

    setImportingAlgo(false);
    setImportError(null);
    setRenamingFileId(null);
    setRenamingProject(false);
    setShowNewFile(false);
    setNewFileName('');
    setRenameFileVal('');
    setRenameProjVal('');

    return () => {
      mountedRef.current = false;
      generationRef.current += 1;

      curriculumOperationRef.current = null;

      const reader = fileReaderRef.current;

      fileReaderRef.current = null;

      if (reader) {
        reader.onload = null;
        reader.onerror = null;
        reader.onabort = null;

        try {
          if (reader.readyState === 1) {
            reader.abort();
          }
        } catch {
          // Obsolete reader is already invalidated.
        }
      }
    };
  }, [activeProject.id]);

  const catalog = useMemo(() => getCurriculumCatalog(), []);
  const languages = useMemo(() => getSupportedLanguageOptions(), []);

  const filteredCatalog = useMemo(() => {
    const q = algoSearch.trim().toLowerCase();
    if (!q) return catalog.slice(0, 40);
    return catalog
      .filter((a) => a.name.toLowerCase().includes(q) || a.id.includes(q) || a.familyLabel.toLowerCase().includes(q))
      .slice(0, 40);
  }, [catalog, algoSearch]);

  function reportImportError(error) {
    if (!mountedRef.current) return;

    setImportError(error);
    onImportError?.(error);
  }

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];

    // Reset immediately so that the same file can be retried.
    e.target.value = '';

    if (!file || !mountedRef.current) return;

    setImportError(null);

    const previous = fileReaderRef.current;

    fileReaderRef.current = null;

    if (previous) {
      previous.onload = null;
      previous.onerror = null;
      previous.onabort = null;

      try {
        if (previous.readyState === 1) {
          previous.abort();
        }
      } catch {
        // Previous operation is already invalidated.
      }
    }

    const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;

    if (
      !Number.isFinite(file.size) ||
      file.size < 0 ||
      file.size > MAX_UPLOAD_BYTES
    ) {
      reportImportError(
        'Project import exceeds the 16 MiB upload limit.'
      );
      return;
    }

    const generation = generationRef.current;

    let reader;

    try {
      reader = new FileReader();
    } catch {
      reportImportError('File reading is unavailable.');
      return;
    }

    fileReaderRef.current = reader;

    const ownsOperation = () => (
      mountedRef.current &&
      generationRef.current === generation &&
      fileReaderRef.current === reader
    );

    reader.onload = () => {
      if (!ownsOperation()) return;

      fileReaderRef.current = null;

      if (typeof reader.result !== 'string') {
        reportImportError(
          'The selected project file could not be read as text.'
        );
        return;
      }

      try {
        onImportProjectJson(reader.result);
      } catch (err) {
        reportImportError(
          err instanceof Error
            ? err.message
            : 'Project import failed.'
        );
      }
    };

    reader.onerror = () => {
      if (!ownsOperation()) return;

      fileReaderRef.current = null;

      reportImportError(
        'Unable to read the selected project file.'
      );
    };

    reader.onabort = () => {
      if (!ownsOperation()) return;

      fileReaderRef.current = null;

      reportImportError('Project file reading was cancelled.');
    };

    try {
      reader.readAsText(file);
    } catch (err) {
      if (!ownsOperation()) return;

      fileReaderRef.current = null;

      reportImportError(
        err instanceof Error
          ? err.message
          : 'Unable to start reading the project file.'
      );
    }
  };

  const handleImportAlgoClick = async () => {
    if (
      !mountedRef.current ||
      curriculumOperationRef.current
    ) return;

    const operation = {
      generation: generationRef.current,
    };

    curriculumOperationRef.current = operation;

    setImportingAlgo(true);
    setImportError(null);

    const ownsOperation = () => (
      mountedRef.current &&
      generationRef.current === operation.generation &&
      curriculumOperationRef.current === operation
    );

    try {
      const result = await onImportCurriculum(
        selectedAlgoId,
        selectedLangId
      );

      if (!ownsOperation()) return;

      if (
        result?.ok === false &&
        !result.cancelled
      ) {
        reportImportError(
          result.error || 'Curriculum import failed.'
        );
      }
    } catch (err) {
      if (!ownsOperation()) return;

      reportImportError(
        err instanceof Error
          ? err.message
          : 'Curriculum import failed.'
      );
    } finally {
      if (ownsOperation()) {
        curriculumOperationRef.current = null;
        setImportingAlgo(false);
      }
    }
  };

  return (
    <aside
      aria-label="Project and File Explorer"
      className="h-full flex flex-col bg-[#0D1117] light:bg-slate-50 border-r border-[#30363D] light:border-slate-200 text-xs select-none"
    >
      {importError && (
        <div
          role="alert"
          className="shrink-0 border-b border-rose-500/40 bg-rose-500/10 px-2 py-2 text-xs text-rose-300 light:text-rose-700"
        >
          {importError}
        </div>
      )}

      {/* Section Switcher */}
      <div className="flex border-b border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-slate-100">
        <button
          type="button"
          onClick={() => setExplorerSection('files')}
          className={`flex-1 py-2 px-2 font-medium flex items-center justify-center gap-1 border-b-2 transition-colors ${
            explorerSection === 'files'
              ? 'border-[#C8102E] text-[#E6EDF3] light:text-slate-900'
              : 'border-transparent text-[#8B949E] hover:text-[#E6EDF3]'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Files</span>
        </button>
        <button
          type="button"
          title="184 Canonical Algorithms × 5 Languages (920 Implementations)"
          onClick={() => setExplorerSection('curriculum')}
          className={`flex-1 py-2 px-2 font-medium flex items-center justify-center gap-1 border-b-2 transition-colors ${
            explorerSection === 'curriculum'
              ? 'border-[#C8102E] text-[#E6EDF3] light:text-slate-900'
              : 'border-transparent text-[#8B949E] hover:text-[#E6EDF3]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>184 Algos</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setExplorerSection('challenges');
            if (practiceChallenges.length === 0) onLoadPracticeChallenges();
          }}
          className={`flex-1 py-2 px-2 font-medium flex items-center justify-center gap-1 border-b-2 transition-colors ${
            explorerSection === 'challenges'
              ? 'border-[#C8102E] text-[#E6EDF3] light:text-slate-900'
              : 'border-transparent text-[#8B949E] hover:text-[#E6EDF3]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Practice</span>
        </button>
      </div>

      {explorerSection === 'files' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Project Controls */}
          <div className="p-2.5 border-b border-[#30363D] light:border-slate-200 space-y-2 bg-[#161B22]/60 light:bg-white">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8B949E]">
                Project ({projects.length}/15)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="New Project"
                  aria-label="New Project"
                  onClick={onCreateProject}
                  className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Rename Project"
                  aria-label="Rename Project"
                  onClick={() => {
                    setRenameProjVal(activeProject.name);
                    setRenamingProject(true);
                  }}
                  className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Export Project JSON"
                  aria-label="Export Project JSON"
                  onClick={onExportProject}
                  className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3]"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <label
                  title="Import Project JSON"
                  aria-label="Import Project JSON"
                  className="p-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[#8B949E] hover:text-[#E6EDF3] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                </label>
                {projects.length > 1 && (
                  <button
                    type="button"
                    title="Delete Project"
                    aria-label="Delete Project"
                    onClick={() => onDeleteProject(activeProject.id)}
                    className="p-1 rounded hover:bg-rose-500/20 text-[#8B949E] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {renamingProject ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  aria-label="Project Name Input"
                  value={renameProjVal}
                  onChange={(e) => setRenameProjVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onRenameProject(activeProject.id, renameProjVal);
                      setRenamingProject(false);
                    } else if (e.key === 'Escape') {
                      setRenamingProject(false);
                    }
                  }}
                  className="flex-1 rounded border border-[#30363D] bg-[#0D1117] light:bg-white px-2 py-1 text-xs"
                  autoFocus
                />
                <button
                  type="button"
                  aria-label="Confirm Project Rename"
                  onClick={() => {
                    onRenameProject(activeProject.id, renameProjVal);
                    setRenamingProject(false);
                  }}
                  className="p-1 text-emerald-400"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Cancel Project Rename"
                  onClick={() => setRenamingProject(false)}
                  className="p-1 text-[#8B949E]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <select
                aria-label="Active Project"
                value={activeProject.id}
                onChange={(e) => onSelectProject(e.target.value)}
                className="w-full rounded-md border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-white px-2 py-1.5 text-xs text-[#E6EDF3] light:text-slate-900"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.files.length} {p.files.length === 1 ? 'file' : 'files'})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* File Tree Header */}
          <div className="px-2.5 py-2 flex items-center justify-between border-b border-[#30363D]/60 light:border-slate-200">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#8B949E]">
              Files ({activeProject.files.length}/20)
            </span>
            <div className="flex items-center gap-1">
              {onOpenTemplates && (
                <button
                  type="button"
                  aria-label="Project Templates"
                  title="New Project from Template"
                  onClick={onOpenTemplates}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#212830] hover:bg-[#30363D] light:bg-slate-200 text-[11px] font-medium text-sky-300 light:text-sky-700"
                >
                  <Layers className="w-3 h-3" />
                  <span>Templates</span>
                </button>
              )}
              <button
                type="button"
                aria-label="New File"
                onClick={() => setShowNewFile((v) => !v)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#212830] hover:bg-[#30363D] light:bg-slate-200 text-[11px] font-medium"
              >
                <Plus className="w-3 h-3" />
                <span>File</span>
              </button>
            </div>
          </div>

          {showNewFile && (
            <div className="p-2 border-b border-[#30363D] light:border-slate-200 flex items-center gap-1 bg-[#161B22]">
              <input
                type="text"
                aria-label="New File Name"
                placeholder="e.g. sort.js or tree.py"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newFileName.trim()) {
                    onCreateFile(newFileName.trim());
                    setNewFileName('');
                    setShowNewFile(false);
                  }
                }}
                className="flex-1 rounded border border-[#30363D] bg-[#0D1117] light:bg-white px-2 py-1 text-xs"
                autoFocus
              />
              <button
                type="button"
                aria-label="Create File Confirm"
                onClick={() => {
                  if (newFileName.trim()) {
                    onCreateFile(newFileName.trim());
                    setNewFileName('');
                    setShowNewFile(false);
                  }
                }}
                className="p-1 text-emerald-400"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* File List */}
          <ul className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {activeProject.files.map((file) => {
              const isActive = file.id === activeFileId;
              const isDirty = dirtyFileIds.has(file.id);
              const isEntry = file.id === entryFileId;
              const isHeader = isHeaderFilename(file.name);
              return (
                <li
                  key={file.id}
                  className={`group rounded-md px-2 py-1.5 flex items-center justify-between gap-1.5 transition-colors ${
                    isActive
                      ? 'bg-[#212830] light:bg-slate-200 text-[#E6EDF3] light:text-slate-900'
                      : 'text-[#8B949E] hover:bg-[#161B22] light:hover:bg-slate-100 hover:text-[#E6EDF3]'
                  }`}
                >
                  {renamingFileId === file.id ? (
                    <div className="flex-1 flex items-center gap-1">
                      <input
                        type="text"
                        aria-label="Rename File Input"
                        value={renameFileVal}
                        onChange={(e) => setRenameFileVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const ok = onRenameFile(file.id, renameFileVal);
                            if (ok !== false) setRenamingFileId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingFileId(null);
                          }
                        }}
                        className="flex-1 rounded border border-[#30363D] bg-[#0D1117] light:bg-white px-1.5 py-0.5 text-xs"
                        autoFocus
                      />
                      <button
                        type="button"
                        aria-label="Confirm Rename"
                        onClick={() => {
                          const ok = onRenameFile(file.id, renameFileVal);
                          if (ok !== false) setRenamingFileId(null);
                        }}
                        className="text-emerald-400 p-0.5"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel Rename"
                        onClick={() => setRenamingFileId(null)}
                        className="text-[#8B949E] hover:text-rose-400 p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelectFile(file.id)}
                        className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
                      >
                        <FileCode2 className="w-3.5 h-3.5 shrink-0 text-cyan-400 light:text-cyan-700" />
                        <span className="truncate font-mono text-[11px]">{file.name}</span>
                        {isEntry && (
                          <span
                            title="Project Entrypoint"
                            className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 light:text-emerald-700 shrink-0"
                          >
                            ENTRY
                          </span>
                        )}
                        {isHeader && (
                          <span
                            title="Header File (non-executable standalone)"
                            className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-500/20 text-[#8B949E] shrink-0"
                          >
                            HDR
                          </span>
                        )}
                        {isDirty && (
                          <span
                            title="Unsaved changes"
                            className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
                          />
                        )}
                      </button>
                      <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                        {onSetEntrypoint && !isHeader && !isEntry && (
                          <button
                            type="button"
                            title="Set as Project Entrypoint"
                            aria-label={`Set ${file.name} as entrypoint`}
                            onClick={() => onSetEntrypoint(file.id)}
                            className="p-0.5 rounded hover:bg-[#30363D] text-emerald-400"
                          >
                            <PlayCircle className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Rename File"
                          aria-label={`Rename ${file.name}`}
                          onClick={() => {
                            setRenamingFileId(file.id);
                            setRenameFileVal(file.name);
                          }}
                          className="p-0.5 rounded hover:bg-[#30363D]"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Duplicate File"
                          aria-label={`Duplicate ${file.name}`}
                          onClick={() => onDuplicateFile(file.id)}
                          className="p-0.5 rounded hover:bg-[#30363D]"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Download File"
                          aria-label={`Download ${file.name}`}
                          onClick={() => onDownloadFile(file)}
                          className="p-0.5 rounded hover:bg-[#30363D]"
                        >
                          <Download className="w-3 h-3" />
                        </button>
                        {activeProject.files.length > 1 && (
                          <button
                            type="button"
                            title="Delete File"
                            aria-label={`Delete ${file.name}`}
                            onClick={() => onDeleteFile(file.id)}
                            className="p-0.5 rounded hover:bg-rose-500/20 text-rose-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {explorerSection === 'curriculum' && (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[#E6EDF3] light:text-slate-900">
              Import Educational Implementation
            </div>
            <p className="text-[11px] text-[#8B949E]">
              Creates a personal editable copy from any of 184 algorithms × 5 languages (920 implementations). Canonical files are never modified.
            </p>
            <input
              type="text"
              aria-label="Filter Curriculum Algorithms"
              placeholder="Search 184 algorithms..."
              value={algoSearch}
              onChange={(e) => {
                setAlgoSearch(e.target.value);
              }}
              className="w-full rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white px-2 py-1 text-xs"
            />
            <select
              aria-label="Curriculum Algorithm Selector"
              value={selectedAlgoId}
              onChange={(e) => setSelectedAlgoId(e.target.value)}
              className="w-full rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white px-2 py-1.5 text-xs"
            >
              {filteredCatalog.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.familyLabel})
                </option>
              ))}
            </select>

            <select
              aria-label="Curriculum Language Selector"
              value={selectedLangId}
              onChange={(e) => setSelectedLangId(e.target.value)}
              className="w-full rounded border border-[#30363D] light:border-slate-300 bg-[#161B22] light:bg-white px-2 py-1.5 text-xs"
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.standard})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={importingAlgo}
              onClick={handleImportAlgoClick}
              className="w-full py-1.5 px-2.5 rounded-md bg-[#123A70] hover:bg-[#194c91] text-white font-semibold text-xs disabled:opacity-50"
            >
              {importingAlgo ? 'Importing...' : 'Import Personal Copy'}
            </button>
          </div>

          <div className="border-t border-[#30363D] light:border-slate-200 pt-2.5 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#8B949E]">
              12 Executable JS Examples
            </div>
            <ul className="space-y-1">
              {CODE_STUDIO_EXAMPLES.map((ex) => (
                <li key={ex.id}>
                  <button
                    type="button"
                    onClick={() => onSelectExample(ex.id)}
                    className="w-full text-left px-2 py-1 rounded hover:bg-[#212830] light:hover:bg-slate-200 text-[11px] flex items-center justify-between"
                  >
                    <span className="truncate">{ex.title}</span>
                    <span className="text-[10px] text-[#8B949E] shrink-0">{ex.category}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {explorerSection === 'challenges' && (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
          <div className="text-[11px] font-semibold text-[#E6EDF3] light:text-slate-900">
            Practice Arena Starter Challenges
          </div>
          {practiceChallenges.length === 0 ? (
            <p className="text-[11px] text-[#8B949E]">Loading challenges...</p>
          ) : (
            <ul className="space-y-1.5">
              {practiceChallenges.map((ch) => (
                <li
                  key={ch.id}
                  className="rounded-md border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-2 space-y-1"
                >
                  <div className="font-medium text-[11px] text-[#E6EDF3] light:text-slate-900 truncate">
                    {ch.title}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#8B949E]">
                    <span>{ch.language === 'js-subset' ? 'JS Subset (Tests)' : 'C99 (Editing)'}</span>
                    <button
                      type="button"
                      onClick={() => onImportPracticeChallenge(ch)}
                      className="text-cyan-400 light:text-cyan-700 hover:underline font-semibold"
                    >
                      Open Copy
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}
