import { describe, it, expect } from 'vitest';

import {
  JavaResourceBudget,
  JavaResourceError,
  JAVA_RESOURCE_LIMITS,
} from '../execution/java/javaResourceBudget.js';

import {
  JavaArray,
  JavaArrayError,
  createJavaArrayFromValues,
} from '../execution/java/javaArray.js';

import {
  createPrimitive,
  JavaTypeError,
} from '../execution/java/javaTypeSystem.js';

const int = value =>
  createPrimitive('int', value);

describe('P08.22 Java Resource Accounting', () => {
  it('starts with an empty resource budget', () => {
    const budget = new JavaResourceBudget();

    expect(budget.snapshot().allocatedBytes).toBe(0);
    expect(budget.snapshot().callDepth).toBe(0);
  });

  it('tracks cumulative allocation', () => {
    const budget = new JavaResourceBudget();

    budget.reserve(100);
    budget.reserve(200);

    expect(budget.snapshot().allocatedBytes)
      .toBe(300);
  });

  it('allows allocation at the exact boundary', () => {
    const budget = new JavaResourceBudget();

    budget.reserve(
      JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES
    );

    expect(budget.snapshot().allocatedBytes)
      .toBe(JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES);
  });

  it('rejects allocations beyond the budget', () => {
    const budget = new JavaResourceBudget();

    budget.reserve(
      JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES
    );

    expect(() => budget.reserve(1))
      .toThrow(JavaResourceError);
  });

  it('does not modify accounting after rejection', () => {
    const budget = new JavaResourceBudget();

    budget.reserve(100);

    expect(() => budget.reserve(
      JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES
    )).toThrow(JavaResourceError);

    expect(budget.snapshot().allocatedBytes)
      .toBe(100);
  });

  it.each([-1, NaN, Infinity, 1.5])(
    'rejects invalid allocation size %s',
    size => {
      const budget = new JavaResourceBudget();

      expect(() => budget.reserve(size))
        .toThrow(JavaResourceError);
    }
  );

  it('accounts for array storage', () => {
    const budget = new JavaResourceBudget();

    budget.reserveArray(10);

    expect(budget.snapshot().allocatedBytes)
      .toBe(384);
  });

  it('rejects oversized arrays', () => {
    const budget = new JavaResourceBudget();

    expect(() => budget.reserveArray(
      JAVA_RESOURCE_LIMITS.MAX_ARRAY_ELEMENTS + 1
    )).toThrow(/element limit/);
  });

  it('rejects negative array lengths', () => {
    const budget = new JavaResourceBudget();

    expect(() => budget.reserveArray(-1))
      .toThrow(/NegativeArraySizeException/);
  });

  it('tracks string allocations', () => {
    const budget = new JavaResourceBudget();

    budget.reserveString(10);

    expect(budget.snapshot().allocatedBytes)
      .toBe(84);
  });

  it('rejects oversized strings', () => {
    const budget = new JavaResourceBudget();

    expect(() => budget.reserveString(
      JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH + 1
    )).toThrow(/string length limit/);
  });

  it('tracks recursive call depth', () => {
    const budget = new JavaResourceBudget();

    budget.enterCall();
    budget.enterCall();
    budget.leaveCall();

    expect(budget.snapshot().callDepth).toBe(1);
    expect(budget.snapshot().peakCallDepth).toBe(2);
  });

  it('enforces maximum recursion depth', () => {
    const budget = new JavaResourceBudget();

    for (
      let i = 0;
      i < JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH;
      i++
    ) {
      budget.enterCall();
    }

    expect(() => budget.enterCall())
      .toThrow(/recursion depth limit/);
  });

  it('rejects call-stack underflow', () => {
    const budget = new JavaResourceBudget();

    expect(() => budget.leaveCall())
      .toThrow(/call-stack state/);
  });
});

describe('P08.22 Typed Java Arrays', () => {
  it('creates fixed-length arrays', () => {
    const array = new JavaArray(
      'int', 3, new JavaResourceBudget()
    );

    expect(array.length).toBe(3);
    expect(array.elementType).toBe('int');
  });

  it('initializes integer elements to zero', () => {
    const array = new JavaArray(
      'int', 3, new JavaResourceBudget()
    );

    expect(array.snapshot().values)
      .toEqual([0, 0, 0]);
  });

  it('initializes boolean elements to false', () => {
    const array = new JavaArray(
      'boolean', 2, new JavaResourceBudget()
    );

    expect(array.snapshot().values)
      .toEqual([false, false]);
  });

  it('initializes long elements to zero', () => {
    const array = new JavaArray(
      'long', 2, new JavaResourceBudget()
    );

    expect(array.get(0).value).toBe(0n);
  });

  it('supports indexed reads and writes', () => {
    const array = new JavaArray(
      'int', 3, new JavaResourceBudget()
    );

    array.set(1, int(42));

    expect(array.get(1).value).toBe(42);
  });

  it('allows valid primitive widening', () => {
    const array = new JavaArray(
      'long', 1, new JavaResourceBudget()
    );

    array.set(0, int(5));

    expect(array.get(0).value).toBe(5n);
  });

  it('rejects incompatible element assignments', () => {
    const array = new JavaArray(
      'int', 1, new JavaResourceBudget()
    );

    expect(() => array.set(
      0, createPrimitive('double', 2.5)
    )).toThrow(JavaTypeError);
  });

  it.each([-1, 3, 1.5, NaN])(
    'rejects invalid index %s',
    index => {
      const array = new JavaArray(
        'int', 3, new JavaResourceBudget()
      );

      expect(() => array.get(index))
        .toThrow(JavaArrayError);

      expect(() => array.set(index, int(1)))
        .toThrow(JavaArrayError);
    }
  );

  it('supports zero-length arrays', () => {
    const array = new JavaArray(
      'int', 0, new JavaResourceBudget()
    );

    expect(array.length).toBe(0);
    expect(() => array.get(0))
      .toThrow(JavaArrayError);
  });

  it('creates arrays from typed values', () => {
    const array = createJavaArrayFromValues(
      'int',
      [int(1), int(2), int(3)],
      new JavaResourceBudget()
    );

    expect(array.snapshot().values)
      .toEqual([1, 2, 3]);
  });

  it('bounds diagnostic snapshots', () => {
    const array = new JavaArray(
      'int', 1000, new JavaResourceBudget()
    );

    const snapshot = array.snapshot();

    expect(snapshot.values).toHaveLength(256);
    expect(snapshot.truncated).toBe(true);
    expect(snapshot.length).toBe(1000);
  });

  it('serializes long snapshots safely', () => {
    const array = new JavaArray(
      'long', 1, new JavaResourceBudget()
    );

    array.set(
      0,
      createPrimitive('long', 9007199254740993n)
    );

    expect(array.snapshot().values)
      .toEqual(['9007199254740993']);

    expect(() => JSON.stringify(array.snapshot()))
      .not.toThrow();
  });

  it('rejects unsupported element types', () => {
    expect(() => new JavaArray(
      'Object', 1, new JavaResourceBudget()
    )).toThrow(JavaTypeError);
  });

  it('uses a shared cumulative allocation budget', () => {
    const budget = new JavaResourceBudget();

    new JavaArray('int', 10, budget);
    new JavaArray('int', 10, budget);

    expect(budget.snapshot().allocatedBytes)
      .toBe(768);
  });

  it('rejects allocation before creating array storage', () => {
    const budget = new JavaResourceBudget();

    budget.reserve(
      JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES
    );

    expect(() => new JavaArray(
      'int', 1, budget
    )).toThrow(/allocation budget/);
  });

  it('does not allow array length mutation', () => {
    const array = new JavaArray(
      'int', 3, new JavaResourceBudget()
    );

    expect(() => {
      array.length = 100;
    }).toThrow();

    expect(array.length).toBe(3);
  });
});