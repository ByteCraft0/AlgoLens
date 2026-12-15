import { describe, it, expect } from 'vitest';

import {
  JavaArray,
  JavaReferenceArray,
  createJavaArrayFromValues,
} from '../execution/java/javaArray.js';

import {
  assignable,
  invocationCompatible,
  selectOverload,
} from '../execution/java/javaCompatibility.js';

import {
  JavaEnvironment,
  JAVA_ENVIRONMENT_LIMITS,
} from '../execution/java/javaEnvironment.js';

import { completions } from '../execution/java/javaFlow.js';
import { formatPrintf } from '../execution/java/javaFormat.js';
import { tokenizeJava } from '../execution/java/javaTokenizer.js';

import {
  JavaResourceBudget,
  JAVA_RESOURCE_LIMITS,
} from '../execution/java/javaResourceBudget.js';

import {
  createPrimitive,
  parseNumericLiteral,
  literalToValue,
  canWiden,
  widenPrimitive,
  numericPromotion,
  numericBinary,
  requireBoolean,
  canConstantNarrow,
  castPrimitive,
  bitwiseBinary,
  formatJavaFloat,
} from '../execution/java/javaTypeSystem.js';

const primitive = createPrimitive;

describe('Batch 15.2 - Java array boundaries', () => {
  it('rejects invalid reference array metadata', () => {
    const budget = new JavaResourceBudget();

    expect(() =>
      new JavaReferenceArray('', 1, 2, budget)
    ).toThrow(/element type/);

    for (const dimensions of [0, -1, 1.5, 9, NaN]) {
      expect(() =>
        new JavaReferenceArray('String', dimensions, 2, budget)
      ).toThrow(/dimensions/);
    }

    expect(() =>
      new JavaReferenceArray('String', 1, 2, {})
    ).toThrow(/resource budget/);
  });

  it('preserves reference array metadata and null defaults', () => {
    const array = new JavaReferenceArray(
      'String', 2, 3, new JavaResourceBudget()
    );

    expect(array.length).toBe(3);
    expect(array.dimensions).toBe(2);
    expect(array.elementType).toBe('String');
    expect(array.get(0)).toEqual({
      type: 'null',
      value: null,
    });

    const value = { type: 'String', value: 'hello' };

    expect(array.set(1, value)).toBe(value);
    expect(array.get(1)).toBe(value);
  });

  it('rejects invalid reference array indices', () => {
    const array = new JavaReferenceArray(
      'String', 1, 2, new JavaResourceBudget()
    );

    for (const index of [-1, 2, 0.5, NaN, Infinity, '0']) {
      expect(() => array.get(index))
        .toThrow(/ArrayIndexOutOfBoundsException/);

      expect(() => array.set(index, null))
        .toThrow(/ArrayIndexOutOfBoundsException/);
    }
  });

  it('produces bounded immutable primitive snapshots', () => {
    const array = createJavaArrayFromValues(
      'long',
      [primitive('long', 10n), primitive('long', -20n)],
      new JavaResourceBudget()
    );

    expect(array.snapshot(1)).toEqual({
      elementType: 'long',
      length: 2,
      truncated: true,
      values: ['10'],
    });

    expect(array.snapshot(0).values).toEqual([]);
    expect(Object.isFrozen(array.snapshot().values)).toBe(true);

    for (const limit of [-1, 257, 0.5, NaN]) {
      expect(() => array.snapshot(limit))
        .toThrow(/snapshot limit/);
    }

    const empty = new JavaArray(
      'int', 0, new JavaResourceBudget()
    );

    expect(empty.snapshot().values).toEqual([]);
    expect(empty.snapshot().truncated).toBe(false);
  });
});

describe('Batch 15.2 - Java compatibility', () => {
  const classes = new Map([
    ['Child', { superClass: 'Parent' }],
    ['Parent', { superClass: 'Object' }],
  ]);

  it('checks inheritance, interfaces, null and void', () => {
    expect(assignable('Child', 'Parent', classes)).toBe(true);
    expect(assignable('Parent', 'Child', classes)).toBe(false);
    expect(assignable('String', 'CharSequence', classes)).toBe(true);
    expect(assignable('ArrayList', 'Iterable', classes)).toBe(true);
    expect(assignable('null', 'String', classes)).toBe(true);
    expect(assignable('null', 'int', classes)).toBe(false);
    expect(assignable('void', 'Object', classes)).toBe(false);
    expect(assignable('int', 'void', classes)).toBe(false);
  });

  it('distinguishes array compatibility from primitive widening', () => {
    expect(assignable('String[]', 'Object[]', classes)).toBe(true);
    expect(assignable('int[]', 'Cloneable', classes)).toBe(true);
    expect(assignable('int[]', 'Serializable', classes)).toBe(true);
    expect(assignable('int[]', 'Object[]', classes)).toBe(false);
    expect(assignable('int[]', 'String', classes)).toBe(false);
    expect(assignable('int[][]', 'Object[]', classes)).toBe(true);
  });

  it('separates strict invocation from boxing and unboxing', () => {
    expect(invocationCompatible(
      'int', 'Integer', classes, false
    )).toBe(false);

    expect(invocationCompatible(
      'int', 'Integer', classes, true
    )).toBe(true);

    expect(invocationCompatible(
      'Integer', 'long', classes, true
    )).toBe(true);

    expect(invocationCompatible(
      'String', 'int', classes, true
    )).toBe(false);

    expect(selectOverload([], ['int'], classes, 'missing'))
      .toBeNull();
  });
});

describe('Batch 15.2 - Java environments', () => {
  it('rejects invalid parent scopes and variable declarations', () => {
    expect(() => new JavaEnvironment({}))
      .toThrow(/parent scope/);

    const env = new JavaEnvironment();

    for (const name of [null, '', '_', '2x', 'a-b']) {
      expect(() => env.declare(name, 'int'))
        .toThrow(/variable name/);
    }

    expect(() => env.declare('value', 'Object'))
      .toThrow(/variable type/);
  });

  it('enforces variable limits and preserves existing values', () => {
    const env = new JavaEnvironment();

    for (
      let i = 0;
      i < JAVA_ENVIRONMENT_LIMITS.MAX_VARIABLES_PER_SCOPE;
      i++
    ) {
      env.declare('v' + i, 'int', primitive('int', i));
    }

    expect(() => env.declare('overflow', 'int'))
      .toThrow(/Variable count limit/);

    expect(env.read('v0').value).toBe(0);
    expect(Object.keys(env.snapshot())).toHaveLength(256);
  });

  it('enforces nested scope depth', () => {
    let env = new JavaEnvironment();

    for (
      let i = 0;
      i < JAVA_ENVIRONMENT_LIMITS.MAX_SCOPE_DEPTH;
      i++
    ) {
      env = env.createChild();
    }

    expect(env.depth).toBe(128);
    expect(() => env.createChild())
      .toThrow(/Scope depth limit/);
  });

  it('tracks initialization and final variable assignment', () => {
    const env = new JavaEnvironment();

    env.declare('a', 'long', undefined, { isFinal: true });
    env.declare('b', 'int', primitive('int', 7));

    expect(env.snapshot().a).toMatchObject({
      initialized: false,
      isFinal: true,
      value: null,
    });

    expect(() => env.read('a')).toThrow(/not initialized/);
    expect(() => env.assign('missing', primitive('int', 1)))
      .toThrow(/Unknown variable/);

    env.assign('a', primitive('int', 12));

    expect(env.snapshot().a.value).toBe('12');
    expect(env.snapshot().b.value).toBe(7);

    expect(() => env.assign('a', primitive('int', 13)))
      .toThrow(/final variable/);
  });
});

describe('Batch 15.2 - Java control-flow completion', () => {
  it('ignores unreachable statements after abrupt completion', () => {
    expect(completions({
      type: 'BlockStatement',
      body: [
        { type: 'ReturnStatement' },
        { type: 'ThrowStatement' },
      ],
    })).toEqual(new Set(['return']));
  });

  it('preserves try and catch exits without a finalizer', () => {
    expect(completions({
      type: 'TryStatement',
      block: { type: 'ThrowStatement' },
      handlers: [
        { body: { type: 'ReturnStatement' } },
      ],
      finalizer: null,
    })).toEqual(new Set(['throw', 'return']));
  });

  it('distinguishes infinite loops, breaks and do-while exits', () => {
    expect(completions({
      type: 'WhileStatement',
      test: { value: 'true' },
      body: { type: 'ContinueStatement' },
    })).toEqual(new Set());

    expect(completions({
      type: 'WhileStatement',
      test: { value: 'true' },
      body: { type: 'BreakStatement' },
    })).toEqual(new Set(['next']));

    expect(completions({
      type: 'DoWhileStatement',
      test: { value: 'false' },
      body: { type: 'ReturnStatement' },
    })).toEqual(new Set(['return']));

    expect(completions({
      type: 'EnhancedForStatement',
      body: { type: 'ReturnStatement' },
    })).toEqual(new Set(['return', 'next']));
  });
});

describe('Batch 15.2 - Java printf boundaries', () => {
  function format(text, ...args) {
    let output = '';

    formatPrintf(
      [{ type: 'String', value: text }, ...args],
      new JavaResourceBudget(),
      part => { output += part; }
    );

    return output;
  }

  it('preserves padding, signs, precision and negative zero', () => {
    expect(format('%+06d', primitive('int', 12))).toBe('+00012');
    expect(format('% 5d', primitive('int', 7))).toBe('    7');
    expect(format('%-5s', { type: 'String', value: 'ab' }))
      .toBe('ab   ');
    expect(format('%.2s', { type: 'String', value: 'abcd' }))
      .toBe('ab');
    expect(format('%.2f', primitive('double', -0)))
      .toBe('-0.00');
  });

  it('handles floating special values and boolean conversion', () => {
    expect(format('%f', primitive('double', NaN))).toBe('NaN');
    expect(format('%f', primitive('double', Infinity)))
      .toBe('Infinity');
    expect(format('%f', primitive('double', -Infinity)))
      .toBe('-Infinity');
    expect(format('%b', primitive('boolean', true))).toBe('true');
    expect(format('%b', primitive('boolean', false))).toBe('false');
    expect(format('%b', primitive('int', 0))).toBe('true');
  });

  it('rejects invalid flags, conversions and excessive widths', () => {
    for (const specifier of ['%++d', '%+ d', '%0d', '%+x', '%.2d']) {
      expect(() => format(specifier, primitive('int', 1)))
        .toThrow(/Invalid printf/);
    }

    expect(() => format('%20000s', {
      type: 'String', value: 'x',
    })).toThrow(/length limit/);

    expect(() => format('%c', primitive('int', -1)))
      .toThrow(/Incompatible printf/);

    expect(() => format('%d', { type: 'void' }))
      .toThrow(/Missing printf argument/);
  });
});

describe('Batch 15.2 - Java resource accounting', () => {
  it('rejects invalid element accounting sizes', () => {
    const budget = new JavaResourceBudget();

    for (const size of [0, -1, 257, 1.5, NaN]) {
      expect(() => budget.reserveArray(1, size))
        .toThrow(/accounting size/);
    }

    expect(budget.snapshot().allocatedBytes).toBe(0);
    budget.reserveArray(2, 8);
    expect(budget.snapshot().allocatedBytes).toBe(80);
  });

  it('enforces allocation limits without mutating rejected state', () => {
    const budget = new JavaResourceBudget();

    budget.reserve(JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES);

    expect(() => budget.reserve(1))
      .toThrow(/allocation budget/);

    expect(budget.snapshot().allocatedBytes)
      .toBe(JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES);
  });

  it('rejects stack underflow and retains peak call depth', () => {
    const budget = new JavaResourceBudget();

    expect(() => budget.leaveCall())
      .toThrow(/call-stack state/);

    budget.enterCall();
    budget.enterCall();
    budget.leaveCall();
    budget.leaveCall();

    expect(budget.snapshot()).toMatchObject({
      callDepth: 0,
      peakCallDepth: 2,
    });
  });
});

describe('Batch 15.2 - Java lexical boundaries', () => {
  it('preserves positions across CRLF and standalone CR', () => {
    const tokens = tokenizeJava('int a;\r\nint b;\rint c;');
    const identifiers = tokens.filter(t => t.type === 'IDENTIFIER');

    expect(identifiers.map(t => [t.value, t.line, t.column]))
      .toEqual([
        ['a', 1, 5],
        ['b', 2, 5],
        ['c', 3, 5],
      ]);
  });

  it('preserves numeric suffixes and valid separators', () => {
    const tokens = tokenizeJava(
      '0xFF 0b1010 1_000 .5 1.0f 1e+2 9L'
    );

    expect(tokens.filter(t => t.type === 'NUMBER').map(t => t.value))
      .toEqual([
        '0xFF', '0b1010', '1_000', '.5',
        '1.0f', '1e+2', '9L',
      ]);
  });

  it('rejects malformed separators and incomplete literals', () => {
    for (const source of ['1_', '0x_1', '0b102', '1e', '077']) {
      expect(() => tokenizeJava(source)).toThrow(/numeric literal/i);
    }

    expect(() => tokenizeJava('"abc' + '\\'))
      .toThrow(/Unterminated escape/);

    expect(() => tokenizeJava('"abc\n'))
      .toThrow(/Unterminated literal/);
  });

  it('enforces token and literal resource boundaries', () => {
    expect(() => tokenizeJava(';'.repeat(12000)))
      .toThrow(/Token limit/);

    expect(() => tokenizeJava('"' + 'a'.repeat(4097) + '"'))
      .toThrow(/Literal size limit/);
  });
});

describe('Batch 15.2 - Java primitive semantics', () => {
  it('rejects malformed primitive and literal values', () => {
    expect(() => primitive('int', 1.5)).toThrow(/integral/);
    expect(() => primitive('boolean', 1)).toThrow(/boolean/);
    expect(() => primitive('long', 1)).toThrow(/BigInt/);
    expect(() => primitive('int', '1')).toThrow(/numeric/);

    expect(() => literalToValue({
      literalType: 'BOOLEAN', value: 'invalid',
    })).toThrow(/boolean literal/);

    expect(() => literalToValue({
      literalType: 'CHAR', value: 65,
    })).toThrow(/character literal/);

    expect(() => literalToValue({
      literalType: 'UNKNOWN', value: '',
    })).toThrow(/literal type/);
  });

  it('enforces floating overflow and underflow', () => {
    for (const literal of ['1e309', '1e39f']) {
      expect(() => parseNumericLiteral(literal))
        .toThrow(/out of range/);
    }

    for (const literal of ['1e-400', '1e-100f']) {
      expect(() => parseNumericLiteral(literal))
        .toThrow(/underflows/);
    }

    expect(parseNumericLiteral('0.0').value).toBe(0);
    expect(parseNumericLiteral('0xffffffff').value).toBe(-1);
    expect(parseNumericLiteral('0xffffffffffffffffL').value).toBe(-1n);
  });

  it('rejects unsupported conversions and operators', () => {
    expect(canWiden('unknown', 'int')).toBe(false);
    expect(canWiden('char', 'short')).toBe(false);

    expect(() => widenPrimitive(primitive('int', 1), 'Object'))
      .toThrow(/target type/);

    expect(() => numericPromotion(
      primitive('int', 1), primitive('boolean', true)
    )).toThrow(/Numeric operands/);

    expect(() => numericBinary(
      '**', primitive('int', 2), primitive('int', 3)
    )).toThrow(/Unsupported numeric operator/);

    expect(() => requireBoolean(null)).toThrow(/boolean expression/);
  });

  it('preserves long remainder and floating division semantics', () => {
    expect(numericBinary(
      '%', primitive('long', -7n), primitive('long', 3n)
    ).value).toBe(-1n);

    expect(numericBinary(
      '/', primitive('double', 1), primitive('double', 0)
    ).value).toBe(Infinity);

    expect(numericBinary(
      '/', primitive('double', 0), primitive('double', 0)
    ).value).toBeNaN();

    expect(() => numericBinary(
      '%', primitive('long', 1n), primitive('long', 0n)
    )).toThrow(/ArithmeticException/);
  });

  it('enforces exact constant narrowing boundaries', () => {
    for (const [target, min, max] of [
      ['byte', -128, 127],
      ['short', -32768, 32767],
      ['char', 0, 65535],
    ]) {
      expect(canConstantNarrow(primitive('int', min), target)).toBe(true);
      expect(canConstantNarrow(primitive('int', max), target)).toBe(true);
      expect(canConstantNarrow(primitive('int', min - 1), target)).toBe(false);
      expect(canConstantNarrow(primitive('int', max + 1), target)).toBe(false);
    }

    expect(canConstantNarrow(null, 'byte')).toBe(false);
    expect(canConstantNarrow(primitive('int', 1), 'boolean')).toBe(false);
  });

  it('preserves numeric cast saturation and truncation', () => {
    expect(castPrimitive(primitive('double', NaN), 'long').value)
      .toBe(0n);

    expect(castPrimitive(primitive('double', Infinity), 'long').value)
      .toBe(9223372036854775807n);

    expect(castPrimitive(primitive('double', -Infinity), 'long').value)
      .toBe(-9223372036854775808n);

    expect(castPrimitive(primitive('double', -12.9), 'long').value)
      .toBe(-12n);

    expect(castPrimitive(primitive('long', 4294967297n), 'int').value)
      .toBe(1);
  });

  it('enforces bitwise operand types and shift masking', () => {
    expect(bitwiseBinary(
      '<<', primitive('long', 1n), primitive('int', 64)
    ).value).toBe(1n);

    expect(bitwiseBinary(
      '>>>', primitive('long', -1n), primitive('int', 63)
    ).value).toBe(1n);

    expect(bitwiseBinary(
      '^', primitive('boolean', true), primitive('boolean', true)
    ).value).toBe(false);

    expect(() => bitwiseBinary(
      '&', primitive('float', 1.5), primitive('int', 1)
    )).toThrow(/integral or boolean/);

    expect(() => bitwiseBinary(
      '+', primitive('int', 1), primitive('int', 2)
    )).toThrow(/Unsupported bitwise operator/);
  });

  it('preserves floating-point display boundaries', () => {
    expect(formatJavaFloat(-0)).toBe('-0.0');
    expect(formatJavaFloat(0)).toBe('0.0');
    expect(formatJavaFloat(NaN)).toBe('NaN');
    expect(formatJavaFloat(Infinity)).toBe('Infinity');
    expect(formatJavaFloat(-Infinity)).toBe('-Infinity');
    expect(formatJavaFloat(10000000)).toBe('1.0E7');
    expect(formatJavaFloat(0.0001)).toBe('1.0E-4');
    expect(formatJavaFloat(0.001)).toBe('0.001');
    expect(formatJavaFloat(Math.fround(0.1), 'float')).toBe('0.1');
  });
});
