/**
 * @file languageSupport.js
 * Syntax diagnostics, execution-capability metadata, and Monaco language-aware autocomplete
 * for P07.1 Developer Studio.
 */

import { tokenize } from './interpreter/tokenizer.js';
import { parseTokens } from './interpreter/parser.js';
import { CODE_STUDIO_LIMITS } from './interpreter/limits.js';
import {
  getLanguageCapabilities,
  getLanguageCapability,
  diagnoseJavaClassMismatch,
  diagnoseFileLanguageMismatch,
} from '../execution/languageCapabilities.js';

export const STUDIO_LANGUAGES = Object.freeze(getLanguageCapabilities());

export function getStudioLanguageMeta(lang, overrides = {}) {
  return getLanguageCapability(lang, overrides);
}

/**
 * Computes genuine syntax/constraint diagnostics for Educational JS Subset source code
 * using the real tokenizer and parser, plus file-extension/language mismatch checks.
 */
export function analyzeSourceDiagnostics(source, language, filename = '') {
  const mismatch = diagnoseFileLanguageMismatch(filename, language);
  if (mismatch) {
    return [mismatch];
  }
  if (language === 'java') {
    const diag = diagnoseJavaClassMismatch(source, filename || 'Main.java');
    return diag ? [diag] : [];
  }
  if (language !== 'js-subset') {
    return [];
  }
  const text = String(source || '');
  const problems = [];

  if (text.length > CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH) {
    problems.push({
      severity: 'error',
      line: 1,
      column: 1,
      message: `Source exceeds maximum length of ${CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH} characters.`,
      source: 'algolens-limits',
    });
    return problems;
  }

  try {
    const tokens = tokenize(text);
    parseTokens(tokens);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error.';
    const lineMatch = msg.match(/line\s+(\d+)/i);
    const colMatch = msg.match(/col(?:umn)?\s+(\d+)/i);
    problems.push({
      severity: 'error',
      line: lineMatch ? Math.max(1, Number(lineMatch[1])) : 1,
      column: colMatch ? Math.max(1, Number(colMatch[1])) : 1,
      message: msg,
      source: 'algolens-ast',
    });
  }

  return problems;
}

let providersRegistered = false;
let themesRegistered = false;

/**
 * Registers custom AlgoLens dark and light Monaco themes aligned with design tokens.
 */
export function registerStudioMonacoThemes(monaco) {
  if (themesRegistered || !monaco?.editor?.defineTheme) return;
  themesRegistered = true;

  monaco.editor.defineTheme('algolens-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#0D1117',
      'editorGutter.background': '#0D1117',
      'editor.lineHighlightBackground': '#161B22',
      'editor.lineHighlightBorder': '#212830',
      'editorWidget.background': '#161B22',
      'editorWidget.border': '#30363D',
      'editorSuggestWidget.background': '#161B22',
      'editorSuggestWidget.border': '#30363D',
      'editor.selectionBackground': '#1F6FEB44',
      'editor.inactiveSelectionBackground': '#1F6FEB22',
      'editorLineNumber.foreground': '#6E7681',
      'editorLineNumber.activeForeground': '#E6EDF3',
      'editorIndentGuide.background1': '#212830',
      'editorIndentGuide.activeBackground1': '#30363D',
    },
  });

  monaco.editor.defineTheme('algolens-light', {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#FFFFFF',
      'editorGutter.background': '#F8FAFC',
      'editor.lineHighlightBackground': '#F1F5F9',
      'editor.lineHighlightBorder': '#E2E8F0',
      'editorWidget.background': '#F8FAFC',
      'editorWidget.border': '#CBD5E1',
      'editorSuggestWidget.background': '#FFFFFF',
      'editorSuggestWidget.border': '#CBD5E1',
      'editor.selectionBackground': '#0284C733',
      'editor.inactiveSelectionBackground': '#0284C71A',
      'editorLineNumber.foreground': '#94A3B8',
      'editorLineNumber.activeForeground': '#0F172A',
    },
  });
}

/**
 * Registers lightweight language-aware completions in Monaco Editor once.
 */
export function registerStudioCompletions(monaco) {
  if (providersRegistered || !monaco?.languages?.registerCompletionItemProvider) return;
  providersRegistered = true;

  const Kind = monaco.languages.CompletionItemKind;

  monaco.languages.registerCompletionItemProvider('javascript', {
    provideCompletionItems: () => ({
      suggestions: [
        {
          label: 'INPUT',
          kind: Kind.Variable,
          insertText: 'INPUT',
          detail: 'Program Input global parsed from Input panel',
        },
        {
          label: 'console.log',
          kind: Kind.Function,
          insertText: 'console.log(${1:value});',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Print to Output Console',
        },
        {
          label: 'function',
          kind: Kind.Snippet,
          insertText: 'function ${1:name}(${2:params}) {\n  ${3:// body}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Function declaration',
        },
        {
          label: 'for',
          kind: Kind.Snippet,
          insertText: 'for (let ${1:i} = 0; ${1:i} < ${2:arr}.length; ${1:i}++) {\n  ${3}\n}',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Index loop',
        },
        {
          label: 'Math.floor',
          kind: Kind.Function,
          insertText: 'Math.floor(${1:x})',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Safe Math.floor helper',
        },
        {
          label: 'Math.max',
          kind: Kind.Function,
          insertText: 'Math.max(${1:a}, ${2:b})',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Safe Math.max helper',
        },
        {
          label: 'Math.min',
          kind: Kind.Function,
          insertText: 'Math.min(${1:a}, ${2:b})',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: 'Safe Math.min helper',
        },
      ],
    }),
  });

  const keywordSets = {
    python: ['def', 'return', 'for', 'while', 'if', 'elif', 'else', 'len', 'range', 'print'],
    c: ['int', 'void', 'for', 'while', 'if', 'else', 'return', 'printf', 'sizeof'],
    cpp: ['int', 'void', 'vector', 'for', 'while', 'if', 'else', 'return', 'std::cout'],
    java: ['public', 'static', 'void', 'int', 'for', 'while', 'if', 'else', 'return', 'System.out.println'],
  };

  for (const [langId, words] of Object.entries(keywordSets)) {
    monaco.languages.registerCompletionItemProvider(langId, {
      provideCompletionItems: () => ({
        suggestions: words.map((w) => ({
          label: w,
          kind: Kind.Keyword,
          insertText: w,
          detail: `${langId.toUpperCase()} keyword`,
        })),
      }),
    });
  }
}
