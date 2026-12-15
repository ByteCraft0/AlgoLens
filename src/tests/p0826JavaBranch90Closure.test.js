import { describe, it, expect } from 'vitest';
import { executeEducationalJava } from '../execution/java/javaInterpreter.js';
import { formatPrintf } from '../execution/java/javaFormat.js';
import { JavaResourceBudget } from '../execution/java/javaResourceBudget.js';
import { completions } from '../execution/java/javaFlow.js';
import { parseJava } from '../execution/java/javaParser.js';
import { callStdLibStaticMethod, callStdLibInstanceMethod } from '../execution/java/javaStdLib.js';

function runJava(source, stdin = '', opts = {}) {
  return executeEducationalJava({
    source,
    stdin,
    timeoutMs: opts.timeoutMs ?? 2000,
    maxInstructions: opts.maxInstructions ?? 200000,
    maxOutputChars: opts.maxOutputChars ?? 16384,
  });
}

describe('Batch 12: Java StdLib, Interpreter, Parser, Format, and Flow branch closure', () => {
  it('covers String, StringBuilder, Character, Integer, Long, Double, Objects, and Math APIs + boundary exceptions', () => {
    const res = runJava(`
      import java.util.*;
      public class Main {
        public static void main(String[] args) {
          String s = "  Hello Java World  ";
          System.out.println(s.isEmpty() + ":" + "   \\t".isBlank() + ":" + "".isEmpty());
          System.out.println(s.trim().charAt(0) + ":" + s.trim().substring(6) + ":" + s.trim().substring(0, 5));
          System.out.println(s.indexOf(74) + ":" + s.indexOf('o', 5) + ":" + s.indexOf(-1));
          System.out.println(s.lastIndexOf(111) + ":" + s.lastIndexOf("o", -1) + ":" + s.lastIndexOf("o", 15));
          System.out.println(s.trim().startsWith("Hello", 0) + ":" + s.trim().startsWith("Hello", 99) + ":" + s.trim().endsWith("World"));
          System.out.println("Ab".equalsIgnoreCase("aB") + ":" + "Ab".equalsIgnoreCase(null) + ":" + "Ab".equals(null));
          System.out.println("a".compareTo("b") + ":" + "abc".replace('a', 'z') + ":" + "hi".repeat(2));
          System.out.println(Arrays.toString("ab".toCharArray()) + ":" + Arrays.toString("a-b".split("-")));
          System.out.println(s.trim().toString().toLowerCase() + ":" + "ab".toUpperCase());

          StringBuilder sb = new StringBuilder("abc");
          sb.append(12).append(true).insert(1, "XYZ").setCharAt(0, 'Q');
          sb.deleteCharAt(2).reverse();
          System.out.println(sb.toString() + ":" + sb.length() + ":" + sb.charAt(0) + ":" + sb.substring(1, 3));

          System.out.println(Integer.parseInt("ff", 16) + ":" + Integer.toString(255, 16) + ":" + Integer.valueOf("7") + ":" + Integer.compare(1, 2) + ":" + Integer.bitCount(7));
          System.out.println(Long.parseLong("100", 2) + ":" + Long.toString(10L, 2) + ":" + Long.valueOf("9"));
          System.out.println(Double.parseDouble("3.5") + ":" + Double.isNaN(0.0/0.0) + ":" + Double.isInfinite(1.0/0.0) + ":" + Double.toString(2.5));
          System.out.println(Character.isDigit('5') + ":" + Character.isLetter('A') + ":" + Character.isLetterOrDigit('9') + ":" + Character.isWhitespace(' '));
          System.out.println(Character.toLowerCase('G') + ":" + Character.toLowerCase(71) + ":" + Character.toUpperCase('g') + ":" + Character.toUpperCase(103));
          System.out.println(String.valueOf(42) + ":" + String.join("-", "a", "b", "c"));
          System.out.println(Objects.equals("a", "a") + ":" + Objects.isNull(null) + ":" + Objects.nonNull("x"));

          System.out.println(Math.abs(-5) + ":" + Math.abs(-5L) + ":" + Math.max(1L, 3L) + ":" + Math.min(2, 4));
          System.out.println(Math.pow(2, 3) + ":" + Math.sqrt(9) + ":" + Math.cbrt(27) + ":" + Math.floor(2.9) + ":" + Math.ceil(2.1));
          System.out.println(Math.round(2.6) + ":" + Math.round(2.6f) + ":" + Math.round(Math.exp(0)) + ":" + Math.round(Math.log(1)) + ":" + Math.round(Math.log10(100)));
          System.out.println((Math.sin(0) == 0.0) + ":" + (Math.cos(0) == 1.0) + ":" + (Math.tan(0) == 0.0));
          System.out.println((Integer.MAX_VALUE > Integer.MIN_VALUE) + ":" + (Long.MAX_VALUE > Long.MIN_VALUE) + ":" + (Math.PI > Math.E));

          Integer bi = Integer.valueOf(10);
          System.out.println(bi.intValue() + ":" + bi.longValue() + ":" + bi.doubleValue() + ":" + bi.equals(Integer.valueOf(10)) + ":" + bi.compareTo(Integer.valueOf(20)) + ":" + bi.toString());

          try { "x".charAt(5); } catch (StringIndexOutOfBoundsException e) { System.out.println("s-oob"); }
          try { "x".substring(2, 1); } catch (StringIndexOutOfBoundsException e) { System.out.println("sub-oob"); }
          try { sb.insert(99, "a"); } catch (StringIndexOutOfBoundsException e) { System.out.println("sb-ins-oob"); }
          try { sb.charAt(-1); } catch (StringIndexOutOfBoundsException e) { System.out.println("sb-ch-oob"); }
          try { sb.setCharAt(99, 'a'); } catch (StringIndexOutOfBoundsException e) { System.out.println("sb-set-oob"); }
          try { sb.deleteCharAt(99); } catch (StringIndexOutOfBoundsException e) { System.out.println("sb-del-oob"); }
          try { sb.substring(4, 1); } catch (StringIndexOutOfBoundsException e) { System.out.println("sb-sub-oob"); }
          try { Integer.parseInt("xyz", 10); } catch (NumberFormatException e) { System.out.println("int-nfe"); }
          try { Long.parseLong("xyz", 10); } catch (NumberFormatException e) { System.out.println("long-nfe"); }
          try { Double.parseDouble("xyz"); } catch (NumberFormatException e) { System.out.println("dbl-nfe"); }
        }
      }
    `);
    expect(res.error).toBeNull();
    expect(res.ok).toBe(true);
    expect(res.stdout).toContain('false:true:true');
    expect(res.stdout).toContain('s-oob');
    expect(res.stdout).toContain('sb-sub-oob');
    expect(res.stdout).toContain('dbl-nfe');
  });

  it('covers Collections, Lists, Stacks, Deques, PriorityQueues, Maps, Sets, and Arrays methods + exceptions', () => {
    const res = runJava(`
      import java.util.*;
      public class Main {
        public static void main(String[] args) {
          ArrayList<Integer> singleList = new ArrayList<>(Arrays.asList(3, 1, 2));
          Collections.sort(singleList);
          Collections.reverse(singleList);
          Collections.swap(singleList, 0, 2);
          System.out.println(singleList.toString() + ":" + Collections.min(singleList) + ":" + Collections.max(singleList));
          Collections.sort(singleList, Collections.reverseOrder());
          System.out.println(singleList + ":" + Collections.emptyList().size());

          List<Integer> al = new ArrayList<>();
          al.add(10); al.add(0, 5); al.add(20);
          al.set(1, 15);
          System.out.println(al.get(1) + ":" + al.contains(20) + ":" + al.indexOf(20) + ":" + al.indexOf(99));
          al.remove(0); al.remove(Integer.valueOf(20)); al.remove(Integer.valueOf(99));
          System.out.println(al.toArray().length + ":" + al.isEmpty());
          al.clear();

          LinkedList<String> ll = new LinkedList<>();
          ll.addFirst("a"); ll.offerFirst("z"); ll.addLast("b"); ll.offerLast("c");
          System.out.println(ll.getFirst() + ":" + ll.getLast() + ":" + ll.peekFirst() + ":" + ll.peekLast());
          System.out.println(ll.pollFirst() + ":" + ll.pollLast() + ":" + ll.removeFirst() + ":" + ll.removeLast());
          System.out.println(ll.poll() + ":" + ll.peek());

          Stack<Integer> st = new Stack<>();
          st.push(1); st.push(2);
          System.out.println(st.peek() + ":" + st.pop() + ":" + st.empty());
          st.pop();
          try { st.pop(); } catch (Exception e) { System.out.println("stack-empty"); }

          ArrayDeque<Integer> dq = new ArrayDeque<>();
          dq.push(7); dq.offer(8);
          System.out.println(dq.peek() + ":" + dq.remove() + ":" + dq.pollLast());
          try { dq.pop(); } catch (Exception e) { System.out.println("dq-empty"); }

          PriorityQueue<Integer> pq = new PriorityQueue<>();
          for (int v : new int[]{9, 4, 7, 1, 8, 3, 2, 6, 5}) pq.offer(v);
          System.out.println(pq.contains(4) + ":" + pq.contains(99) + ":" + pq.peek() + ":" + pq.size());
          StringBuilder order = new StringBuilder();
          while (!pq.isEmpty()) order.append(pq.poll());
          System.out.println(order.toString());
          PriorityQueue<Integer> maxPq = new PriorityQueue<>(Collections.reverseOrder());
          maxPq.add(1); maxPq.add(5); maxPq.add(3);
          System.out.println(maxPq.poll() + ":" + maxPq.poll() + ":" + maxPq.isEmpty());
          maxPq.clear();

          TreeMap<String, Integer> tm = new TreeMap<>();
          tm.put("b", 2); tm.put("a", 1); tm.put("a", 11); tm.putIfAbsent("a", 99); tm.putIfAbsent("c", 3);
          System.out.println(tm.firstKey() + ":" + tm.lastKey() + ":" + tm.getOrDefault("z", -1) + ":" + tm.containsKey("b") + ":" + tm.containsValue(3));
          Set<String> ks = tm.keySet();
          System.out.println(ks.toString() + ":" + ks.size() + ":" + ks.isEmpty() + ":" + ks.contains("b") + ":" + ks.toArray().length);
          ks.remove("b");
          Collection<Integer> vals = tm.values();
          System.out.println(vals.contains(11) + ":" + vals.toString());
          try { ks.add("x"); } catch (Exception e) { System.out.println("uoe"); }
          tm.remove("c");
          tm.clear();

          TreeSet<Integer> ts = new TreeSet<>();
          ts.add(5); ts.add(2); ts.add(2); ts.add(9);
          System.out.println(ts.first() + ":" + ts.last() + ":" + ts.contains(5) + ":" + ts.remove(5) + ":" + ts.size() + ":" + ts.isEmpty());
          ts.clear();

          int[] arr = {5, 3, 1, 4, 2};
          Arrays.sort(arr, 1, 4);
          int[] c1 = Arrays.copyOf(arr, 3);
          int[] c2 = Arrays.copyOfRange(arr, 1, 4);
          Arrays.fill(c1, 0, 2, 9);
          Arrays.sort(arr);
          System.out.println(Arrays.binarySearch(arr, 4) + ":" + Arrays.binarySearch(arr, 99) + ":" + Arrays.equals(arr, c1) + ":" + Arrays.equals(arr, null));
          String[] sArr = {"x", "y"};
          List<String> backed = Arrays.asList(sArr);
          backed.set(0, "z");
          System.out.println(sArr[0] + ":" + Arrays.toString((int[]) null));
          System.out.println(Arrays.asList(new int[]{1, 2}).size());
          try { Arrays.sort(arr, 3, 1); } catch (Exception e) { System.out.println("sort-rev"); }
          try { Arrays.fill(arr, -1, 2, 0); } catch (Exception e) { System.out.println("fill-oob"); }
          try { Arrays.copyOf(arr, -1); } catch (Exception e) { System.out.println("copy-neg"); }
          try { Arrays.copyOfRange(arr, 4, 2); } catch (Exception e) { System.out.println("range-rev"); }
          try { tm.firstKey(); } catch (Exception e) { System.out.println("tm-empty"); }
          try { ts.first(); } catch (Exception e) { System.out.println("ts-empty"); }
        }
      }
    `);
    expect(res.error).toBeNull();
    expect(res.ok).toBe(true);
    expect(res.stdout).toContain('123456789');
    expect(res.stdout).toContain('5:3:false');
    expect(res.stdout).toContain('uoe');
    expect(res.stdout).toContain('tm-empty');
    expect(res.stdout).toContain('ts-empty');
  });

  it('covers OOP inheritance/super/this/varargs, bitwise/ternary/instanceof/switch/try-catch-finally, and parser/flow/format errors', () => {
    const res = runJava(`
      @SuppressWarnings("all")
      class Base<T> {
        int val = 10;
        Base(int v) { this.val = v; }
        String greet(String a, String b) {
          return "Base:" + a + ":" + b;
        }
      }
      public class Main extends Base<Integer> {
        static int count = 1;
        Main() { super(25); }
        @Override
        String greet(String a, String b) {
          return super.greet(a, b) + "+Sub";
        }
        static int testFinally(boolean flag) {
          try {
            if (flag) throw new RuntimeException("boom");
            return 1;
          } finally {
            return 42;
          }
        }
        public static void main(String[] args) {
          Main m = new Main();
          System.out.println(m.val + ":" + m.greet("a", "b"));
          Base b = m;
          System.out.println((b instanceof Main) + ":" + (null instanceof Main));
          int x = ~5;
          long lx = ~5L;
          int bits = (1 << 3) | (16 >> 1) | (-1 >>> 30) | (5 ^ 3) | (6 & 3);
          System.out.println(x + ":" + lx + ":" + bits + ":" + (bits > 0 ? "pos" : "neg"));
          for (int i = 0; i < 3; i++) {
            switch (i) {
              case 0:
              case 1:
                if (i == 0) continue;
                System.out.println("one");
                break;
              default:
                System.out.println("def");
            }
          }
          System.out.println("fin:" + testFinally(true));
          System.out.printf("hex=%X %05d %.2f %b %c %% %n", 255, 7, 1.234, null, 65);
          double[] darr = {1.5, -0.0, 0.0, 0.0 / 0.0};
          Arrays.sort(darr);
          int[] iarr = {1, 2, 3};
          iarr[1]++;
          m.val--;
          System.out.println("double-sorted:" + darr.length + ":" + iarr[1] + ":" + m.val);
        }
      }
    `);
    expect(res.error).toBeNull();
    expect(res.ok).toBe(true);
    expect(res.stdout).toContain('25:Base:a:b+Sub');
    expect(res.stdout).toContain('true:false');
    expect(res.stdout).toContain('fin:42');
    expect(res.stdout).toContain('hex=FF 00007 1.23 false A %');
    expect(res.stdout).toContain('double-sorted:4:3:24');

    // Scanner numeric types, literals, and varargs unsupported error
    const varargsRes = runJava('class Main { void f(String... x) {} public static void main(String[] a) {} }');
    expect(varargsRes.error).toMatch(/Variable-arity/);

    const scRes = runJava(`
      import java.util.*;
      public class Main {
        public static void main(String[] args) {
          Scanner sc = new Scanner("12 300 5000000000 1.5 2.5 hello\\nnext line");
          System.out.println(sc.hasNextByte() + ":" + sc.nextByte());
          System.out.println(sc.hasNextShort() + ":" + sc.nextShort());
          System.out.println(sc.hasNextLong() + ":" + sc.nextLong());
          System.out.println(sc.hasNextFloat() + ":" + sc.nextFloat());
          System.out.println(sc.hasNextDouble() + ":" + sc.nextDouble());
          System.out.println(sc.hasNext() + ":" + sc.next());
          sc.nextLine();
          System.out.println(sc.hasNextLine() + ":" + sc.nextLine());
          sc.close();
          int hex = 0x1F;
          double sci = 1.5e2;
          System.out.println(hex + ":" + sci);
        }
      }
    `);
    expect(scRes.error).toBeNull();
    expect(scRes.stdout).toContain('true:12');
    expect(scRes.stdout).toContain('true:300');
    expect(scRes.stdout).toContain('next line');
    expect(scRes.stdout).toContain('31:150');
    expect(runJava('class Main { public static void main(String[] a) { int b = 0b1010; System.out.println(b); } }').stdout).toContain('10');
    expect(runJava('class Main { public static void main(String[] a) { int o = 077; } }').error).toMatch(/numeric literal/i);

    // Format error branches
    const budget = new JavaResourceBudget();
    expect(() => formatPrintf([{ type: 'int', value: 1 }], budget, () => {})).toThrow(/String format/);
    expect(() => formatPrintf([{ type: 'String', value: '%q' }], budget, () => {})).toThrow(/Unsupported printf/);
    expect(() => formatPrintf([{ type: 'String', value: '%0-5d' }, { type: 'int', value: 1 }], budget, () => {})).toThrow(/Invalid printf/);
    expect(() => formatPrintf([{ type: 'String', value: '%5n' }], budget, () => {})).toThrow(/newline format/);
    expect(() => formatPrintf([{ type: 'String', value: '%0$s' }, { type: 'String', value: 'a' }], budget, () => {})).toThrow(/Missing printf/);
    expect(() => formatPrintf([{ type: 'String', value: '%.101f' }, { type: 'double', value: 1 }], budget, () => {})).toThrow(/above 100/);
    expect(() => formatPrintf([{ type: 'String', value: '%d' }, { type: 'String', value: 'x' }], budget, () => {})).toThrow(/Incompatible printf/);

    // Flow analysis branches (try/catch/finally, switch fallthrough, do-while)
    const finAbrupt = completions({
      type: 'TryStatement',
      block: { type: 'BlockStatement', body: [{ type: 'ReturnStatement' }] },
      handlers: [{ paramType: { name: 'Exception' }, paramName: 'e', body: { type: 'BlockStatement', body: [] } }],
      finalizer: { type: 'BlockStatement', body: [{ type: 'ThrowStatement' }] },
    });
    expect(finAbrupt.has('throw')).toBe(true);
    const doWhile = completions({
      type: 'DoWhileStatement',
      test: { value: 'false' },
      body: { type: 'BlockStatement', body: [{ type: 'ContinueStatement' }] },
    });
    expect(doWhile.has('next')).toBe(true);

    // Parser error paths & interpreter invalid limits & staticContext this/super
    expect(() => parseJava('class A { void[] bad; }')).toThrow(/void array/);
    expect(() => parseJava('class A { int[][][][][][][][][] big; }')).toThrow(/dimension limit/);
    expect(() => parseJava('class A { void f(int... a, int b) {} }')).toThrow(/last parameter/);
    expect(() => parseJava('class A { List<List<Integer>>> bad; }')).toThrow();
    expect(() => parseJava('class A { List<String; x; }')).toThrow();
    expect(() => parseJava('class A { @Ann("a", (1)) void f() {} }')).not.toThrow();

    expect(runJava('class Main { public static void main(String[] a) { System.out.println(this); } }').ok).toBe(false);
    expect(runJava('class Main { public static void main(String[] a) { System.out.println(super.toString()); } }').ok).toBe(false);
    expect(runJava('class Main { public static void main(String[] a) {} }', '', { timeoutMs: -1 }).ok).toBe(false);
    expect(runJava('class Main { public static void main(String[] a) { Object x = null; throw (RuntimeException)x; } }').ok).toBe(false);
    expect(runJava('class Main { public static void main(String[] a) { int[] x = null; x[0] = 1; } }').error).toMatch(/NullPointerException/);

    // Direct unsupported/edge calls for javaStdLib
    const fail = (msg) => { throw new Error(msg); };
    const ctx = { budget, nextObjId: () => 99, tick: () => {}, node: null, fail };
    expect(() => callStdLibStaticMethod('Math', 'unknown', [{ type: 'int', value: 1 }], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Arrays', 'unknown', [{ type: 'Array', array: { length: 0 } }], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Collections', 'unknown', [], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Integer', 'unknown', [], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Long', 'unknown', [], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Double', 'unknown', [], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Character', 'unknown', [{ type: 'char', value: 65 }], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('String', 'unknown', [], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Objects', 'unknown', [], ctx)).toThrow();
    expect(() => callStdLibStaticMethod('Unknown', 'm', [], ctx)).toThrow();
    expect(() => callStdLibInstanceMethod({ type: 'Object', className: 'HashMap', internal: { map: new Map() } }, 'nope', [], ctx)).toThrow();
  });
});
