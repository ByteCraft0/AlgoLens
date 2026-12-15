import { describe, it, expect } from 'vitest';

import {
  executeEducationalJava,
} from '../execution/java/javaInterpreter.js';

function run(body) {
  return executeEducationalJava({
    source: `
public class Main {
  public static void main(String[] args) {
    ${body}
  }
}
`,
  });
}

describe('Batch 4 - Java array assignment conversion', () => {
  it.each([
    [
      'byte literals',
      `
        byte[] a = {0, 1, 127};
        System.out.println(a[2]);
      `,
      '127',
    ],
    [
      'negative byte constants',
      `
        byte[] a = {-128, -5};
        System.out.println(a[0]);
        System.out.println(a[1]);
      `,
      '-128\n-5',
    ],
    [
      'byte arithmetic constants',
      `
        byte[] a = {2 + 3, 10 * 2};
        System.out.println(a[0] + a[1]);
      `,
      '25',
    ],
    [
      'short arithmetic constants',
      `
        short[] a = {-32768, 100 * 2};
        System.out.println(a[0]);
        System.out.println(a[1]);
      `,
      '-32768\n200',
    ],
    [
      'char arithmetic constants',
      `
        char[] a = {65 + 1, 67};
        System.out.println(a[0]);
        System.out.println(a[1]);
      `,
      'B\nC',
    ],
    [
      'explicit narrowing casts',
      `
        byte[] a = {(byte) 128, (byte) 255};
        System.out.println(a[0]);
        System.out.println(a[1]);
      `,
      '-128\n-1',
    ],
    [
      'final constant variable',
      `
        final int n = 12;
        byte[] a = {n};
        System.out.println(a[0]);
      `,
      '12',
    ],
    [
      'nested primitive arrays',
      `
        byte[][] a = {
          {2 + 3, -8},
          {127, -128}
        };
        System.out.println(a[0][0]);
        System.out.println(a[1][1]);
      `,
      '5\n-128',
    ],
    [
      'explicit array creation',
      `
        byte[] a = new byte[]{5 + 6, -7};
        System.out.println(a[0]);
        System.out.println(a[1]);
      `,
      '11\n-7',
    ],
    [
      'ordinary widening conversion',
      `
        long[] a = {1, 2 + 3, 42L};
        System.out.println(a[0] + a[1] + a[2]);
      `,
      '48',
    ],
  ])('executes valid Java: %s', (_, body, expected) => {
    const result = run(body);

    expect(result.error).toBeNull();
    expect(result.ok).toBe(true);
    expect(result.stdout.trim()).toBe(expected);
  });

  it.each([
    ['byte upper overflow', 'byte[] a = {128};'],
    ['byte lower overflow', 'byte[] a = {-129};'],
    ['byte expression overflow', 'byte[] a = {100 + 50};'],
    ['short upper overflow', 'short[] a = {32768};'],
    ['short lower overflow', 'short[] a = {-32769};'],
    ['negative char', 'char[] a = {-1};'],
    ['char overflow', 'char[] a = {65536};'],
    [
      'nonconstant narrowing',
      'int n = 12; byte[] a = {n};',
    ],
    [
      'incompatible boolean',
      'byte[] a = {true};',
    ],
    [
      'incompatible floating point',
      'byte[] a = {1.5};',
    ],
    [
      'incompatible long',
      'byte[] a = {1L};',
    ],
  ])('rejects invalid Java: %s', (_, body) => {
    const result = run(body);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(
      /convert|narrow|incompatible/i
    );
    expect(result.exitCode).not.toBe(0);
  });
});