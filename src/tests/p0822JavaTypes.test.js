import { describe, it, expect } from 'vitest';

import {
  createPrimitive,
  defaultPrimitiveValue,
  parseNumericLiteral,
  literalToValue,
  widenPrimitive,
  numericPromotion,
  numericBinary,
  requireBoolean,
  JavaTypeError,
  JavaArithmeticError,
} from '../execution/java/javaTypeSystem.js';

import {
  JavaEnvironment,
  JAVA_ENVIRONMENT_LIMITS,
} from '../execution/java/javaEnvironment.js';

const int = value => createPrimitive('int', value);
const long = value => createPrimitive('long', value);

describe('P08.22 Java Primitive Semantics', () => {
  it('implements signed 32-bit integer overflow', () => {
    expect(numericBinary(
      '+', int(2147483647), int(1)
    ).value).toBe(-2147483648);
  });

  it('implements integer multiplication overflow', () => {
    expect(numericBinary(
      '*', int(65536), int(65536)
    ).value).toBe(0);
  });

  it('implements positive integer division', () => {
    expect(numericBinary(
      '/', int(5), int(2)
    ).value).toBe(2);
  });

  it('truncates negative division toward zero', () => {
    expect(numericBinary(
      '/', int(-5), int(2)
    ).value).toBe(-2);
  });

  it('implements signed remainder', () => {
    expect(numericBinary(
      '%', int(-5), int(2)
    ).value).toBe(-1);
  });

  it('wraps minimum integer division overflow', () => {
    expect(numericBinary(
      '/', int(-2147483648), int(-1)
    ).value).toBe(-2147483648);
  });

  it('rejects integer division by zero', () => {
    expect(() => numericBinary(
      '/', int(1), int(0)
    )).toThrow(JavaArithmeticError);
  });

  it('rejects integer remainder by zero', () => {
    expect(() => numericBinary(
      '%', int(1), int(0)
    )).toThrow(JavaArithmeticError);
  });

  it('preserves exact 64-bit long values', () => {
    expect(parseNumericLiteral(
      '9223372036854775807L'
    ).value).toBe(9223372036854775807n);
  });

  it('implements signed long overflow', () => {
    expect(numericBinary(
      '+', long(9223372036854775807n), long(1n)
    ).value).toBe(-9223372036854775808n);
  });

  it('performs integer-style long division', () => {
    expect(numericBinary(
      '/', long(-5n), long(2n)
    ).value).toBe(-2n);
  });

  it('rejects long division by zero', () => {
    expect(() => numericBinary(
      '/', long(1n), long(0n)
    )).toThrow(JavaArithmeticError);
  });

  it('implements floating-point division', () => {
    expect(numericBinary(
      '/',
      createPrimitive('double', 5),
      int(2)
    ).value).toBe(2.5);
  });

  it('preserves floating-point infinity', () => {
    expect(numericBinary(
      '/',
      createPrimitive('double', 1),
      int(0)
    ).value).toBe(Infinity);
  });

  it('preserves floating-point NaN', () => {
    expect(numericBinary(
      '/',
      createPrimitive('double', 0),
      int(0)
    ).value).toBeNaN();
  });

  it('implements float32 rounding', () => {
    expect(createPrimitive(
      'float', 16777217
    ).value).toBe(16777216);
  });

  it('promotes byte operands to int', () => {
    const a = createPrimitive('byte', 127);
    const b = createPrimitive('byte', 1);

    expect(numericPromotion(a, b)).toBe('int');
    expect(numericBinary('+', a, b)).toEqual({
      type: 'int',
      value: 128,
    });
  });

  it('promotes int and long to long', () => {
    expect(numericBinary(
      '+', int(2), long(3n)
    )).toEqual({
      type: 'long',
      value: 5n,
    });
  });

  it('promotes float and double to double', () => {
    expect(numericPromotion(
      createPrimitive('float', 1),
      createPrimitive('double', 2)
    )).toBe('double');
  });

  it('allows widening from int to long', () => {
    expect(widenPrimitive(
      int(42), 'long'
    ).value).toBe(42n);
  });

  it('rejects implicit double to int conversion', () => {
    expect(() => widenPrimitive(
      createPrimitive('double', 3.5), 'int'
    )).toThrow(JavaTypeError);
  });

  it('rejects implicit boolean to int conversion', () => {
    expect(() => widenPrimitive(
      createPrimitive('boolean', true), 'int'
    )).toThrow(JavaTypeError);
  });

  it('requires boolean conditions', () => {
    expect(requireBoolean(
      createPrimitive('boolean', true)
    )).toBe(true);

    expect(() => requireBoolean(int(1)))
      .toThrow(JavaTypeError);
  });

  it('parses hexadecimal and binary literals', () => {
    expect(parseNumericLiteral('0xFF').value).toBe(255);
    expect(parseNumericLiteral('0b101').value).toBe(5);
  });

  it('preserves hexadecimal signed interpretation', () => {
    expect(parseNumericLiteral(
      '0xffffffff'
    ).value).toBe(-1);
  });

  it('rejects oversized decimal integer literals', () => {
    expect(() => parseNumericLiteral(
      '2147483648'
    )).toThrow(/out of range/);
  });

  it('rejects oversized long literals', () => {
    expect(() => parseNumericLiteral(
      '9223372036854775808L'
    )).toThrow(/out of range/);
  });

  it('rejects overflowing float literals', () => {
    expect(() => parseNumericLiteral(
      '1e100f'
    )).toThrow(/out of range/);
  });

  it('rejects nonzero literals that underflow', () => {
    expect(() => parseNumericLiteral(
      '1e-100f'
    )).toThrow(/underflows/);
  });

  it('represents Java chars as UTF-16 code units', () => {
    expect(literalToValue({
      literalType: 'CHAR',
      value: 'A',
    })).toEqual({
      type: 'char',
      value: 65,
    });
  });

  it('provides correct primitive defaults', () => {
    expect(defaultPrimitiveValue('boolean').value)
      .toBe(false);

    expect(defaultPrimitiveValue('long').value)
      .toBe(0n);

    expect(defaultPrimitiveValue('int').value)
      .toBe(0);
  });

  it('returns immutable typed values', () => {
    expect(Object.isFrozen(int(7))).toBe(true);
  });
});

describe('P08.22 Java Typed Environment', () => {
  it('declares and reads typed variables', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int', int(42));

    expect(env.read('x').value).toBe(42);
  });

  it('rejects uninitialized local reads', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int');

    expect(() => env.read('x'))
      .toThrow(/not initialized/);
  });

  it('initializes a variable through assignment', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int');
    env.assign('x', int(8));

    expect(env.read('x').value).toBe(8);
  });

  it('rejects incompatible assignments', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int', int(1));

    expect(() => env.assign(
      'x', createPrimitive('double', 2.5)
    )).toThrow(JavaTypeError);

    expect(env.read('x').value).toBe(1);
  });

  it('allows one initialization of blank final', () => {
    const env = new JavaEnvironment();

    env.declare('x', 'int', undefined, {
      isFinal: true,
    });

    env.assign('x', int(5));

    expect(env.read('x').value).toBe(5);

    expect(() => env.assign('x', int(6)))
      .toThrow(/final variable/);
  });

  it('rejects duplicate local declarations', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int', int(1));

    expect(() => env.declare('x', 'int', int(2)))
      .toThrow(/already declared/);
  });

  it('rejects overlapping local shadowing', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int', int(1));

    const child = env.createChild();

    expect(() => child.declare('x', 'int', int(2)))
      .toThrow(/already declared/);
  });

  it('resolves parent scope variables', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int', int(7));

    expect(env.createChild().read('x').value)
      .toBe(7);
  });

  it('assigns parent variables from child scopes', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'int', int(1));

    env.createChild().assign('x', int(9));

    expect(env.read('x').value).toBe(9);
  });

  it('keeps child variables isolated', () => {
    const env = new JavaEnvironment();
    const child = env.createChild();

    child.declare('temp', 'int', int(1));

    expect(() => env.read('temp'))
      .toThrow(/Unknown variable/);
  });

  it('does not traverse JavaScript prototypes', () => {
    const env = new JavaEnvironment();

    expect(() => env.read('constructor'))
      .toThrow(/Unknown variable/);

    expect(() => env.read('__proto__'))
      .toThrow(/Unknown variable/);
  });

  it('serializes longs safely in snapshots', () => {
    const env = new JavaEnvironment();
    env.declare('x', 'long', long(9007199254740993n));

    expect(env.snapshot().x.value)
      .toBe('9007199254740993');

    expect(() => JSON.stringify(env.snapshot()))
      .not.toThrow();
  });

  it('enforces variable count limits', () => {
    const env = new JavaEnvironment();

    for (
      let i = 0;
      i < JAVA_ENVIRONMENT_LIMITS.MAX_VARIABLES_PER_SCOPE;
      i++
    ) {
      env.declare(`x${i}`, 'int', int(i));
    }

    expect(() => env.declare(
      'extra', 'int', int(0)
    )).toThrow(/Variable count limit/);
  });

  it('enforces scope nesting limits', () => {
    let env = new JavaEnvironment();

    for (
      let i = 0;
      i < JAVA_ENVIRONMENT_LIMITS.MAX_SCOPE_DEPTH;
      i++
    ) {
      env = env.createChild();
    }

    expect(() => env.createChild())
      .toThrow(/Scope depth limit/);
  });
});