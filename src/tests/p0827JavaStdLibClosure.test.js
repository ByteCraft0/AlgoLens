import { describe, it, expect } from 'vitest';

import {
  boxPrimitiveIfNeeded,
  unboxNumericOrValue,
  javaValuesEqual,
  javaCompareValues,
  javaValueKey,
  formatJavaValue,
  createStdLibObject,
  collectionItems,
  libraryCallType,
  callStringMethod,
  callStdLibInstanceMethod,
  callStdLibStaticMethod,
} from '../execution/java/javaStdLib.js';

import {
  createPrimitive,
} from '../execution/java/javaTypeSystem.js';

import {
  JavaResourceBudget,
  JAVA_RESOURCE_LIMITS,
} from '../execution/java/javaResourceBudget.js';

import {
  JavaReferenceArray,
  createJavaArrayFromValues,
} from '../execution/java/javaArray.js';

const i = value => createPrimitive('int', value);
const l = value => createPrimitive('long', BigInt(value));
const d = value => createPrimitive('double', value);
const b = value => createPrimitive('boolean', value);
const s = value => ({ type: 'String', value });
const nil = () => ({ type: 'null', value: null });

function context(stdin = '') {
  let id = 0;

  return {
    stdin,
    budget: new JavaResourceBudget(),
    nextObjId: () => ++id,
    tick: () => {},
    node: null,
    fail: message => { throw new Error(message); },
  };
}

const create = (ctx, type, ...args) =>
  createStdLibObject(type, args, ctx);

const instance = (ctx, obj, method, ...args) =>
  callStdLibInstanceMethod(obj, method, args, ctx);

const stat = (ctx, type, method, ...args) =>
  callStdLibStaticMethod(type, method, args, ctx);

const stringCall = (ctx, text, method, ...args) =>
  callStringMethod(s(text), method, args, ctx);

describe('Batch 15.3 - Java wrapper identity', () => {
  it('preserves cache identity within one allocation budget', () => {
    const first = context();
    const second = context();

    for (const value of [
      i(-128), i(127), l(0), b(true), b(false),
    ]) {
      expect(boxPrimitiveIfNeeded(value, first.budget))
        .toBe(boxPrimitiveIfNeeded(value, first.budget));

      expect(boxPrimitiveIfNeeded(value, first.budget))
        .not.toBe(boxPrimitiveIfNeeded(value, second.budget));
    }

    expect(boxPrimitiveIfNeeded(i(128), first.budget))
      .not.toBe(boxPrimitiveIfNeeded(i(128), first.budget));

    expect(boxPrimitiveIfNeeded(i(-129), first.budget))
      .not.toBe(boxPrimitiveIfNeeded(i(-129), first.budget));
  });

  it('preserves references and unboxes primitive wrappers', () => {
    const ctx = context();
    const object = create(ctx, 'ArrayList');

    expect(boxPrimitiveIfNeeded(object, ctx.budget)).toBe(object);
    expect(unboxNumericOrValue(object)).toBe(object);
    expect(unboxNumericOrValue(nil())).toBeNull();

    const boxed = boxPrimitiveIfNeeded(l(123), ctx.budget);

    expect(unboxNumericOrValue(boxed)).toEqual(l(123));

    expect(instance(ctx, boxed, 'longValue').value).toBe(123n);
    expect(instance(ctx, boxed, 'intValue').value).toBe(123);
    expect(instance(ctx, boxed, 'doubleValue').value).toBe(123);
  });

  it('preserves object equality and primitive type distinctions', () => {
    const ctx = context();
    const a = create(ctx, 'ArrayList');
    const other = create(ctx, 'ArrayList');

    expect(javaValuesEqual(a, a)).toBe(true);
    expect(javaValuesEqual(a, other)).toBe(false);
    expect(javaValuesEqual(i(1), l(1))).toBe(false);
    expect(javaValuesEqual(d(-0), d(0))).toBe(false);
    expect(javaValuesEqual(d(NaN), d(NaN))).toBe(true);

    expect(javaValueKey(d(-0))).not.toBe(javaValueKey(d(0)));
  });
});

describe('Batch 15.3 - Java value ordering', () => {
  it('orders strings, long integers, booleans and signed zero', () => {
    for (const [left, right, expected] of [
      [s('z'), s('a'), 1],
      [s('a'), s('a'), 0],
      [l(-10), l(10), -1],
      [l(10), l(10), 0],
      [i(10), i(20), -1],
      [i(20), i(10), 1],
      [i(10), i(10), 0],
      [b(false), b(true), -1],
      [b(false), b(false), 0],
      [d(0), d(-0), 1],
      [d(NaN), d(NaN), 0],
    ]) {
      expect(javaCompareValues(left, right)).toBe(expected);
    }
  });

  it('rejects incompatible comparison operands', () => {
    expect(() => javaCompareValues(i(1), s('1')))
      .toThrow(/Cannot compare/);

    expect(() => javaCompareValues(l(1), i(1)))
      .toThrow(/ClassCastException/);

    expect(() => javaCompareValues(s('a'), nil()))
      .toThrow(/NullPointerException/);
  });
});

describe('Batch 15.3 - Java constructor validation', () => {
  it('rejects invalid constructor arguments and capacities', () => {
    const ctx = context();

    expect(create(ctx, 'UnsupportedClass')).toBeNull();

    expect(() => create(ctx, 'ArrayList', i(-1)))
      .toThrow(/IllegalArgumentException/);

    expect(() => create(ctx, 'PriorityQueue', i(0)))
      .toThrow(/IllegalArgumentException/);

    expect(() => create(ctx, 'StringBuilder', i(-1)))
      .toThrow(/NegativeArraySizeException/);

    expect(() => create(ctx, 'String', nil()))
      .toThrow(/NullPointerException/);

    expect(() => create(ctx, 'Scanner', i(1)))
      .toThrow(/Invalid arguments/);
  });

  it('copies collection constructor data without aliasing the container', () => {
    const ctx = context();
    const original = create(ctx, 'ArrayList');

    instance(ctx, original, 'add', i(3));
    instance(ctx, original, 'add', i(1));
    instance(ctx, original, 'add', i(3));

    const copied = create(ctx, 'LinkedList', original);
    const set = create(ctx, 'HashSet', original);

    expect(instance(ctx, copied, 'size').value).toBe(3);
    expect(instance(ctx, set, 'size').value).toBe(2);

    instance(ctx, original, 'clear');

    expect(instance(ctx, copied, 'size').value).toBe(3);
    expect(instance(ctx, set, 'size').value).toBe(2);
  });
});

describe('Batch 15.3 - Java String edge cases', () => {
  it('checks null arguments and substring boundaries', () => {
    const ctx = context();

    expect(() => stringCall(ctx, 'abc', 'contains', nil()))
      .toThrow(/NullPointerException/);

    expect(() => stringCall(ctx, 'abc', 'charAt', i(-1)))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(() => stringCall(ctx, 'abc', 'substring', i(-1)))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(() => stringCall(ctx, 'abc', 'substring', i(0), i(4)))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(stringCall(ctx, 'abc', 'substring', i(3)).value)
      .toBe('');
  });

  it('handles code points, negative offsets and equality', () => {
    const ctx = context();

    expect(stringCall(ctx, 'abc', 'lastIndexOf', i(-1)).value)
      .toBe(-1);

    expect(stringCall(ctx, 'abc', 'indexOf', i(0x110000)).value)
      .toBe(-1);

    expect(stringCall(ctx, 'abc', 'startsWith', s('a'), i(-1)).value)
      .toBe(false);

    expect(stringCall(ctx, 'abc', 'equals', i(1)).value)
      .toBe(false);

    expect(stringCall(ctx, 'abc', 'compareTo', s('ab')).value)
      .toBe(1);

    expect(stringCall(ctx, 'abc', 'compareTo', s('abc')).value)
      .toBe(0);
  });

  it('checks trim identity and split result boundaries', () => {
    const ctx = context();
    const original = s('abc');

    expect(callStringMethod(original, 'trim', [], ctx))
      .toBe(original);

    expect(stringCall(ctx, '', 'split', s(',')).array.length)
      .toBe(1);

    const result = stringCall(ctx, 'a,b,,', 'split', s(','));

    expect(result.array.length).toBe(2);
    expect(result.array.get(1).value).toBe('b');

    expect(() => stringCall(ctx, 'a.b', 'split', s('.')))
      .toThrow(/Unsupported regex/);
  });

  it('enforces repeat and replacement resource limits', () => {
    const ctx = context();

    expect(stringCall(ctx, 'abc', 'repeat', i(0)).value)
      .toBe('');

    expect(() => stringCall(ctx, 'abc', 'repeat', i(-1)))
      .toThrow(/negative repeat/);

    expect(() => stringCall(ctx, 'abc', 'repeat', i(6000)))
      .toThrow(/string length limit/);

    expect(() =>
      stringCall(ctx, 'a'.repeat(9000), 'replace', s('a'), s('bb'))
    ).toThrow(/string length limit/);

    expect(stringCall(ctx, 'ab', 'replace', s(''), s('-')).value)
      .toBe('-a-b-');
  });
});

describe('Batch 15.3 - StringBuilder resource safety', () => {
  it('rejects oversized append and insert without corrupting content', () => {
    const ctx = context();

    const builder = create(
      ctx, 'StringBuilder', s('a'.repeat(16000))
    );

    expect(() =>
      instance(ctx, builder, 'append', s('b'.repeat(1000)))
    ).toThrow(/string length limit/);

    expect(() =>
      instance(ctx, builder, 'insert', i(1), s('b'.repeat(1000)))
    ).toThrow(/string length limit/);

    expect(instance(ctx, builder, 'length').value).toBe(16000);
    expect(instance(ctx, builder, 'charAt', i(0)).value).toBe(97);
  });

  it('handles empty builders, capacity constructors and invalid ranges', () => {
    const ctx = context();
    const builder = create(ctx, 'StringBuilder', i(20));

    expect(instance(ctx, builder, 'length').value).toBe(0);

    instance(ctx, builder, 'insert', i(0), s('abc'));

    expect(instance(ctx, builder, 'substring', i(1)).value)
      .toBe('bc');

    expect(() => instance(ctx, builder, 'insert', i(-1), s('x')))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(() => instance(ctx, builder, 'substring', i(0), i(4)))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(() => instance(ctx, builder, 'setCharAt', i(-1),
      createPrimitive('char', 65)))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(() => instance(ctx, builder, 'deleteCharAt', i(-1)))
      .toThrow(/StringIndexOutOfBoundsException/);

    expect(instance(ctx, builder, 'toString').value).toBe('abc');
  });
});

describe('Batch 15.3 - Scanner boundaries and recovery', () => {
  it('parses grouped integers and Unicode decimal digits', () => {
    const ctx = context();

    const scanner = create(
      ctx, 'Scanner', s('1,234 \u0661\u0662 +42 -17')
    );

    expect(instance(ctx, scanner, 'nextInt').value).toBe(1234);
    expect(instance(ctx, scanner, 'nextInt').value).toBe(12);
    expect(instance(ctx, scanner, 'nextInt').value).toBe(42);
    expect(instance(ctx, scanner, 'nextInt').value).toBe(-17);
    expect(instance(ctx, scanner, 'hasNext').value).toBe(false);
  });

  it('preserves invalid tokens after numeric mismatch', () => {
    const ctx = context();
    const scanner = create(ctx, 'Scanner', s('128 invalid 5'));

    expect(instance(ctx, scanner, 'hasNextByte').value)
      .toBe(false);

    expect(() => instance(ctx, scanner, 'nextByte'))
      .toThrow(/InputMismatchException/);

    expect(instance(ctx, scanner, 'next').value).toBe('128');

    expect(() => instance(ctx, scanner, 'nextInt'))
      .toThrow(/InputMismatchException/);

    expect(instance(ctx, scanner, 'next').value).toBe('invalid');
    expect(instance(ctx, scanner, 'nextInt').value).toBe(5);

    expect(() => instance(ctx, scanner, 'nextInt'))
      .toThrow(/NoSuchElementException/);
  });

  it('handles CRLF, empty lines and scanner exhaustion', () => {
    const ctx = context();

    const scanner = create(
      ctx, 'Scanner', s('first\r\n\r\nlast')
    );

    expect(instance(ctx, scanner, 'nextLine').value).toBe('first');
    expect(instance(ctx, scanner, 'nextLine').value).toBe('');
    expect(instance(ctx, scanner, 'nextLine').value).toBe('last');

    expect(instance(ctx, scanner, 'hasNextLine').value)
      .toBe(false);

    expect(() => instance(ctx, scanner, 'nextLine'))
      .toThrow(/NoSuchElementException/);

    expect(() => instance(ctx, scanner, 'next'))
      .toThrow(/NoSuchElementException/);

    instance(ctx, scanner, 'close');
    instance(ctx, scanner, 'close');

    expect(() => instance(ctx, scanner, 'hasNext'))
      .toThrow(/IllegalStateException/);
  });
});

describe('Batch 15.3 - Empty and fixed collection boundaries', () => {
  it('distinguishes empty queue results from throwing operations', () => {
    const ctx = context();
    const deque = create(ctx, 'ArrayDeque');

    for (const method of ['peek', 'peekLast', 'poll', 'pollLast']) {
      expect(instance(ctx, deque, method).type).toBe('null');
    }

    for (const method of [
      'getFirst', 'getLast', 'remove',
      'removeFirst', 'removeLast', 'pop',
    ]) {
      expect(() => instance(ctx, deque, method))
        .toThrow(/NoSuchElementException/);
    }

    expect(() => instance(ctx, deque, 'offer', nil()))
      .toThrow(/NullPointerException/);

    const stack = create(ctx, 'Stack');

    expect(() => instance(ctx, stack, 'peek'))
      .toThrow(/EmptyStackException/);
  });

  it('checks list mutation bounds and missing elements', () => {
    const ctx = context();
    const list = create(ctx, 'ArrayList');

    instance(ctx, list, 'add', i(10));

    expect(() => instance(ctx, list, 'add', i(-1), i(20)))
      .toThrow(/IndexOutOfBoundsException/);

    expect(() => instance(ctx, list, 'get', i(1)))
      .toThrow(/IndexOutOfBoundsException/);

    expect(() => instance(ctx, list, 'set', i(-1), i(20)))
      .toThrow(/IndexOutOfBoundsException/);

    expect(() => instance(ctx, list, 'remove', i(1)))
      .toThrow(/IndexOutOfBoundsException/);

    expect(instance(ctx, list, 'contains', i(99)).value)
      .toBe(false);

    expect(instance(ctx, list, 'size').value).toBe(1);
    expect(formatJavaValue(list, ctx.budget)).toBe('[10]');
  });

  it('rejects structural mutation of fixed-size lists', () => {
    const ctx = context();

    const fixed = stat(ctx, 'Arrays', 'asList', i(1), i(2));

    expect(() => instance(ctx, fixed, 'add', i(3)))
      .toThrow(/UnsupportedOperationException/);

    expect(() => instance(ctx, fixed, 'remove', i(0)))
      .toThrow(/UnsupportedOperationException/);

    expect(() => instance(ctx, fixed, 'clear'))
      .toThrow(/UnsupportedOperationException/);

    instance(ctx, fixed, 'set', i(0), i(9));

    expect(formatJavaValue(fixed, ctx.budget)).toBe('[9, 2]');
  });

  it('checks empty collection extrema and invalid swaps', () => {
    const ctx = context();
    const list = stat(ctx, 'Collections', 'emptyList');

    instance(ctx, list, 'clear');

    expect(() => stat(ctx, 'Collections', 'min', list))
      .toThrow(/NoSuchElementException/);

    expect(() => stat(ctx, 'Collections', 'max', list))
      .toThrow(/NoSuchElementException/);

    expect(() => stat(ctx, 'Collections', 'swap', list, i(0), i(1)))
      .toThrow(/IndexOutOfBoundsException/);

    expect(collectionItems(list, ctx)).toEqual([]);
  });
});

describe('Batch 15.3 - Maps and live views', () => {
  it('preserves absent-key and null-value semantics', () => {
    const ctx = context();
    const map = create(ctx, 'HashMap');

    expect(instance(ctx, map, 'get', s('absent')).type)
      .toBe('null');

    expect(instance(ctx, map, 'remove', s('absent')).type)
      .toBe('null');

    instance(ctx, map, 'put', s('nullable'), nil());

    expect(instance(ctx, map, 'containsKey', s('nullable')).value)
      .toBe(true);

    expect(instance(ctx, map, 'getOrDefault', s('nullable'), i(9)).type)
      .toBe('null');

    expect(instance(ctx, map, 'putIfAbsent', s('nullable'), i(7)).type)
      .toBe('null');

    expect(unboxNumericOrValue(
      instance(ctx, map, 'get', s('nullable'))
    ).value).toBe(7);

    expect(instance(ctx, map, 'containsValue', i(99)).value)
      .toBe(false);
  });

  it('keeps key and value views synchronized with the backing map', () => {
    const ctx = context();
    const map = create(ctx, 'TreeMap');

    instance(ctx, map, 'put', s('b'), i(2));
    instance(ctx, map, 'put', s('a'), i(1));

    const keys = instance(ctx, map, 'keySet');
    const values = instance(ctx, map, 'values');

    expect(collectionItems(keys, ctx).map(x => x.value))
      .toEqual(['a', 'b']);

    expect(collectionItems(values, ctx).map(
      x => unboxNumericOrValue(x).value
    )).toEqual([1, 2]);

    expect(instance(ctx, values, 'remove', i(2)).value)
      .toBe(true);

    expect(instance(ctx, map, 'containsKey', s('b')).value)
      .toBe(false);

    expect(instance(ctx, keys, 'remove', s('missing')).value)
      .toBe(false);

    instance(ctx, keys, 'clear');

    expect(instance(ctx, map, 'isEmpty').value).toBe(true);
    expect(instance(ctx, values, 'isEmpty').value).toBe(true);
  });

  it('rejects empty sorted collection extrema', () => {
    const ctx = context();
    const map = create(ctx, 'TreeMap');
    const set = create(ctx, 'TreeSet');

    expect(() => instance(ctx, map, 'lastKey'))
      .toThrow(/NoSuchElementException/);

    expect(() => instance(ctx, set, 'last'))
      .toThrow(/NoSuchElementException/);
  });
});

describe('Batch 15.3 - Array library boundaries', () => {
  it('copies primitive arrays with padding and independent storage', () => {
    const ctx = context();

    const original = {
      type: 'Array',
      elementType: 'int',
      dimensions: 1,
      __objId: ctx.nextObjId(),
      array: createJavaArrayFromValues(
        'int', [i(3), i(7)], ctx.budget
      ),
    };

    const copy = stat(ctx, 'Arrays', 'copyOf', original, i(4));

    expect(copy.array.snapshot().values).toEqual([3, 7, 0, 0]);

    copy.array.set(0, i(99));

    expect(original.array.get(0).value).toBe(3);

    const range = stat(
      ctx, 'Arrays', 'copyOfRange', original, i(1), i(4)
    );

    expect(range.array.snapshot().values).toEqual([7, 0, 0]);
  });

  it('copies reference arrays with null padding', () => {
    const ctx = context();

    const original = {
      type: 'Array',
      elementType: 'String',
      dimensions: 1,
      __objId: ctx.nextObjId(),
      array: new JavaReferenceArray('String', 1, 2, ctx.budget),
    };

    original.array.set(0, s('hello'));
    original.array.set(1, s('world'));

    const copy = stat(ctx, 'Arrays', 'copyOf', original, i(3));

    expect(copy.array.get(0).value).toBe('hello');
    expect(copy.array.get(2).type).toBe('null');

    const range = stat(
      ctx, 'Arrays', 'copyOfRange', original, i(1), i(3)
    );

    expect(range.array.get(0).value).toBe('world');
    expect(range.array.get(1).type).toBe('null');
  });

  it('checks invalid array ranges and null arguments', () => {
    const ctx = context();

    const arr = {
      type: 'Array',
      elementType: 'int',
      dimensions: 1,
      array: createJavaArrayFromValues('int', [i(1)], ctx.budget),
    };

    expect(() => stat(ctx, 'Arrays', 'sort', arr, i(-1), i(1)))
      .toThrow(/ArrayIndexOutOfBoundsException/);

    expect(() => stat(ctx, 'Arrays', 'fill', arr, i(1), i(0), i(9)))
      .toThrow(/reversed range/);

    expect(() => stat(ctx, 'Arrays', 'copyOfRange', arr, i(2), i(3)))
      .toThrow(/ArrayIndexOutOfBoundsException/);

    expect(stat(ctx, 'Arrays', 'equals', nil(), nil()).value)
      .toBe(true);

    expect(() => stat(ctx, 'Arrays', 'asList', nil()))
      .toThrow(/NullPointerException/);
  });
});

describe('Batch 15.3 - Numeric library boundaries', () => {
  it('checks radix limits, signed bounds and wrapper conversion', () => {
    const ctx = context();

    expect(stat(ctx, 'Integer', 'parseInt', s('-2147483648')).value)
      .toBe(-2147483648);

    expect(() => stat(ctx, 'Integer', 'parseInt', s('2147483648')))
      .toThrow(/NumberFormatException/);

    expect(() => stat(ctx, 'Integer', 'parseInt', s('10'), i(1)))
      .toThrow(/NumberFormatException/);

    expect(() => stat(ctx, 'Integer', 'parseInt', s('10'), i(37)))
      .toThrow(/NumberFormatException/);

    expect(stat(ctx, 'Integer', 'toString', i(15), i(1)).value)
      .toBe('15');

    expect(stat(ctx, 'Integer', 'compare', i(7), i(7)).value)
      .toBe(0);

    expect(stat(ctx, 'Integer', 'compare', i(9), i(7)).value)
      .toBe(1);

    expect(stat(ctx, 'Integer', 'bitCount', i(-1)).value)
      .toBe(32);

    expect(unboxNumericOrValue(
      stat(ctx, 'Long', 'valueOf', l(42))
    ).value).toBe(42n);
  });

  it('checks floating special values and mathematical boundaries', () => {
    const ctx = context();

    expect(stat(ctx, 'Double', 'parseDouble', s('NaN')).value)
      .toBeNaN();

    expect(stat(ctx, 'Double', 'parseDouble', s('-Infinity')).value)
      .toBe(-Infinity);

    expect(stat(ctx, 'Double', 'isInfinite', d(NaN)).value)
      .toBe(false);

    expect(stat(ctx, 'Math', 'abs', l(8)).value).toBe(8n);
    expect(stat(ctx, 'Math', 'min', l(2), l(7)).value).toBe(2n);
    expect(stat(ctx, 'Math', 'min', l(7), l(2)).value).toBe(2n);
    expect(stat(ctx, 'Math', 'max', l(2), l(7)).value).toBe(7n);

    expect(() => stat(ctx, 'Math', 'abs', s('x')))
      .toThrow(/Invalid Math arguments/);
  });

  it('checks Unicode character classification and invalid arguments', () => {
    const ctx = context();

    expect(stat(ctx, 'Character', 'isDigit', i(0x0661)).value)
      .toBe(true);

    expect(stat(ctx, 'Character', 'isWhitespace', i(0x00a0)).value)
      .toBe(false);

    expect(stat(ctx, 'Character', 'isLetter', i(-1)).value)
      .toBe(false);

    expect(() => stat(ctx, 'Character', 'isLetter', d(1)))
      .toThrow(/Invalid Character argument/);

    expect(() => stat(ctx, 'Character', 'unknown', i(65)))
      .toThrow(/Unsupported Character method/);
  });
});

describe('Batch 15.3 - Formatting and type inference', () => {
  it('bounds recursive collection formatting and cleans traversal state', () => {
    const ctx = context();
    const map = create(ctx, 'HashMap');

    instance(ctx, map, 'put', s('self'), map);

    expect(formatJavaValue(map, ctx.budget))
      .toBe('{self=(this Map)}');

    const oversized = create(ctx, 'ArrayList');

    instance(ctx, oversized, 'add', s('a'.repeat(9000)));
    instance(ctx, oversized, 'add', s('b'.repeat(9000)));

    const seen = new Set();

    expect(() => formatJavaValue(oversized, ctx.budget, seen))
      .toThrow(/string length limit/);

    expect(seen.size).toBe(0);
  });

  it('rejects collection formatting beyond the traversal depth limit', () => {
    const ctx = context();
    const root = create(ctx, 'ArrayList');
    let tail = root;

    for (let n = 0; n < JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH; n++) {
      const next = create(ctx, 'ArrayList');
      instance(ctx, tail, 'add', next);
      tail = next;
    }

    const seen = new Set();

    expect(() => formatJavaValue(root, ctx.budget, seen))
      .toThrow(/Collection depth limit/);

    expect(seen.size).toBe(0);
  });

  it('validates standard library return types and signatures', () => {
    expect(libraryCallType('Math', 'round', ['double'], [], true))
      .toBe('long');

    expect(libraryCallType('Math', 'round', ['float'], [], true))
      .toBe('int');

    expect(libraryCallType('TreeMap', 'remove', ['String'],
      ['String', 'Integer'])).toBe('Integer');

    expect(libraryCallType('ArrayList', 'remove', ['int'],
      ['String'])).toBe('String');

    expect(libraryCallType('ArrayList', 'remove', ['String'],
      ['String'])).toBe('boolean');

    expect(libraryCallType('ArrayList', 'add', ['int', 'String']))
      .toBe('void');

    expect(libraryCallType('ArrayDeque', 'push', ['String']))
      .toBe('void');

    expect(() => libraryCallType('Object', 'unknown', []))
      .toThrow(/Unsupported Object method/);

    expect(() => libraryCallType('Math', 'pow', ['int'], [], true))
      .toThrow(/Invalid Math arguments/);
  });
});
