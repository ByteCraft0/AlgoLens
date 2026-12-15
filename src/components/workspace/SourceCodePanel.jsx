import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { Download, AlertCircle, Minus, Plus, Code2 } from 'lucide-react';
import { useOptionalSettings } from '../../context/SettingsContext.jsx';
import { useOptionalTheme } from '../../context/ThemeContext.jsx';
import {
  SOURCE_LANGUAGES,
  getSourceEntry,
  loadNativeSource,
} from '../../algorithms/sourceRegistry.js';
import { isPerfInstrumentationEnabled, recordPerfMetric } from '../../utils/perfMonitor.js';
import { AnimatedIcon, WorkspaceSkeleton } from '../ui/MotionPrimitives.jsx';
import { AlgorithmLoadingAnimation } from '../loading/AlgorithmLoadingAnimation.jsx';

// Truly lazy-load Monaco Editor and configure it with the locally bundled instance (zero remote CDN)
const MonacoEditor = lazy(async () => {
  const [{ default: Editor, loader }, monaco] = await Promise.all([
    import('@monaco-editor/react'),
    import('monaco-editor/esm/vs/editor/editor.api'),
  ]);
  loader.config({ monaco });
  return { default: Editor };
});

const LANGUAGE_CONFIG = SOURCE_LANGUAGES;
const EMPTY_CODE_MAP = Object.freeze({});

export function SourceCodePanel({
  algorithmId = null,
  codeMap = EMPTY_CODE_MAP,
  activeLine = null,
  isDemonstration = false,
  isDescendingVariant = false,
  sourceLoader = null,
  deferEditor = false,
}) {
  const settingsCtx = useOptionalSettings();
  const themeCtx = useOptionalTheme();
  const inRouter = useInRouterContext();
  const settings = settingsCtx?.settings || { preferredLanguage: 'javascript', codeFontSize: 14 };
  const updateSettings = settingsCtx?.updateSettings;
  const isDark = themeCtx ? themeCtx.isDark : true;

  const [localLang, setLocalLang] = useState(settings.preferredLanguage || 'javascript');
  const [localFontSize, setLocalFontSize] = useState(settings.codeFontSize || 14);
  const [editorActivated, setEditorActivated] = useState(!deferEditor);

  useEffect(() => {
    if (!deferEditor) {
      setEditorActivated(true);
    }
  }, [deferEditor]);

  const selectedLanguage = settingsCtx ? settings.preferredLanguage || 'javascript' : localLang;
  const fontSize = settingsCtx ? settings.codeFontSize || 14 : localFontSize;
  const sourceEntry = algorithmId ? getSourceEntry(algorithmId, selectedLanguage) : null;
  const requestKey = `${algorithmId || 'inline'}:${selectedLanguage}`;

  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [asyncSource, setAsyncSource] = useState(null);
  const [loadingKey, setLoadingKey] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const staticContainerRef = useRef(null);
  const staticActiveLineRef = useRef(null);
  const requestSeqRef = useRef(0);
  const copyTimerRef = useRef(null);

  // Cleanup copy timer, editor decorations, and Monaco model on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (editorRef.current) {
        try {
          if (typeof editorRef.current.deltaDecorations === 'function') {
            editorRef.current.deltaDecorations(decorationsRef.current, []);
          }
          const model =
            typeof editorRef.current.getModel === 'function' ? editorRef.current.getModel() : null;
          if (model && typeof model.dispose === 'function' && !model.isDisposed?.()) {
            model.dispose();
          }
        } catch {
          // Ignore disposed editor/model
        }
      }
      decorationsRef.current = [];
      editorRef.current = null;
      monacoRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!sourceEntry) {
      setAsyncSource(null);
      setLoadingKey(null);
      setLoadError(null);
      return;
    }

    const inlineNative = codeMap?.[selectedLanguage];
    if (!sourceLoader && typeof inlineNative === 'string' && inlineNative.trim().length > 0) {
      setAsyncSource({ key: requestKey, code: inlineNative, entry: sourceEntry });
      setLoadingKey(null);
      setLoadError(null);
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoadingKey(requestKey);
    setLoadError(null);
    const loadStartMs =
      isPerfInstrumentationEnabled() && typeof performance !== 'undefined'
        ? performance.now()
        : 0;

    loadNativeSource(algorithmId, selectedLanguage, {
      customLoader: sourceLoader || undefined,
      fallbackCodeMap: sourceLoader ? undefined : codeMap,
    })
      .then((result) => {
        if (seq !== requestSeqRef.current) return;
        if (loadStartMs) {
          recordPerfMetric('source.loadNative', performance.now() - loadStartMs, {
            algorithmId,
            language: selectedLanguage,
          });
        }
        setAsyncSource({ key: requestKey, code: result.code, entry: result.entry });
        setLoadingKey(null);
        setLoadError(null);
      })
      .catch((err) => {
        if (seq !== requestSeqRef.current) return;
        setAsyncSource(null);
        setLoadingKey(null);
        setLoadError(err?.message || `Failed to load ${sourceEntry.relativePath}.`);
      });
  }, [algorithmId, selectedLanguage, sourceEntry, sourceLoader, codeMap, requestKey]);

  const isLoading = Boolean(sourceEntry) && loadingKey === requestKey;
  const hasMatchingAsync = asyncSource && asyncSource.key === requestKey;
  const fallbackInline =
    !sourceLoader && typeof codeMap?.[selectedLanguage] === 'string'
      ? codeMap[selectedLanguage]
      : '';

  const currentCode = loadError
    ? ''
    : hasMatchingAsync
      ? asyncSource.code
      : sourceEntry && sourceLoader
        ? ''
        : fallbackInline || '// No implementation available for this language.';

  const lines = currentCode.split('\n');
  const displayEntry = hasMatchingAsync ? asyncSource.entry : sourceEntry;

  const resolvedActiveLine =
    typeof activeLine === 'object' && activeLine !== null
      ? Object.prototype.hasOwnProperty.call(activeLine, selectedLanguage)
        ? activeLine[selectedLanguage]
        : activeLine.javascript ?? activeLine.c ?? null
      : activeLine;

  const handleEditorMount = (editor, monacoInstance) => {
    editorRef.current = editor;
    monacoRef.current = monacoInstance;
  };

  useEffect(() => {
    const editor = editorRef.current;
    const monacoInstance = monacoRef.current;
    if (!editor || !monacoInstance || typeof editor.deltaDecorations !== 'function') return;

    if (resolvedActiveLine && resolvedActiveLine > 0 && !loadError) {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
        {
          range: new monacoInstance.Range(resolvedActiveLine, 1, resolvedActiveLine, 1),
          options: {
            isWholeLine: true,
            className: 'monaco-active-line-highlight',
          },
        },
      ]);
      if (typeof editor.revealLineInCenterIfOutsideViewport === 'function') {
        editor.revealLineInCenterIfOutsideViewport(resolvedActiveLine);
      }
    } else {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);
    }
  }, [resolvedActiveLine, selectedLanguage, currentCode, loadError]);

  useEffect(() => {
    if (editorActivated) return;
    const container = staticContainerRef.current;
    const activeEl = staticActiveLineRef.current;
    if (!container || !activeEl || !resolvedActiveLine || resolvedActiveLine <= 0) return;

    const targetTop =
      activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
    container.scrollTop = Math.max(0, targetTop);
  }, [resolvedActiveLine, editorActivated, selectedLanguage, currentCode]);

  const handleCopy = async () => {
    if (!currentCode || loadError) return;
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
    }
  };

  const handleDownload = () => {
    if (!currentCode || loadError || typeof document === 'undefined') return;
    const langMeta = LANGUAGE_CONFIG[selectedLanguage] || LANGUAGE_CONFIG.javascript;
    const filename =
      displayEntry?.filename ||
      `${algorithmId || 'algorithm'}${langMeta.extension || '.txt'}`;
    try {
      const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.warn('Source download failed:', err);
    }
  };

  const handleLanguageChange = (lang) => {
    if (updateSettings) {
      updateSettings({ preferredLanguage: lang });
    } else {
      setLocalLang(lang);
    }
  };

  const adjustFontSize = (delta) => {
    const next = Math.max(11, Math.min(20, fontSize + delta));
    if (updateSettings) {
      updateSettings({ codeFontSize: next });
    } else {
      setLocalFontSize(next);
    }
  };

  const staticCodeView = (
    <div
      ref={staticContainerRef}
      data-testid="lightweight-source-viewer"
      className="p-4 font-mono overflow-auto h-full space-y-0.5"
      style={{ fontSize: `${fontSize}px`, lineHeight: 1.5 }}
    >
      {lines.map((line, idx) => {
        const lineNum = idx + 1;
        const isHighlight = resolvedActiveLine === lineNum;
        return (
          <div
            key={lineNum}
            ref={isHighlight ? staticActiveLineRef : null}
            data-active-line={isHighlight ? 'true' : undefined}
            className={`flex items-start px-2 py-0.5 rounded ${
              isHighlight
                ? 'bg-indigo-500/20 text-indigo-300 light:text-indigo-700 font-bold'
                : 'text-[#8B949E] light:text-slate-600'
            }`}
          >
            <span className="w-8 shrink-0 select-none text-[10px] text-[#8B949E]/50 tabular-nums pt-0.5">
              {lineNum}
            </span>
            <span className="text-[#E6EDF3] light:text-slate-900 whitespace-pre">
              {line}
            </span>
          </div>
        );
      })}
    </div>
  );

  const adaptiveEditorHeight = Math.min(
    620,
    Math.max(320, lines.length * Math.round(fontSize * 1.55) + 56)
  );

  return (
    <div
      style={!isExpanded && editorActivated ? { height: `${adaptiveEditorHeight}px` } : undefined}
      className={`bg-[#141920] dark:bg-[#141920] light:bg-[#FFFFFF] border border-[#2B313A] dark:border-[#2B313A] light:border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col transition-all duration-200 ${
        isExpanded ? 'fixed inset-4 z-50 shadow-2xl' : 'min-h-[240px] max-h-[620px]'
      }`}
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between px-3 py-2 border-b border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 gap-2">
        {/* Language Tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto">
          {Object.entries(LANGUAGE_CONFIG).map(([langKey, info]) => {
            const isSelected = selectedLanguage === langKey;
            return (
              <button
                key={langKey}
                type="button"
                onClick={() => handleLanguageChange(langKey)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  isSelected
                    ? 'bg-cyan-500/20 text-cyan-300 light:bg-cyan-600 light:text-white border border-cyan-500/35 light:border-cyan-600 font-semibold'
                    : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-200 border border-transparent'
                }`}
              >
                {info.name}
              </button>
            );
          })}
        </div>

        {/* Panel Actions */}
        <div className="flex items-center space-x-1">
          {isDescendingVariant && (
            <span
              data-testid="descending-variant-badge"
              className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono text-cyan-300 light:text-cyan-700 bg-cyan-500/10 border border-cyan-500/25 mr-1"
              title="Visualization is running in descending educational variant; source displays canonical ascending implementation."
            >
              Asc Source • Desc Variant
            </span>
          )}
          {isDemonstration && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono text-amber-400 light:text-amber-700 bg-amber-400/10 border border-amber-400/20 mr-1">
              Example Harness
            </span>
          )}

          {/* Font size adjustment */}
          <div className="hidden sm:flex items-center border border-[#2B313A] light:border-slate-200 rounded-md mr-1">
            <button
              type="button"
              onClick={() => adjustFontSize(-1)}
              aria-label="Decrease font size"
              title="Decrease font size"
              className="p-1 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-1 text-[10px] font-mono tabular-nums text-[#8B949E] light:text-slate-600">
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => adjustFontSize(1)}
              aria-label="Increase font size"
              title="Increase font size"
              className="p-1 text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            disabled={isLoading || Boolean(loadError) || !currentCode}
            title="Copy code to clipboard"
            aria-label="Copy code"
            className="p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-200 disabled:opacity-40 algolens-press"
          >
            <AnimatedIcon variant="copy" active={copied} className="w-4 h-4" />
          </button>

          {/* Download Native Source Button */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={isLoading || Boolean(loadError) || !currentCode}
            data-testid="download-source-btn"
            title={
              displayEntry
                ? `Download ${displayEntry.filename}`
                : 'Download source file'
            }
            aria-label="Download source file"
            className="p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-200 disabled:opacity-40 algolens-press"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Open in Developer Studio */}
          {algorithmId && inRouter && (
            <Link
              to={`/code-studio?algorithm=${encodeURIComponent(algorithmId)}&lang=${encodeURIComponent(selectedLanguage)}`}
              title="Open personal editable copy in Developer Studio"
              aria-label="Open in Developer Studio"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#2B313A] light:border-slate-300 text-[11px] font-medium text-[#E6EDF3] light:text-slate-700 hover:bg-[#1C2128] light:hover:bg-slate-200 mr-1"
            >
              <Code2 className="w-3.5 h-3.5 text-[#C8102E]" />
              <span className="hidden md:inline">Developer Studio</span>
            </Link>
          )}

          {!editorActivated && (
            <button
              type="button"
              onClick={() => setEditorActivated(true)}
              data-testid="activate-monaco-btn"
              className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 light:text-cyan-700 border border-cyan-500/30 text-[10px] font-mono hover:bg-cyan-500/25 transition-colors algolens-press"
            >
              Interactive Monaco
            </button>
          )}

          {/* Expand / Collapse Button */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Collapse panel' : 'Expand panel'}
            aria-label={isExpanded ? 'Collapse panel' : 'Expand panel'}
            className="p-1.5 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-200 algolens-press"
          >
            <AnimatedIcon variant="expand" active={isExpanded} className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unobtrusive Native Source Metadata Strip */}
      {displayEntry && (
        <div
          data-testid="source-metadata-bar"
          className="px-3 py-1 border-b border-[#2B313A]/70 light:border-slate-200 bg-[#141920] light:bg-[#F6F8FA] text-[10px] font-mono text-[#8B949E] light:text-slate-600 flex items-center justify-between gap-2"
        >
          <div className="flex items-center space-x-2 min-w-0">
            <span data-testid="source-language-label" className="text-cyan-400 light:text-cyan-700 font-semibold shrink-0">
              {displayEntry.languageMeta.name}
            </span>
            <span className="text-[#30363D] light:text-slate-300">•</span>
            <span data-testid="source-filename" className="text-[#E6EDF3] light:text-slate-900 truncate">
              {displayEntry.filename}
            </span>
          </div>
          <span
            data-testid="source-relative-path"
            title={displayEntry.relativePath}
            className="hidden sm:inline-block text-[#8B949E]/80 light:text-slate-500 truncate max-w-[55%]"
          >
            {displayEntry.relativePath}
          </span>
        </div>
      )}

      {/* Code Viewer Body */}
      <div className="flex-1 min-h-0 relative bg-[#0D1117] light:bg-slate-50 overflow-auto">
        {loadError ? (
          <div
            data-testid="source-load-error"
            role="alert"
            className="p-4 m-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 light:text-rose-700 text-xs font-mono flex items-start space-x-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400 light:text-rose-600" />
            <div>
              <div className="font-semibold">Unable to load native source file</div>
              <div className="text-rose-200/80 light:text-rose-600 mt-1">{loadError}</div>
            </div>
          </div>
        ) : isLoading ? (
          <div data-testid="source-loading-indicator" className="p-3">
            <WorkspaceSkeleton variant="editor" />
          </div>
        ) : !editorActivated ? (
          staticCodeView
        ) : (
          <Suspense
            fallback={
              <AlgorithmLoadingAnimation
                variant="editor"
                statusMessage="Preparing interactive editor..."
              />
            }
          >
            <div className="h-full w-full">
              <MonacoEditor
                height="100%"
                language={LANGUAGE_CONFIG[selectedLanguage]?.monacoLang || 'javascript'}
                value={currentCode}
                theme={isDark ? 'vs-dark' : 'light'}
                onMount={handleEditorMount}
                options={{
                  readOnly: true,
                  domReadOnly: true,
                  minimap: { enabled: false },
                  fontSize,
                  lineNumbers: 'on',
                  lineDecorationsWidth: 10,
                  lineNumbersMinChars: 3,
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  automaticLayout: true,
                  folding: true,
                  renderLineHighlight: 'none',
                }}
                loading={staticCodeView}
              />
            </div>
          </Suspense>
        )}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-1.5 border-t border-[#2B313A] light:border-slate-200 bg-[#141920] light:bg-white text-[11px] text-[#8B949E] light:text-slate-600 flex items-center justify-between">
        <span className="flex items-center space-x-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 light:bg-emerald-600" />
          <span>
            {editorActivated
              ? 'Local Bundled Monaco • Reference Code'
              : 'Fast Lightweight Code View • Interactive Monaco Ready'}
          </span>
        </span>
        <span className="font-mono tabular-nums text-[10px]">
          {resolvedActiveLine && resolvedActiveLine > 0
            ? `Active Line: ${resolvedActiveLine}`
            : 'Reference Implementation'}
        </span>
      </div>
    </div>
  );
}
