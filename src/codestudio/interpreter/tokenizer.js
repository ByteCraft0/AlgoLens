/**
 * @file tokenizer.js
 * Lexical tokenizer for the P07 restricted educational JavaScript subset.
 * Tracks 1-based line and column positions and rejects forbidden keywords/constructs early.
 */

import { CODE_STUDIO_LIMITS, FORBIDDEN_KEYWORDS } from './limits.js';

export const TokenType = Object.freeze({
  NUMBER: 'NUMBER',
  STRING: 'STRING',
  BOOLEAN: 'BOOLEAN',
  NULL: 'NULL',
  UNDEFINED: 'UNDEFINED',
  KEYWORD: 'KEYWORD',
  IDENTIFIER: 'IDENTIFIER',
  OPERATOR: 'OPERATOR',
  PUNCTUATION: 'PUNCTUATION',
  EOF: 'EOF',
});

const KEYWORDS = new Set([
  'let',
  'const',
  'var',
  'function',
  'return',
  'if',
  'else',
  'while',
  'for',
  'break',
  'continue',
]);

const MULTI_CHAR_OPS = [
  '===',
  '!==',
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '++',
  '--',
  '+=',
  '-=',
  '*=',
  '/=',
];

const SINGLE_CHAR_OPS = new Set(['+', '-', '*', '/', '%', '=', '<', '>', '!']);
const PUNCTUATION_CHARS = new Set(['(', ')', '{', '}', '[', ']', ',', ';', '.']);

export function tokenize(source) {
  if (typeof source !== 'string') {
    throw new Error('Source code must be a string.');
  }
  if (source.length > CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH) {
    throw new Error(
      `Source code exceeds maximum length of ${CODE_STUDIO_LIMITS.MAX_SOURCE_LENGTH} characters.`
    );
  }

  const tokens = [];
  let i = 0;
  let line = 1;
  let column = 1;

  const advance = (count = 1) => {
    for (let k = 0; k < count; k += 1) {
      if (source[i] === '\n') {
        line += 1;
        column = 1;
      } else {
        column += 1;
      }
      i += 1;
    }
  };

  while (i < source.length) {
    const ch = source[i];

    // Whitespace
    if (/\s/.test(ch)) {
      advance(1);
      continue;
    }

    // Single-line comment
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') advance(1);
      continue;
    }

    // Multi-line comment
    if (ch === '/' && source[i + 1] === '*') {
      const startLine = line;
      advance(2);
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        advance(1);
      }
      if (i >= source.length) {
        throw new Error(`Unterminated block comment starting at line ${startLine}.`);
      }
      advance(2);
      continue;
    }

    const tokLine = line;
    const tokCol = column;

    // Numbers
    if (/[0-9]/.test(ch)) {
      let numStr = '';
      let seenDot = false;
      while (i < source.length && (/[0-9]/.test(source[i]) || (!seenDot && source[i] === '.'))) {
        if (source[i] === '.') seenDot = true;
        numStr += source[i];
        advance(1);
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid numeric literal "${numStr}" at line ${tokLine}.`);
      }
      tokens.push({ type: TokenType.NUMBER, value, line: tokLine, column: tokCol });
      continue;
    }

    // Strings ('...' or "...")
    if (ch === "'" || ch === '"') {
      const quote = ch;
      advance(1);
      let str = '';
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\n') {
          throw new Error(`Unterminated string literal at line ${tokLine}.`);
        }
        if (source[i] === '\\') {
          advance(1);
          if (i >= source.length) throw new Error(`Unterminated escape at line ${tokLine}.`);
          const esc = source[i];
          if (esc === 'n') str += '\n';
          else if (esc === 't') str += '\t';
          else str += esc;
          advance(1);
        } else {
          str += source[i];
          advance(1);
        }
        if (str.length > CODE_STUDIO_LIMITS.MAX_STRING_SIZE) {
          throw new Error(
            `String literal at line ${tokLine} exceeds ${CODE_STUDIO_LIMITS.MAX_STRING_SIZE} characters.`
          );
        }
      }
      if (i >= source.length) {
        throw new Error(`Unterminated string literal at line ${tokLine}.`);
      }
      advance(1);
      tokens.push({ type: TokenType.STRING, value: str, line: tokLine, column: tokCol });
      continue;
    }

    // Reject template literals explicitly
    if (ch === '`') {
      throw new Error(`Unsupported syntax at line ${tokLine}: template literals are not supported in the educational subset.`);
    }

    // Identifiers and keywords
    if (/[a-zA-Z_$]/.test(ch)) {
      let ident = '';
      while (i < source.length && /[a-zA-Z0-9_$]/.test(source[i])) {
        ident += source[i];
        advance(1);
      }
      if (FORBIDDEN_KEYWORDS.has(ident)) {
        throw new Error(`Unsupported syntax "${ident}" at line ${tokLine}: not part of the educational subset.`);
      }
      if (ident === 'true' || ident === 'false') {
        tokens.push({ type: TokenType.BOOLEAN, value: ident === 'true', line: tokLine, column: tokCol });
      } else if (ident === 'null') {
        tokens.push({ type: TokenType.NULL, value: null, line: tokLine, column: tokCol });
      } else if (ident === 'undefined') {
        tokens.push({ type: TokenType.UNDEFINED, value: undefined, line: tokLine, column: tokCol });
      } else if (KEYWORDS.has(ident)) {
        tokens.push({ type: TokenType.KEYWORD, value: ident, line: tokLine, column: tokCol });
      } else {
        tokens.push({ type: TokenType.IDENTIFIER, value: ident, line: tokLine, column: tokCol });
      }
      continue;
    }

    // Multi-char operators
    const matchedMulti = MULTI_CHAR_OPS.find((op) => source.startsWith(op, i));
    if (matchedMulti) {
      advance(matchedMulti.length);
      tokens.push({ type: TokenType.OPERATOR, value: matchedMulti, line: tokLine, column: tokCol });
      continue;
    }

    // Single-char operators
    if (SINGLE_CHAR_OPS.has(ch)) {
      advance(1);
      tokens.push({ type: TokenType.OPERATOR, value: ch, line: tokLine, column: tokCol });
      continue;
    }

    // Punctuation
    if (PUNCTUATION_CHARS.has(ch)) {
      advance(1);
      tokens.push({ type: TokenType.PUNCTUATION, value: ch, line: tokLine, column: tokCol });
      continue;
    }

    throw new Error(`Unexpected character "${ch}" at line ${tokLine}, column ${tokCol}.`);
  }

  tokens.push({ type: TokenType.EOF, value: null, line, column });
  return tokens;
}
