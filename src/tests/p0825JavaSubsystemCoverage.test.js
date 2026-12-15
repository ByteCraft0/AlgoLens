import { describe, it, expect } from 'vitest';
import { executeEducationalJava } from '../execution/java/javaInterpreter.js';
import {
  boxPrimitiveIfNeeded,
  javaValuesEqual,
  javaCompareValues,
  javaValueKey,
  formatJavaValue,
} from '../execution/java/javaStdLib.js';
import { createPrimitive, defaultPrimitiveValue, parseNumericLiteral } from '../execution/java/javaTypeSystem.js';
import { JavaArray, JavaReferenceArray, createJavaArrayFromValues } from '../execution/java/javaArray.js';
import { JavaResourceBudget } from '../execution/java/javaResourceBudget.js';
import { completions } from '../execution/java/javaFlow.js';

describe('P08.25 Educational Java Subsystem Coverage', () => {
  it('exercises boxPrimitiveIfNeeded, javaValuesEqual, javaCompareValues, javaValueKey, and formatJavaValue', () => {
    const budget = new JavaResourceBudget();
    expect(boxPrimitiveIfNeeded(null, budget).type).toBe('null');
    expect(boxPrimitiveIfNeeded({ type: 'String', value: 'x' }, budget).value).toBe('x');

    const b1 = boxPrimitiveIfNeeded(createPrimitive('int', 42), budget);
    const b2 = boxPrimitiveIfNeeded(createPrimitive('int', 42), budget);
    expect(b1).toBe(b2); // cached -128..127
    const bBig = boxPrimitiveIfNeeded(createPrimitive('int', 1000), budget);
    expect(bBig.boxedValue.value).toBe(1000);

    expect(javaValuesEqual(null, { type: 'null' })).toBe(false);
    expect(javaValuesEqual({ type: 'null' }, { type: 'null' })).toBe(true);
    expect(javaValuesEqual({ type: 'null' }, { type: 'int', value: 1 })).toBe(false);
    expect(javaValuesEqual({ type: 'String', value: 'a' }, { type: 'String', value: 'a' })).toBe(true);
    expect(javaValuesEqual(createPrimitive('boolean', true), createPrimitive('boolean', false))).toBe(false);
    expect(javaValuesEqual(createPrimitive('int', 5), createPrimitive('int', 5))).toBe(true);

    expect(() => javaCompareValues({ type: 'null' }, createPrimitive('int', 1))).toThrow(/NullPointerException/);
    expect(() => javaCompareValues(createPrimitive('int', 1), createPrimitive('long', 1n))).toThrow(/ClassCastException/);
    expect(() => javaCompareValues(createPrimitive('boolean', true), { type: 'String', value: 'a' })).toThrow(/Cannot compare/);
    expect(javaCompareValues({ type: 'String', value: 'a' }, { type: 'String', value: 'b' })).toBe(-1);
    expect(javaCompareValues(createPrimitive('long', 2n), createPrimitive('long', 1n))).toBe(1);
    expect(javaCompareValues(createPrimitive('double', NaN), createPrimitive('double', 1))).toBe(1);
    expect(javaCompareValues(createPrimitive('double', 1), createPrimitive('double', NaN))).toBe(-1);
    expect(javaCompareValues(createPrimitive('double', -0), createPrimitive('double', 0))).toBe(-1);
    expect(javaCompareValues(createPrimitive('boolean', true), createPrimitive('boolean', false))).toBe(1);

    expect(javaValueKey({ type: 'null' })).toBe('null');
    expect(javaValueKey(createPrimitive('double', -0))).toBe('double:-0');
    expect(javaValueKey(createPrimitive('boolean', true))).toBe('B:true');
    expect(javaValueKey({ type: 'Object', __objId: 7 })).toBe('O:7');
    expect(javaValueKey({ type: 'Array', __objId: 9 })).toBe('A:9');
    expect(() => javaValueKey({ type: 'Object' })).toThrow(/Object missing identity/);

    const selfList = { type: 'Object', className: 'ArrayList', internal: { items: [] } };
    selfList.internal.items.push(selfList);
    expect(formatJavaValue(selfList, budget)).toBe('[(this Collection)]');
    expect(formatJavaValue({ type: 'Array', elementType: 'int', __objId: 3 }, budget)).toBe('int[]@3');
    expect(formatJavaValue(createPrimitive('char', 65), budget)).toBe('A');
  });

  it('exercises javaTypeSystem, javaArray, and javaFlow edge cases', () => {
    expect(() => createPrimitive('String', 'x')).toThrow(/Unsupported primitive/);
    expect(() => createPrimitive('boolean', 1)).toThrow(/Expected boolean/);
    expect(() => createPrimitive('long', 1)).toThrow(/BigInt/);
    expect(() => createPrimitive('int', '1')).toThrow(/Expected numeric/);
    expect(() => createPrimitive('int', 1.5)).toThrow(/integral/);
    expect(defaultPrimitiveValue('boolean').value).toBe(false);
    expect(defaultPrimitiveValue('long').value).toBe(0n);

    expect(parseNumericLiteral('0x7F_FF').value).toBe(0x7fff);
    expect(parseNumericLiteral('0b1010_0101').value).toBe(0b10100101);
    expect(parseNumericLiteral('1_000_000L').type).toBe('long');
    expect(() => parseNumericLiteral('')).toThrow();
    expect(() => parseNumericLiteral('0x1_0000_0000')).toThrow(/bit width/);

    const budget = new JavaResourceBudget();
    expect(() => new JavaArray('String', 1, budget)).toThrow(/Unsupported array element/);
    expect(() => new JavaArray('int', 1, null)).toThrow(/requires a resource budget/);
    const arr = createJavaArrayFromValues('int', [createPrimitive('int', 10)], budget);
    expect(() => arr.snapshot(-1)).toThrow(/Invalid snapshot limit/);
    expect(() => arr.get(5)).toThrow(/ArrayIndexOutOfBoundsException/);
    expect(() => createJavaArrayFromValues('int', 'bad', budget)).toThrow(/Invalid Java array initializer/);

    const refArr = new JavaReferenceArray('String', 1, 2, budget);
    expect(refArr.length).toBe(2);

    // javaFlow switch + do-while + try/finally
    expect(completions({
      type: 'SwitchStatement',
      cases: [
        { test: { type: 'Literal', value: '1' }, consequent: [{ type: 'ReturnStatement' }] },
        { test: null, consequent: [{ type: 'ReturnStatement' }] },
      ],
    }).has('next')).toBe(false);
    expect(completions({
      type: 'DoWhileStatement',
      test: { type: 'Literal', value: 'true' },
      body: { type: 'BlockStatement', body: [{ type: 'BreakStatement' }] },
    }).has('next')).toBe(true);
    expect(completions({
      type: 'TryStatement',
      block: { type: 'BlockStatement', body: [] },
      handlers: [],
      finalizer: { type: 'BlockStatement', body: [{ type: 'ReturnStatement' }] },
    }).has('return')).toBe(true);
  });

  it('exercises comprehensive Java stdlib, collections, StringBuilder, Math, Character, and Scanner error paths', () => {
    const res = executeEducationalJava({
      stdin: 'one\ntwo three',
      source: `
        import java.util.*;
        public class Main {
          public static void main(String[] args) {
            String s = "  Hello, World!  ";
            System.out.println(s.trim().toLowerCase() + "|" + s.trim().toUpperCase());
            System.out.println(s.contains("World") + ":" + s.trim().startsWith("He") + ":" + s.trim().endsWith("!"));
            System.out.println("aba".replace('a', 'x') + ":" + "a,b,c".split(",").length + ":" + "abc".toCharArray().length);
            System.out.println("abc".equalsIgnoreCase("ABC") + ":" + "   ".isBlank() + ":" + "abc".indexOf("b", 0) + ":" + "ababa".lastIndexOf("a", 3));
            System.out.println(String.valueOf(123) + ":" + String.join("-", "a", "b"));

            StringBuilder sb = new StringBuilder("hello");
            sb.insert(5, "!");
            sb.setCharAt(0, 'H');
            sb.deleteCharAt(5);
            sb.reverse();
            System.out.println(sb.toString() + ":" + sb.substring(0, 2));

            ArrayList<Integer> list = new ArrayList<>();
            list.add(3); list.add(1); list.add(2);
            list.set(0, 4);
            Collections.sort(list);
            Collections.swap(list, 0, 2);
            Collections.reverse(list);
            System.out.println(list.contains(2) + ":" + list.toArray().length + ":" + Collections.min(list) + ":" + Collections.max(list));

            int[] nums = {5, 2, 8, 1};
            Arrays.sort(nums);
            int[] sub = Arrays.copyOfRange(nums, 1, 3);
            int[] filled = new int[3];
            Arrays.fill(filled, 7);
            System.out.println(Arrays.binarySearch(nums, 5) + ":" + Arrays.toString(sub) + ":" + Arrays.equals(filled, new int[]{7,7,7}));

            HashMap<String, Integer> map = new HashMap<>();
            map.put("k", 1);
            map.putIfAbsent("k", 9);
            System.out.println(map.getOrDefault("missing", 42) + ":" + map.keySet().size() + ":" + map.values().size());
            map.clear();
            System.out.println(map.isEmpty());

            System.out.println(Math.abs(-5) + ":" + Math.min(3, 7) + ":" + Math.max(3L, 7L) + ":" + (int)Math.pow(2, 3) + ":" + (int)Math.sqrt(16) + ":" + Math.round(2.6));
            System.out.println(Integer.parseInt("ff", 16) + ":" + Long.parseLong("101", 2) + ":" + Integer.bitCount(7) + ":" + Double.parseDouble("3.25"));
            System.out.println(Character.isLetter('A') + ":" + Character.isDigit('9'));

            Scanner sc = new Scanner(System.in);
            System.out.println(sc.hasNextLine() + ":" + sc.nextLine() + ":" + sc.next());
            sc.close();
            try { sc.next(); } catch (IllegalStateException e) { System.out.println("closed"); }
          }
        }
      `,
    });
    expect(res.ok).toBe(true);
    expect(res.stdout).toContain('hello, world!|HELLO, WORLD!');
    expect(res.stdout).toContain('closed');
  });

  it('exercises Java parser/interpreter literals, loops, casts, and printf error paths', () => {
    const okRes = executeEducationalJava({
      source: `
        public class Main {
          public static void main(String[] args) {
            int hex = 0x10_0;
            int bin = 0b1010;
            double sci = 1.5e2;
            float flt = 2.5f;
            char ch = 'A';
            char nl = '\\n';
            int sum = 0;
            for (int x : new int[]{1, 2, 3}) {
              if (x == 2) continue;
              sum += x;
            }
            int i = 0;
            do { i++; } while (i < 2);
            switch (bin) {
              case 10: sum += 10; break;
              default: sum += 100;
            }
            System.out.println(hex + ":" + bin + ":" + (int)sci + ":" + flt + ":" + ch + ":" + sum + ":" + i);
          }
        }
      `,
    });
    expect(okRes.ok).toBe(true);
    expect(okRes.stdout).toBe('256:10:150:2.5:A:14:2\n');

    // printf error paths
    expect(executeEducationalJava({
      source: 'public class Main { public static void main(String[] a){ System.out.printf("%q", 1); } }',
    }).ok).toBe(false);
    expect(executeEducationalJava({
      source: 'public class Main { public static void main(String[] a){ System.out.printf("%d"); } }',
    }).ok).toBe(false);
    expect(executeEducationalJava({
      source: 'public class Main { public static void main(String[] a){ System.out.printf("%10n"); } }',
    }).ok).toBe(false);
  });
});
