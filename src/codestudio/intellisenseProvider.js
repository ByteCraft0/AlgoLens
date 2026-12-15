/**
 * @file intellisenseProvider.js
 * Lazy-loaded local IntelliSense & Signature Help provider for Monaco Editor.
 * Supports JavaScript, Python, C99, C++17, and Java locally with zero remote calls.
 */

import { STUDIO_SNIPPETS } from './snippets.js';

const STDLIB_SUGGESTIONS = {
  javascript: [
    { label: 'console.log', insertText: 'console.log(${1:value});', detail: 'Print output to Studio console', doc: 'Logs values to stdout.' },
    { label: 'Math.floor', insertText: 'Math.floor(${1:x})', detail: 'Number', doc: 'Largest integer <= x.' },
    { label: 'Math.max', insertText: 'Math.max(${1:a}, ${2:b})', detail: 'Number', doc: 'Maximum of arguments.' },
    { label: 'Math.min', insertText: 'Math.min(${1:a}, ${2:b})', detail: 'Number', doc: 'Minimum of arguments.' },
    { label: 'Array.isArray', insertText: 'Array.isArray(${1:val})', detail: 'Boolean', doc: 'Checks if value is an Array.' },
    { label: 'length', insertText: 'length', detail: 'Property', doc: 'Length of array or string.' },
    { label: 'push', insertText: 'push(${1:item})', detail: 'Array method', doc: 'Appends item to array.' },
    { label: 'pop', insertText: 'pop()', detail: 'Array method', doc: 'Removes and returns last item.' },
  ],
  python: [
    { label: 'print', insertText: 'print(${1:value})', detail: 'Built-in', doc: 'Prints objects to stdout.' },
    { label: 'len', insertText: 'len(${1:obj})', detail: 'Built-in -> int', doc: 'Returns length of sequence or collection.' },
    { label: 'range', insertText: 'range(${1:start}, ${2:stop})', detail: 'Built-in', doc: 'Generates immutable sequence of integers.' },
    { label: 'enumerate', insertText: 'enumerate(${1:iterable})', detail: 'Built-in', doc: 'Yields (index, item) pairs.' },
    { label: 'sorted', insertText: 'sorted(${1:iterable})', detail: 'Built-in -> list', doc: 'Returns a new sorted list.' },
    { label: 'collections.deque', insertText: 'from collections import deque', detail: 'Stdlib', doc: 'Double-ended queue with O(1) append/popleft.' },
    { label: 'heapq', insertText: 'import heapq', detail: 'Stdlib', doc: 'Min-heap priority queue algorithms.' },
    { label: 'bisect', insertText: 'import bisect', detail: 'Stdlib', doc: 'Binary search on sorted lists.' },
  ],
  c: [
    { label: '#include <stdio.h>', insertText: '#include <stdio.h>', detail: 'C99 Header', doc: 'Standard I/O (printf, scanf).' },
    { label: '#include <stdlib.h>', insertText: '#include <stdlib.h>', detail: 'C99 Header', doc: 'malloc, free, qsort, abs.' },
    { label: '#include <string.h>', insertText: '#include <string.h>', detail: 'C99 Header', doc: 'strlen, memcpy, memset, strcmp.' },
    { label: '#include <limits.h>', insertText: '#include <limits.h>', detail: 'C99 Header', doc: 'INT_MIN, INT_MAX constants.' },
    { label: 'printf', insertText: 'printf("${1:%d\\n}", ${2:val});', detail: 'stdio.h', doc: 'Formatted output to stdout.' },
    { label: 'scanf', insertText: 'scanf("${1:%d}", &${2:var});', detail: 'stdio.h', doc: 'Formatted input from stdin.' },
    { label: 'malloc', insertText: 'malloc(${1:count} * sizeof(${2:int}))', detail: 'stdlib.h', doc: 'Allocates dynamic memory.' },
    { label: 'free', insertText: 'free(${1:ptr});', detail: 'stdlib.h', doc: 'Frees allocated memory.' },
  ],
  cpp: [
    { label: '#include <iostream>', insertText: '#include <iostream>', detail: 'C++17 Header', doc: 'std::cin, std::cout.' },
    { label: '#include <vector>', insertText: '#include <vector>', detail: 'C++17 Header', doc: 'Dynamic contiguous array std::vector.' },
    { label: '#include <algorithm>', insertText: '#include <algorithm>', detail: 'C++17 Header', doc: 'std::sort, std::lower_bound, std::swap.' },
    { label: '#include <unordered_map>', insertText: '#include <unordered_map>', detail: 'C++17 Header', doc: 'Hash map container.' },
    { label: '#include <queue>', insertText: '#include <queue>', detail: 'C++17 Header', doc: 'std::queue and std::priority_queue.' },
    { label: 'std::vector', insertText: 'std::vector<${1:int}> ${2:vec};', detail: 'STL Container', doc: 'Dynamic array.' },
    { label: 'std::sort', insertText: 'std::sort(${1:v}.begin(), ${1:v}.end());', detail: 'STL Algorithm', doc: 'Sorts range in O(n log n).' },
    { label: 'std::cout', insertText: 'std::cout << ${1:val} << "\\n";', detail: 'iostream', doc: 'Writes to standard output.' },
  ],
  java: [
    { label: 'System.out.println', insertText: 'System.out.println(${1:val});', detail: 'java.io', doc: 'Prints line to stdout.' },
    { label: 'import java.util.Scanner;', insertText: 'import java.util.Scanner;', detail: 'java.util', doc: 'Reads tokens from stdin.' },
    { label: 'import java.util.ArrayList;', insertText: 'import java.util.ArrayList;', detail: 'java.util', doc: 'Resizable array list.' },
    { label: 'import java.util.HashMap;', insertText: 'import java.util.HashMap;', detail: 'java.util', doc: 'Hash table key-value map.' },
    { label: 'import java.util.Collections;', insertText: 'import java.util.Collections;', detail: 'java.util', doc: 'Sorting and collection utilities.' },
    { label: 'ArrayList', insertText: 'ArrayList<${1:Integer}> ${2:list} = new ArrayList<>();', detail: 'Collection', doc: 'Generic dynamic list.' },
    { label: 'HashMap', insertText: 'HashMap<${1:Integer}, ${2:Integer}> ${3:map} = new HashMap<>();', detail: 'Collection', doc: 'Generic hash map.' },
  ],
};

const SIGNATURE_HINTS = {
  printf: { label: 'int printf(const char *format, ...)', params: ['format', '...'] },
  scanf: { label: 'int scanf(const char *format, ...)', params: ['format', '...'] },
  malloc: { label: 'void *malloc(size_t size)', params: ['size'] },
  range: { label: 'range(start, stop[, step])', params: ['start', 'stop', 'step'] },
  sorted: { label: 'sorted(iterable, *, key=None, reverse=False)', params: ['iterable', 'key', 'reverse'] },
  'Math.max': { label: 'Math.max(...values: number[])', params: ['...values'] },
  'Math.min': { label: 'Math.min(...values: number[])', params: ['...values'] },
  'std::sort': { label: 'void std::sort(RandomIt first, RandomIt last)', params: ['first', 'last'] },
};

const KEYWORDS = {
  javascript: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'break', 'continue', 'true', 'false', 'null'],
  python: ['def', 'return', 'if', 'elif', 'else', 'for', 'while', 'break', 'continue', 'in', 'not', 'and', 'or', 'import', 'from', 'as', 'class', 'True', 'False', 'None'],
  c: ['int', 'long', 'double', 'float', 'char', 'void', 'const', 'struct', 'typedef', 'return', 'if', 'else', 'for', 'while', 'break', 'continue', 'sizeof', 'NULL'],
  cpp: ['int', 'long', 'double', 'bool', 'char', 'void', 'auto', 'const', 'class', 'struct', 'template', 'typename', 'return', 'if', 'else', 'for', 'while', 'nullptr', 'using', 'namespace'],
  java: ['public', 'private', 'protected', 'static', 'final', 'class', 'interface', 'void', 'int', 'long', 'double', 'boolean', 'String', 'return', 'if', 'else', 'for', 'while', 'new', 'null'],
};

const ALGOLENS_TO_MONACO_LANG = {
  javascript: 'js-subset',
  python: 'python',
  c: 'c',
  cpp: 'cpp',
  java: 'java',
};

/**
 * Extracts local identifier symbols (functions, variables, structs) from the current buffer.
 */
export function extractLocalSymbols(text, monacoLang) {
  const symbols = new Set();
  const lines = String(text || '')
    .slice(0, 64000)
    .split(/\r\n|\n|\r/)
    .slice(0, 500);
  const patterns = [
    /\b(?:function|def|class|struct)\s+([A-Za-z_][A-Za-z0-9_]*)/g,
    /\b(?:const|let|var|int|long|double|float|char|bool|auto|String)\s+([A-Za-z_][A-Za-z0-9_]*)/g,
  ];
  if (monacoLang === 'python') {
    patterns.push(/^([A-Za-z_][A-Za-z0-9_]*)\s*=/gm);
  }
  const joined = lines.join('\n');
  for (const rx of patterns) {
    let m;
    while ((m = rx.exec(joined)) !== null) {
      if (m[1] && m[1].length >= 2) symbols.add(m[1]);
    }
  }
  return Array.from(symbols).slice(0, 60);
}

const registeredInstances = new WeakSet();

export function registerEnhancedIntellisense(monaco) {
  if (
    !monaco ||
    typeof monaco !== 'object' ||
    registeredInstances.has(monaco) ||
    !monaco.languages?.registerCompletionItemProvider
  ) return;

  registeredInstances.add(monaco);

  for (const monacoLang of ['javascript', 'python', 'c', 'cpp', 'java']) {
    const studioLang = ALGOLENS_TO_MONACO_LANG[monacoLang] || monacoLang;
    const snippets = STUDIO_SNIPPETS[studioLang] || [];
    const stdlib = STDLIB_SUGGESTIONS[monacoLang] || [];
    const keywords = KEYWORDS[monacoLang] || [];

    monaco.languages.registerCompletionItemProvider(monacoLang, {
      triggerCharacters: ['.', ':', '<', '#'],
      provideCompletionItems(model, position) {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };

        const items = [];
        for (const kw of keywords) {
          items.push({
            label: kw,
            kind: monaco.languages.CompletionItemKind.Keyword,
            insertText: kw,
            range,
          });
        }
        for (const lib of stdlib) {
          items.push({
            label: lib.label,
            kind: monaco.languages.CompletionItemKind.Function,
            insertText: lib.insertText,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            detail: lib.detail,
            documentation: lib.doc,
            range,
          });
        }
        for (const snip of snippets) {
          items.push({
            label: `snippet: ${snip.prefix}`,
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: snip.code,
            detail: snip.label,
            documentation: snip.description,
            range,
          });
        }
        const locals = extractLocalSymbols(model.getValue(), monacoLang);
        for (const sym of locals) {
          items.push({
            label: sym,
            kind: monaco.languages.CompletionItemKind.Variable,
            insertText: sym,
            detail: 'Local symbol',
            range,
          });
        }
        return { suggestions: items };
      },
    });

    if (monaco.languages.registerSignatureHelpProvider) {
      monaco.languages.registerSignatureHelpProvider(monacoLang, {
        signatureHelpTriggerCharacters: ['(', ','],
        provideSignatureHelp(model, position) {
          const line = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
          const match = line.match(/([A-Za-z_][A-Za-z0-9_.:]*)\s*\([^()]*$/);
          if (!match) return null;
          const fnName = match[1];
          const hint =
            Object.hasOwn(SIGNATURE_HINTS, fnName)
              ? SIGNATURE_HINTS[fnName]
              : null;

          if (!hint) return null;
          const commaCount = (line.slice(match.index).match(/,/g) || []).length;
          return {
            value: {
              signatures: [
                {
                  label: hint.label,
                  parameters: hint.params.map((p) => ({ label: p })),
                },
              ],
              activeSignature: 0,
              activeParameter: Math.min(commaCount, hint.params.length - 1),
            },
            dispose() {},
          };
        },
      });
    }
  }
}
