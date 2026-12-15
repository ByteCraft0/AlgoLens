import { describe, it, expect } from 'vitest';
import { executeEducationalJava } from '../execution/java/javaInterpreter.js';
import { castPrimitive, bitwiseBinary, formatJavaFloat, createPrimitive } from '../execution/java/javaTypeSystem.js';
import { formatJavaValue } from '../execution/java/javaStdLib.js';
import { JavaResourceBudget } from '../execution/java/javaResourceBudget.js';

describe('P08.25 Java Subsystem Branch Closure', () => {
  it('covers castPrimitive, bitwiseBinary, and formatJavaFloat branches in javaTypeSystem', () => {
    expect(castPrimitive(createPrimitive('double', NaN), 'long').value).toBe(0n);
    expect(castPrimitive(createPrimitive('double', 1e30), 'long').value).toBe(9223372036854775807n);
    expect(castPrimitive(createPrimitive('double', -1e30), 'long').value).toBe(-9223372036854775808n);
    expect(castPrimitive(createPrimitive('double', 42.9), 'long').value).toBe(42n);
    expect(castPrimitive(createPrimitive('int', 5), 'long').value).toBe(5n);
    expect(castPrimitive(createPrimitive('int', 5), 'double').value).toBe(5);
    expect(castPrimitive(createPrimitive('long', 0x1_0000_0005n), 'int').value).toBe(5);
    expect(castPrimitive(createPrimitive('double', NaN), 'int').value).toBe(0);
    expect(castPrimitive(createPrimitive('double', 1e20), 'int').value).toBe(2147483647);
    expect(castPrimitive(createPrimitive('double', -1e20), 'int').value).toBe(-2147483648);
    expect(castPrimitive(createPrimitive('double', -3.9), 'int').value).toBe(-3);
    expect(() => castPrimitive(createPrimitive('boolean', true), 'int')).toThrow();
    expect(() => castPrimitive(createPrimitive('int', 1), 'String')).toThrow();

    expect(bitwiseBinary('&', createPrimitive('boolean', true), createPrimitive('boolean', false)).value).toBe(false);
    expect(bitwiseBinary('|', createPrimitive('boolean', true), createPrimitive('boolean', false)).value).toBe(true);
    expect(bitwiseBinary('^', createPrimitive('boolean', true), createPrimitive('boolean', false)).value).toBe(true);
    expect(() => bitwiseBinary('&', createPrimitive('double', 1), createPrimitive('int', 1))).toThrow();
    expect(bitwiseBinary('<<', createPrimitive('long', 1n), createPrimitive('int', 40)).value).toBe(1n << 40n);
    expect(bitwiseBinary('>>', createPrimitive('long', -16n), createPrimitive('int', 2)).value).toBe(-4n);
    expect(bitwiseBinary('>>>', createPrimitive('long', -1n), createPrimitive('int', 60)).value).toBe(15n);
    expect(bitwiseBinary('>>', createPrimitive('int', -16), createPrimitive('int', 2)).value).toBe(-4);
    expect(bitwiseBinary('>>>', createPrimitive('int', -1), createPrimitive('int', 28)).value).toBe(15);
    expect(bitwiseBinary('&', createPrimitive('long', 6n), createPrimitive('int', 3)).value).toBe(2n);
    expect(bitwiseBinary('|', createPrimitive('long', 4n), createPrimitive('int', 2)).value).toBe(6n);
    expect(bitwiseBinary('^', createPrimitive('long', 6n), createPrimitive('int', 3)).value).toBe(5n);
    expect(() => bitwiseBinary('~', createPrimitive('int', 1), createPrimitive('int', 1))).toThrow();

    expect(formatJavaFloat(NaN)).toBe('NaN');
    expect(formatJavaFloat(Infinity)).toBe('Infinity');
    expect(formatJavaFloat(-Infinity)).toBe('-Infinity');
    expect(formatJavaFloat(-0)).toBe('-0.0');
    expect(formatJavaFloat(0)).toBe('0.0');
    expect(formatJavaFloat(1e9)).toMatch(/E/);
    expect(formatJavaFloat(1e-5)).toMatch(/E-/);
  });

  it('covers Set/Map formatting, recursion guards, and collections exceptions in javaStdLib', () => {
    const budget = new JavaResourceBudget();
    const selfSet = { type: 'Object', className: 'HashSet', internal: { map: new Map(), ordered: false } };
    selfSet.internal.map.set('self', selfSet);
    expect(formatJavaValue(selfSet, budget)).toBe('[(this Collection)]');

    const selfMap = { type: 'Object', className: 'HashMap', internal: { map: new Map(), ordered: false } };
    selfMap.internal.map.set('k', { key: { type: 'String', value: 'k' }, value: selfMap });
    expect(formatJavaValue(selfMap, budget)).toBe('{k=(this Map)}');
    expect(formatJavaValue({ type: 'Object', className: 'Custom', __objId: 12 }, budget)).toBe('Custom@12');

    const res = executeEducationalJava({
      source: `
        import java.util.*;
        public class Main {
          public static void main(String[] args) {
            TreeSet<Integer> ts = new TreeSet<>();
            ts.add(3); ts.add(1); ts.add(2);
            System.out.println("" + ts + ":" + ts.contains(2) + ":" + ts.remove(1) + ":" + ts.size());

            TreeMap<String, Integer> tm = new TreeMap<>();
            tm.put("b", 2); tm.put("a", 1);
            System.out.println("" + tm + ":" + tm.remove("a"));

            Stack<Integer> st = new Stack<>();
            st.push(10); st.push(20);
            System.out.println(st.peek() + ":" + st.pop() + ":" + st.empty());
            st.pop();
            try { st.pop(); } catch (EmptyStackException e) { System.out.println("ESE"); }

            LinkedList<String> ll = new LinkedList<>();
            ll.add("x"); ll.addFirst("y"); ll.addLast("z");
            System.out.println(ll.removeFirst() + ":" + ll.removeLast() + ":" + ll.get(0));
          }
        }
      `,
    });
    expect(res.ok).toBe(true);
    expect(res.stdout).toBe('[1, 2, 3]:true:true:2\n{a=1, b=2}:1\n20:20:false\nESE\ny:z:x\n');
  });
});
