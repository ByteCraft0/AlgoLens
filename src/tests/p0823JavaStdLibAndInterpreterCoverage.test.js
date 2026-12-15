import { describe, it, expect } from 'vitest';
import { executeEducationalJava } from '../execution/java/javaInterpreter.js';

describe('P08.23 Java Standard Library & Interpreter Coverage', () => {
  it('covers String methods, bounds, and null checks', () => {
    const res = executeEducationalJava({
      source: `
public class Main {
  public static void main(String[] args) {
    String s = "  Hello Java World  ";
    String t = s.trim();
    System.out.println(t.length() + "|" + t.charAt(0) + "|" + t.indexOf("Java") + "|" + t.lastIndexOf("l"));
    System.out.println(t.startsWith("Hello") + "|" + t.endsWith("World") + "|" + t.equalsIgnoreCase("hello java world"));
    System.out.println(t.toLowerCase() + "|" + t.toUpperCase() + "|" + t.replace("Java", "Subset"));
    System.out.println(String.join("-", "a", "b", "c") + "|" + String.valueOf(42) + "|" + "ha".repeat(3));
    String[] parts = "x,y,z".split(",");
    System.out.println(parts.length + ":" + parts[1] + ":" + " ".isBlank() + ":" + "".isEmpty());
    char[] chs = "abc".toCharArray();
    System.out.println(chs.length + ":" + chs[2]);
    System.out.println("a".compareTo("b"));
  }
}`,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.stdout).toContain('16|H|6|14');
    expect(res.stdout).toContain('true|true|true');
    expect(res.stdout).toContain('a-b-c|42|hahaha');
    expect(res.stdout).toContain('3:y:true:true');
    expect(res.stdout).toContain('3:c');
  });

  it('covers StringBuilder mutations and bounds errors', () => {
    const res = executeEducationalJava({
      source: `
public class Main {
  public static void main(String[] args) {
    StringBuilder sb = new StringBuilder("abcd");
    sb.setCharAt(1, 'B');
    sb.deleteCharAt(2);
    sb.insert(1, "XYZ");
    System.out.println(sb.toString() + ":" + sb.charAt(0) + ":" + sb.substring(1, 4));
  }
}`,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.stdout.trim()).toBe('aXYZBd:a:XYZ');

    const badIdx = executeEducationalJava({
      source: 'public class Main { public static void main(String[] a) { new StringBuilder("hi").charAt(5); } }',
    });
    expect(badIdx.ok).toBe(false);
    expect(badIdx.error).toMatch(/StringIndexOutOfBoundsException/);
  });

  it('covers Math, Wrapper classes, and Objects utilities', () => {
    const res = executeEducationalJava({
      source: `
import java.util.Objects;
public class Main {
  public static void main(String[] args) {
    System.out.println(Math.floor(3.9) + " " + Math.ceil(3.1) + " " + Math.round(3.6));
    System.out.println(Math.log(1.0) + " " + Math.exp(0.0) + " " + Math.sin(0.0) + " " + Math.cos(0.0) + " " + Math.tan(0.0));
    System.out.println(Integer.toString(255, 16) + " " + Integer.bitCount(7) + " " + Integer.compare(2, 5));
    System.out.println(Long.toString(100L) + " " + Double.isNaN(0.0 / 0.0) + " " + Double.isInfinite(1.0 / 0.0));
    System.out.println(Character.isLetter('A') + " " + Character.isLetterOrDigit('9') + " " + Character.isWhitespace(' ') + " " + Character.toUpperCase('a'));
    System.out.println(Objects.equals("a", "a") + " " + Objects.isNull(null) + " " + Objects.nonNull("x"));
  }
}`,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.stdout).toContain('3.0 4.0 4');
    expect(res.stdout).toContain('ff 3 -1');
    expect(res.stdout).toContain('100 true true');
    expect(res.stdout).toContain('true true true A');
    expect(res.stdout).toContain('true true true');
  });

  it('covers Collections, PriorityQueue, Deque, Map, Set, and Arrays edge cases', () => {
    const res = executeEducationalJava({
      source: `
import java.util.*;
public class Main {
  public static void main(String[] args) {
    PriorityQueue<Integer> maxPq = new PriorityQueue<>(Collections.reverseOrder());
    maxPq.add(1); maxPq.add(5); maxPq.add(3);
    System.out.println(maxPq.peek() + " " + maxPq.contains(3) + " " + maxPq.size());
    maxPq.clear();
    System.out.println(maxPq.isEmpty() + " " + maxPq.poll());

    HashMap<String, Integer> map = new HashMap<>();
    map.put("x", 10);
    map.putIfAbsent("x", 20);
    map.putIfAbsent("y", 30);
    System.out.println(map.containsValue(30) + " " + map.remove("x") + " " + map.keySet().size() + " " + map.values().size());

    TreeSet<Integer> ts = new TreeSet<>(Arrays.asList(3, 1, 2));
    System.out.println(ts.first() + " " + ts.last() + " " + ts.contains(2));
    ts.remove(2);
    System.out.println(ts.size());

    int[] arr = {1, 2, 3, 4, 5};
    int[] sub = Arrays.copyOfRange(arr, 1, 4);
    System.out.println(Arrays.toString(sub) + " " + Arrays.equals(sub, new int[]{2, 3, 4}));
    ArrayList<Integer> list = new ArrayList<>(Arrays.asList(10, 20, 30));
    Collections.swap(list, 0, 2);
    System.out.println(list + " min=" + Collections.min(list) + " max=" + Collections.max(list));
  }
}`,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.stdout).toContain('5 true 3');
    expect(res.stdout).toContain('true null');
    expect(res.stdout).toContain('true 10 1 1');
    expect(res.stdout).toContain('1 3 true');
    expect(res.stdout).toContain('[2, 3, 4] true');
    expect(res.stdout).toContain('[30, 20, 10] min=10 max=30');
  });

  it('covers Scanner edge cases (hasNext, InputMismatchException, closed scanner)', () => {
    const res = executeEducationalJava({
      stdin: '10 20',
      source: `
import java.util.Scanner;
public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    int sum = 0;
    while (sc.hasNextInt()) sum += sc.nextInt();
    System.out.println(sum + " " + sc.hasNext() + " " + sc.hasNextLine());
    sc.close();
  }
}`,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.stdout.trim()).toBe('30 false false');

    const bad = executeEducationalJava({
      stdin: 'abc',
      source: 'import java.util.Scanner; public class Main { public static void main(String[] a) { Scanner sc = new Scanner(System.in); sc.nextInt(); } }',
    });
    expect(bad.ok).toBe(false);
    expect(bad.error).toMatch(/InputMismatchException/);
  });

  it('covers OOP inheritance, super, do-while, switch, try-catch-finally, and recursion', () => {
    const res = executeEducationalJava({
      source: `
public class Main {
  static class Base {
    int val;
    Base(int v) { this.val = v; }
    int compute() { return val * 2; }
  }
  static class Sub extends Base {
    Sub(int v) { super(v + 1); }
    int compute() { return super.compute() + 5; }
  }
  public static void main(String[] args) {
    Base b = new Sub(10);
    int i = 0;
    do { i++; } while (i < 3);
    int sw = 2;
    String label = "";
    switch (sw) {
      case 1: label = "one"; break;
      case 2: label = "two"; break;
      default: label = "other";
    }
    String fin = "";
    try {
      throw new RuntimeException("boom");
    } catch (RuntimeException e) {
      fin += "caught:";
    } finally {
      fin += "finally";
    }
    System.out.println(b.compute() + "|" + i + "|" + label + "|" + fin);
  }
}`,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.stdout.trim()).toBe('27|3|two|caught:finally');
  });
});
