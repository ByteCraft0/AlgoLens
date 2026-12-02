import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Copy, Check, Maximize2, Minimize2 } from 'lucide-react';
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

// Configure Monaco to use locally bundled instance rather than fetching from remote CDN
loader.config({ monaco });

// Lazy-load Monaco Editor component
const MonacoEditor = lazy(() => import('@monaco-editor/react'));

const LANGUAGE_CONFIG = {
  javascript: { name: 'JavaScript', monacoLang: 'javascript' },
  python: { name: 'Python', monacoLang: 'python' },
  cpp: { name: 'C++', monacoLang: 'cpp' },
  c: { name: 'C', monacoLang: 'c' },
  java: { name: 'Java', monacoLang: 'java' },
};

export function SourceCodePanel({
  codeMap = {},
  activeLine = null,
  isDemonstration = false,
  isDescendingVariant = false,
}) {
  const { settings, updateSettings } = useSettings();
  const { isDark } = useTheme();

  const selectedLanguage = settings.preferredLanguage || 'javascript';
  const fontSize = settings.codeFontSize || 14;

  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);

  const currentCode = codeMap[selectedLanguage] || '// No implementation available for this language.';
  const lines = currentCode.split('\n');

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

    if (resolvedActiveLine && resolvedActiveLine > 0) {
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
  }, [resolvedActiveLine, selectedLanguage, currentCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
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
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128]'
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
              className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 mr-1"
              title="Visualization is running in descending educational variant; source displays canonical ascending implementation."
            >
              Asc Source • Desc Variant
            </span>
          )}
          {isDemonstration && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono text-amber-400 bg-amber-400/10 border border-amber-400/20 mr-1">
              Example Harness
            </span>
          )}

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code to clipboard"
            aria-label="Copy code"
            className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2128] transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          {/* Expand / Collapse Button */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Collapse panel' : 'Expand panel'}
            aria-label={isExpanded ? 'Collapse panel' : 'Expand panel'}
            className="p-1.5 rounded-md text-[#8B949E] hover:text-[#E6EDF3] hover:bg-[#1C2128] transition-colors"
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Code Viewer Body */}
      <div className="flex-1 min-h-0 relative bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] overflow-auto">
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
                          isHighlight ? 'bg-indigo-500/20 text-indigo-300 font-bold' : 'text-[#8B949E]'
                        }`}
                      >
                        <span className="w-8 select-none text-[10px] text-[#8B949E]/50">
                          {lineNum}
                        </span>
                        <span className="text-[#E6EDF3] whitespace-pre">{line}</span>
                      </div>
                    );
                  })}
                </div>
              }
            />
          </div>
        </Suspense>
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
