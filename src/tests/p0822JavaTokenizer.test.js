import { describe, it, expect } from 'vitest';

import {
  tokenizeJava,
  JavaLexicalError,
  JAVA_LEXICAL_LIMITS,
} from '../execution/java/javaTokenizer.js';

describe('P08.22 Educational Java Tokenizer', () => {
  it('tokenizes a Java Main class', () => {
    const tokens = tokenizeJava(`
      public class Main {
        public static void main(String[] args) {
          System.out.println("Hello");
        }
      }
    `);

    expect(tokens[0].value).toBe('public');
    expect(tokens.some(t => t.value === 'Main')).toBe(true);
    expect(tokens.some(t => t.value === 'println')).toBe(true);
    expect(tokens.at(-1).type).toBe('EOF');
  });

  it('handles primitive types and numeric literals', () => {
    const tokens = tokenizeJava(
      'int a=42; long b=10L; double c=3.14;'
    );

    expect(
      tokens.filter(t => t.type === 'NUMBER')
        .map(t => t.value)
    ).toEqual(['42', '10L', '3.14']);
  });

  it('preserves numeric literal spellings', () => {
    expect(
      tokenizeJava('0xFF 0b101 1e3 2.5f')
        .filter(t => t.type === 'NUMBER')
        .map(t => t.value)
    ).toEqual(['0xFF', '0b101', '1e3', '2.5f']);
  });

  it('distinguishes strings and characters', () => {
    const tokens = tokenizeJava('"hello" \'a\'');

    expect(tokens[0].type).toBe('STRING');
    expect(tokens[1].type).toBe('CHAR');
  });

  it('recognizes escaped characters', () => {
    const tokens = tokenizeJava('"a\\nb"');

    expect(tokens[0].value).toBe('a\nb');
  });

  it('ignores comments', () => {
    const tokens = tokenizeJava(
      '// ignored\nint /* ignored */ a = 1;'
    );

    expect(tokens[0].value).toBe('int');
    expect(tokens[0].line).toBe(2);
  });

  it('tracks CRLF source positions', () => {
    const tokens = tokenizeJava('int a;\r\nint b;');

    expect(tokens[3].line).toBe(2);
    expect(tokens[3].column).toBe(1);
  });

  it('recognizes multi-character operators', () => {
    const values = tokenizeJava(
      'a++ <= b && c != d'
    ).map(t => t.value);

    expect(values).toContain('++');
    expect(values).toContain('<=');
    expect(values).toContain('&&');
    expect(values).toContain('!=');
  });

  it('rejects unterminated strings', () => {
    expect(() => tokenizeJava('"hello'))
      .toThrow(JavaLexicalError);
  });

  it('rejects unterminated comments', () => {
    expect(() => tokenizeJava('/* unfinished'))
      .toThrow(/Unterminated block comment/);
  });

  it('rejects malformed character literals', () => {
    expect(() => tokenizeJava("'ab'"))
      .toThrow(/Character literal/);
  });

  it('rejects unsupported escape sequences', () => {
    expect(() => tokenizeJava('"\\q"'))
      .toThrow(/Unsupported escape/);
  });

  it('rejects unsupported text blocks', () => {
    expect(() => tokenizeJava('"""text"""'))
      .toThrow(/Text blocks/);
  });

  it('rejects malformed numeric suffixes', () => {
    expect(() => tokenizeJava('123abc'))
      .toThrow(/numeric literal/);
  });

  it('enforces source byte limits', () => {
    expect(() => tokenizeJava(
      'a'.repeat(JAVA_LEXICAL_LIMITS.MAX_SOURCE_BYTES + 1)
    )).toThrow(/byte limit/);
  });

  it('enforces literal length limits', () => {
    const source = '"' +
      'a'.repeat(JAVA_LEXICAL_LIMITS.MAX_LITERAL_LENGTH + 1) +
      '"';

    expect(() => tokenizeJava(source))
      .toThrow(/Literal size limit/);
  });

  it('returns immutable deterministic tokens', () => {
    const a = tokenizeJava('int x = 5;');
    const b = tokenizeJava('int x = 5;');

    expect(a).toEqual(b);
    expect(Object.isFrozen(a)).toBe(true);
    expect(Object.isFrozen(a[0])).toBe(true);
  });

  it('reports source locations on lexical errors', () => {
    try {
      tokenizeJava('int a;\n`');
      throw new Error('Expected a lexical error');
    } catch (error) {
      expect(error).toBeInstanceOf(JavaLexicalError);
      expect(error.line).toBe(2);
      expect(error.column).toBe(1);
    }
  });
});