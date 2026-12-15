/**
 * @file formatter.js
 * Lazy-loaded local, token-preserving code formatter for AlgoLens Developer Studio.
 *
 * Safety guarantees:
 * - Conservatively declines lexical constructs whose whitespace cannot be safely normalized.
 * - Normalizes indentation and trailing whitespace for brace-delimited languages (JS, C99, C++17, Java)
 *   using a lexical state machine that respects strings, comments, and line continuations.
 * - For Python, where indentation is syntactically meaningful, reports structural formatting as
 *   honestly unsupported rather than risking semantic corruption.
 */

const BRACE_LANGUAGES = new Set(['js-subset', 'javascript', 'c', 'cpp', 'java']);

export function canFormatLanguage(languageId) {
  return BRACE_LANGUAGES.has(languageId);
}

/**
 * Lexical brace-depth indentation formatter for C-family & JS source code.
 * Preserves every non-whitespace token, comment, string, and preprocessor line verbatim.
 */
export function formatCodeLocally(source, languageId, options = {}) {
  const requestedIndent =
    Number(options?.indentSize);

  const indentSize = Number.isFinite(requestedIndent)
    ? Math.min(
        8,
        Math.max(2, Math.floor(requestedIndent))
      )
    : 2;
  const indentUnit = ' '.repeat(indentSize);

  if (!canFormatLanguage(languageId)) {
    return {
      supported: false,
      changed: false,
      formatted: String(source ?? ''),
      message:
        languageId === 'python'
          ? 'Automatic structural formatting is disabled for Python because indentation is syntactically significant.'
          : `Local formatter is not available for "${languageId}".`,
    };
  }

  const text = String(source ?? '');
  if (!text.trim()) {
    return { supported: true, changed: false, formatted: text, message: 'Nothing to format.' };
  }

  // This is a lightweight indentation formatter,
  // not a complete language parser.
  const isJs =
    languageId === 'javascript' ||
    languageId === 'js-subset';

  const isC =
    languageId === 'c' ||
    languageId === 'cpp';

  const ambiguousSyntax =
    // JavaScript template literals can contain
    // significant whitespace and nested expressions.
    (isJs && text.includes('`')) ||

    // Conservatively reject potentially ambiguous
    // JavaScript regular-expression literals.
    (
      isJs &&
      /(^|[=(:,!&|?;{}]|\breturn\s)\s*\/(?![/*])/m
        .test(text)
    ) ||

    // C/C++ line splicing and macro continuations.
    /\\[ \t]*(?:\r\n|\n|\r)/.test(text) ||

    // C++ raw string literals.
    (
      languageId === 'cpp' &&
      /(?:u8|u|U|L)?R"/.test(text)
    ) ||

    // Java multiline text blocks.
    (
      languageId === 'java' &&
      text.includes('"""')
    ) ||

    // C/C++ alternative token spellings can
    // require preprocessing before lexical analysis.
    (
      isC &&
      /(?:\?\?[=/'()!<>-]|<%|%>|<:|:>|%:)/
        .test(text)
    ) ||

    // Java processes Unicode escapes before lexing.
    (
      languageId === 'java' &&
      /\\u+[0-9a-fA-F]{4}/.test(text)
    );

  if (ambiguousSyntax) {
    return {
      supported: false,
      changed: false,
      formatted: text,
      message:
        'Formatting skipped: this source contains whitespace-sensitive or unsupported lexical constructs.',
    };
  }

  const separators = text.match(/\r\n|\n|\r/g) || [];
  const newline = separators[0] || '\n';

  if (
    separators.some(value => value !== newline)
  ) {
    return {
      supported: false,
      changed: false,
      formatted: text,
      message:
        'Formatting skipped: mixed line endings are preserved.',
    };
  }

  const lines = text.split(/\r\n|\n|\r/);
  const out = [];
  let braceDepth = 0;
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    // Preserve complete comment and directive lines.
    const preserveLine =
      inBlockComment ||
      /^\s*\/[/*]/.test(rawLine) ||
      (
        (languageId === 'c' || languageId === 'cpp') &&
        /^\s*#/.test(rawLine)
      );

    const trimmedRight = rawLine.replace(/[ \t]+$/g, '');
    const trimmed = trimmedRight.trim();

    if (!trimmed) {
      out.push(inBlockComment ? rawLine : '');
      continue;
    }

    // Preserve preprocessor directives (#include, #define, etc.) at column 0
    if (!inBlockComment && (languageId === 'c' || languageId === 'cpp') && trimmed.startsWith('#')) {
      out.push(rawLine);
      continue;
    }

    // Compute leading closing braces to dedent this line before emitting
    let leadingCloses = 0;
    if (!inBlockComment) {
      for (let k = 0; k < trimmed.length; k++) {
        if (trimmed[k] === '}') leadingCloses += 1;
        else if (trimmed[k] !== ' ' && trimmed[k] !== '\t') break;
      }
    }

    const effectiveDepth = Math.max(0, braceDepth - leadingCloses);
    const indent = inBlockComment && trimmed.startsWith('*')
      ? `${indentUnit.repeat(effectiveDepth)} `
      : indentUnit.repeat(effectiveDepth);

    out.push(
      preserveLine
        ? rawLine
        : `${indent}${trimmed}`
    );

    // Scan line lexically to update braceDepth and block-comment state
    let inSingle = false;
    let inDouble = false;
    let inTemplate = false;
    let escaped = false;

    for (let j = 0; j < trimmed.length; j++) {
      const ch = trimmed[j];
      const next = trimmed[j + 1];

      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false;
          j += 1;
        }
        continue;
      }

      if (escaped) {
        escaped = false;
        continue;
      }

      if (inSingle || inDouble || inTemplate) {
        if (ch === '\\') {
          escaped = true;
          continue;
        }
        if (inSingle && ch === "'") inSingle = false;
        else if (inDouble && ch === '"') inDouble = false;
        else if (inTemplate && ch === '`') inTemplate = false;
        continue;
      }

      if (ch === '/' && next === '/') {
        break; // Line comment
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        j += 1;
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        continue;
      }
      if (ch === '`' && (languageId === 'js-subset' || languageId === 'javascript')) {
        inTemplate = true;
        continue;
      }
      if (ch === '{') {
        braceDepth += 1;

        if (braceDepth > 128) {
          return {
            supported: false,
            changed: false,
            formatted: text,
            message:
              'Formatting skipped: nesting exceeds the local formatter limit.',
          };
        }
      }
      else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
    }
  }

  if (inBlockComment) {
    return {
      supported: false,
      changed: false,
      formatted: text,
      message:
        'Formatting skipped: incomplete block comment.',
    };
  }

  const formatted = out.join(newline);
  return {
    supported: true,
    changed: formatted !== text,
    formatted,
    message: formatted === text ? 'Already formatted.' : 'Formatted locally.',
  };
}
