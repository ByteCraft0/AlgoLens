export const JAVA_LEXICAL_LIMITS = Object.freeze({
  MAX_SOURCE_BYTES: 12000,
  MAX_TOKENS: 12000,
  MAX_LITERAL_LENGTH: 4096,
});

const KEYWORDS = new Set(`
  abstract assert boolean break byte case catch char class
  const continue default do double else enum extends final
  finally float for goto if implements import instanceof int
  interface long native new package private protected public
  return short static strictfp super switch synchronized this
  throw throws transient try void volatile while
  record sealed permits yield var
`.trim().split(/\s+/));

const OPERATORS = [
  '>>>=', '<<=', '>>=', '>>>', '...', '<<', '>>',
  '++', '--', '==', '!=', '<=', '>=', '&&', '||',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=',
  '->', '::',
];

const SINGLE_OPERATORS = new Set(
  '+-*/%=<>!&|^~?:'.split('')
);

const PUNCTUATION = new Set(
  '(){}[],;.@'.split('')
);

export class JavaLexicalError extends Error {
  constructor(message, line, column) {
    super(`${message} (line ${line}, column ${column})`);
    this.name = 'JavaLexicalError';
    this.line = line;
    this.column = column;
  }
}

export function tokenizeJava(source) {
  if (typeof source !== 'string') {
    throw new JavaLexicalError(
      'Java source must be a string', 1, 1
    );
  }

  if (
    new TextEncoder().encode(source).byteLength >
    JAVA_LEXICAL_LIMITS.MAX_SOURCE_BYTES
  ) {
    throw new JavaLexicalError(
      'Java source exceeds the byte limit', 1, 1
    );
  }

  const tokens = [];
  let index = 0;
  let line = 1;
  let column = 1;

  function advance() {
    const char = source[index++];

    if (char === '\r') {
      if (source[index] === '\n') index++;
      line++;
      column = 1;
    } else if (char === '\n') {
      line++;
      column = 1;
    } else {
      column++;
    }

    return char;
  }

  function emit(type, value, startLine, startColumn) {
    if (tokens.length >= JAVA_LEXICAL_LIMITS.MAX_TOKENS) {
      throw new JavaLexicalError(
        'Token limit exceeded', startLine, startColumn
      );
    }

    tokens.push(Object.freeze({
      type,
      value,
      line: startLine,
      column: startColumn,
    }));
  }

  function fail(message, l = line, c = column) {
    throw new JavaLexicalError(message, l, c);
  }

  while (index < source.length) {
    const ch = source[index];

    if (/[ \t\f\r\n]/.test(ch)) {
      advance();
      continue;
    }

    const startLine = line;
    const startColumn = column;

    if (source.startsWith('//', index)) {
      while (
        index < source.length &&
        !/[\r\n]/.test(source[index])
      ) {
        advance();
      }
      continue;
    }

    if (source.startsWith('/*', index)) {
      advance();
      advance();

      while (
        index < source.length &&
        !source.startsWith('*/', index)
      ) {
        advance();
      }

      if (index >= source.length) {
        fail(
          'Unterminated block comment',
          startLine,
          startColumn
        );
      }

      advance();
      advance();
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = advance();
      let value = '';

      if (quote === '"' &&
          source.startsWith('""', index)) {
        fail(
          'Text blocks are not supported',
          startLine,
          startColumn
        );
      }

      while (
        index < source.length &&
        source[index] !== quote
      ) {
        if (/[\r\n]/.test(source[index])) {
          fail(
            'Unterminated literal',
            startLine,
            startColumn
          );
        }

        if (source[index] === '\\') {
          advance();

          if (index >= source.length) {
            fail('Unterminated escape');
          }

          const escaped = advance();
          const escapes = {
            n: '\n',
            r: '\r',
            t: '\t',
            b: '\b',
            f: '\f',
            s: ' ',
            '\\': '\\',
            '"': '"',
            "'": "'",
          };

          if (!Object.hasOwn(escapes, escaped)) {
            fail(
              'Unsupported escape sequence',
              startLine,
              startColumn
            );
          }

          value += escapes[escaped];
        } else {
          value += advance();
        }

        if (
          value.length >
          JAVA_LEXICAL_LIMITS.MAX_LITERAL_LENGTH
        ) {
          fail('Literal size limit exceeded');
        }
      }

      if (index >= source.length) {
        fail(
          'Unterminated literal',
          startLine,
          startColumn
        );
      }

      advance();

      if (quote === "'" && value.length !== 1) {
        fail(
          'Character literal must contain one UTF-16 code unit',
          startLine,
          startColumn
        );
      }

      emit(
        quote === '"' ? 'STRING' : 'CHAR',
        value,
        startLine,
        startColumn
      );

      continue;
    }

    if (
      /[0-9]/.test(ch) ||
      (ch === '.' && /[0-9]/.test(source[index + 1] || ''))
    ) {
      const rest = source.slice(index);

      const match = rest.match(
        /^(?:(?:0[xX][0-9a-fA-F][0-9a-fA-F_]*|0[bB][01][01_]*)[lL]?|(?:(?:[0-9][0-9_]*\.[0-9][0-9_]*|[0-9][0-9_]*\.|\.[0-9][0-9_]*)(?:[eE][+-]?[0-9][0-9_]*)?|[0-9][0-9_]*(?:[eE][+-]?[0-9][0-9_]*))[fFdD]?|[0-9][0-9_]*[fFdDlL]?)/
      );

      if (!match) fail('Invalid numeric literal');

      const raw = match[0];
      const next = rest[raw.length] || '';

      const digit = /^0[xX]/.test(raw) ? /[0-9a-fA-F]/ : /[0-9]/;
      const hasInvalidUnderscore = [...raw.matchAll(/_+/g)].some(m =>
        !digit.test(raw[m.index - 1] || '') || !digit.test(raw[m.index + m[0].length] || ''));

      if (
        hasInvalidUnderscore ||
        /[A-Za-z0-9_$]/.test(next) ||
        (/^0[0-9_]/.test(raw) && !/^0[xXbB.]/.test(raw) && !/^0[0-9_]*[fFdD]/.test(raw))
      ) {
        fail(
          'Invalid or unsupported numeric literal',
          startLine,
          startColumn
        );
      }

      for (let k = 0; k < raw.length; k++) {
        advance();
      }

      emit('NUMBER', raw, startLine, startColumn);
      continue;
    }

    if (/[A-Za-z_$]/.test(ch)) {
      let identifier = '';

      while (
        index < source.length &&
        /[A-Za-z0-9_$]/.test(source[index])
      ) {
        identifier += advance();
      }

      let type = 'IDENTIFIER';

      if (KEYWORDS.has(identifier)) {
        type = 'KEYWORD';
      } else if (
        identifier === 'true' ||
        identifier === 'false'
      ) {
        type = 'BOOLEAN';
      } else if (identifier === 'null') {
        type = 'NULL';
      }

      emit(
        type,
        identifier,
        startLine,
        startColumn
      );

      continue;
    }

    const operator = OPERATORS.find(
      op => source.startsWith(op, index)
    );

    if (operator) {
      for (let k = 0; k < operator.length; k++) {
        advance();
      }

      emit(
        'OPERATOR',
        operator,
        startLine,
        startColumn
      );

      continue;
    }

    if (SINGLE_OPERATORS.has(ch)) {
      emit(
        'OPERATOR',
        advance(),
        startLine,
        startColumn
      );

      continue;
    }

    if (PUNCTUATION.has(ch)) {
      emit(
        'PUNCTUATION',
        advance(),
        startLine,
        startColumn
      );

      continue;
    }

    fail(
      `Unexpected or unsupported character "${ch}"`,
      startLine,
      startColumn
    );
  }

  emit('EOF', null, line, column);

  return Object.freeze(tokens);
}