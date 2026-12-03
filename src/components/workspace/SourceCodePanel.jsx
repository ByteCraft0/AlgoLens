import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Copy, Check, Download, Maximize2, Minimize2, AlertCircle } from 'lucide-react';
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import {
  SOURCE_LANGUAGES,
  getSourceEntry,
  loadNativeSource,
} from '../../algorithms/sourceRegistry.js';

// Configure Monaco to use locally bundled instance rather than fetching from remote CDN
loader.config({ monaco });

// Lazy-load Monaco Editor component
const MonacoEditor = lazy(() => import('@monaco-editor/react'));

const LANGUAGE_CONFIG = SOURCE_LANGUAGES;

export function SourceCodePanel({
  algorithmId = null,
  codeMap = {},
  activeLine = null,
  isDemonstration = false,
  isDescendingVariant = false,
  sourceLoader = null,
}) {
  const { settings, updateSettings } = useSettings();
  const { isDark } = useTheme();

  const selectedLanguage = settings.preferredLanguage || 'javascript';
  const fontSize = settings.codeFontSize || 14;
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
  const requestSeqRef = useRef(0);

  useEffect(() => {
    if (!sourceEntry) {
      setAsyncSource(null);
      setLoadingKey(null);
      setLoadError(null);
      return;
    }

    // If no custom async loader is injected and codeMap already holds the native source,
    // resolve immediately without flicker while still validating non-emptiness.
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

    loadNativeSource(algorithmId, selectedLanguage, {
      customLoader: sourceLoader || undefined,
      fallbackCodeMap: sourceLoader ? undefined : codeMap,
    })
      .then((result) => {
        if (seq !== requestSeqRef.current) return;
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

  // Resolve active line dynamically for the selected language if an object map is provided.
  // Respect explicit null (e.g., garbage-collected languages on C free() step).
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

  const handleCopy = async () => {
    if (!currentCode || loadError) return;
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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
    updateSettings({ preferredLanguage: lang });
  };

  return (
    <div
      className={`bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl overflow-hidden shadow-xs flex flex-col transition-all duration-200 ${
        isExpanded ? 'fixed inset-4 z-50 shadow-2xl' : 'h-[440px]'
      }`}
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between px-3 py-2 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] gap-2">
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
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] light:hover:bg-[#EAEEF2]'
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

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            disabled={isLoading || Boolean(loadError) || !currentCode}
            title="Copy code to clipboard"
            aria-label="Copy code"
            className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] light:hover:bg-[#EAEEF2] disabled:opacity-40 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400 light:text-emerald-600" /> : <Copy className="w-4 h-4" />}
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
            className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] light:hover:bg-[#EAEEF2] disabled:opacity-40 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Expand / Collapse Button */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Collapse panel' : 'Expand panel'}
            aria-label={isExpanded ? 'Collapse panel' : 'Expand panel'}
            className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] light:hover:bg-[#EAEEF2] transition-colors"
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Unobtrusive Native Source Metadata Strip */}
      {displayEntry && (
        <div
          data-testid="source-metadata-bar"
          className="px-3 py-1 border-b border-[#30363D]/70 dark:border-[#30363D]/70 light:border-[#D0D7DE] bg-[#161B22]/80 dark:bg-[#161B22]/80 light:bg-[#F6F8FA] text-[10px] font-mono text-[#8B949E] flex items-center justify-between gap-2"
        >
          <div className="flex items-center space-x-2 min-w-0">
            <span data-testid="source-language-label" className="text-indigo-400 light:text-indigo-600 font-semibold shrink-0">
              {displayEntry.languageMeta.name}
            </span>
            <span className="text-[#30363D] light:text-[#D0D7DE]">•</span>
            <span data-testid="source-filename" className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] truncate">
              {displayEntry.filename}
            </span>
          </div>
          <span
            data-testid="source-relative-path"
            title={displayEntry.relativePath}
            className="hidden sm:inline-block text-[#8B949E]/80 truncate max-w-[55%]"
          >
            {displayEntry.relativePath}
          </span>
        </div>
      )}

      {/* Code Viewer Body */}
      <div className="flex-1 min-h-0 relative bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] overflow-auto">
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
          <div
            data-testid="source-loading-indicator"
            className="p-4 text-xs font-mono text-[#8B949E] animate-pulse"
          >
            Loading native {LANGUAGE_CONFIG[selectedLanguage]?.name || selectedLanguage} source...
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="p-4 text-xs font-mono text-[#8B949E] animate-pulse">
                Loading code presentation engine...
              </div>
            }
          >
            {/* Monaco Editor lazy-loaded in read-only mode */}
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
                loading={
                  /* Fallback accessible standard pre/code block */
                  <div className="p-4 font-mono text-xs overflow-auto h-full space-y-1">
                    {lines.map((line, idx) => {
                      const lineNum = idx + 1;
                      const isHighlight = resolvedActiveLine === lineNum;
                      return (
                        <div
                          key={lineNum}
                          className={`flex items-start px-2 py-0.5 rounded ${
                            isHighlight ? 'bg-indigo-500/20 text-indigo-300 light:text-indigo-700 font-bold' : 'text-[#8B949E]'
                          }`}
                        >
                          <span className="w-8 select-none text-[10px] text-[#8B949E]/50">
                            {lineNum}
                          </span>
                          <span className="text-[#E6EDF3] light:text-[#1F2328] whitespace-pre">{line}</span>
                        </div>
                      );
                    })}
                  </div>
                }
              />
            </div>
          </Suspense>
        )}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-1.5 border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] text-[11px] text-[#8B949E] flex items-center justify-between">
        <span className="flex items-center space-x-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>Local Bundled Monaco</span>
        </span>
        <span className="font-mono text-[10px]">
          {resolvedActiveLine ? `Active Line: ${resolvedActiveLine}` : 'Execution idle'}
        </span>
      </div>
    </div>
  );
}
