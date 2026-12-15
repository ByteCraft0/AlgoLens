import { describe, it, expect } from 'vitest';
import { LIBRARY_PROGRAMS } from './fixtures/javaLibraryPrograms.js';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { executeEducationalJava } from '../execution/java/javaInterpreter.js';
import { createEducationalJavaAdapter } from '../execution/adapters/educationalJavaAdapter.js';
import { EXECUTION_STATUS } from '../execution/executionContract.js';

function runWithJdk17(source, stdin = '') {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-jdk17-'));
  try {
    const filePath = path.join(tmpDir, 'Main.java');
    fs.writeFileSync(filePath, source, 'utf8');
    execFileSync('javac', ['--release', '17', '-encoding', 'UTF-8', 'Main.java'], { cwd: tmpDir, stdio: 'pipe' });
    const stdout = execFileSync('java', ['-Dfile.encoding=UTF-8', '-Duser.language=en', '-Duser.country=US', '-cp', tmpDir, 'Main'], {
      cwd: tmpDir,
      input: stdin,
      encoding: 'utf8',
      timeout: 5000,
    });
    return { ok: true, stdout: stdout.replace(/\r\n/g, '\n') };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const DSA_PROGRAMS = [
  {
    name: 'Linear Search',
    source: `
public class Main {
  static int linearSearch(int[] a, int target) {
    for (int i = 0; i < a.length; i++) {
      if (a[i] == target) return i;
    }
    return -1;
  }
  public static void main(String[] args) {
    int[] arr = {4, 2, 9, 1, 7};
    System.out.println(linearSearch(arr, 9) + " " + linearSearch(arr, 5));
  }
}`,
  },
  {
    name: 'Binary Search',
    source: `
public class Main {
  static int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
      int mid = lo + (hi - lo) / 2;
      if (a[mid] == target) return mid;
      if (a[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }
  public static void main(String[] args) {
    int[] arr = {1, 3, 5, 7, 9, 11};
    System.out.println(binarySearch(arr, 7) + " " + binarySearch(arr, 4));
  }
}`,
  },
  {
    name: 'Bubble, Selection, and Insertion Sort',
    source: `
import java.util.Arrays;
public class Main {
  static void bubble(int[] a) {
    for (int i = 0; i < a.length - 1; i++)
      for (int j = 0; j < a.length - 1 - i; j++)
        if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
  }
  static void selection(int[] a) {
    for (int i = 0; i < a.length - 1; i++) {
      int min = i;
      for (int j = i + 1; j < a.length; j++) if (a[j] < a[min]) min = j;
      int t = a[i]; a[i] = a[min]; a[min] = t;
    }
  }
  static void insertion(int[] a) {
    for (int i = 1; i < a.length; i++) {
      int key = a[i], j = i - 1;
      while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; }
      a[j + 1] = key;
    }
  }
  public static void main(String[] args) {
    int[] a = {5, 1, 4, 2, 8};
    int[] b = Arrays.copyOf(a, a.length);
    int[] c = Arrays.copyOf(a, a.length);
    bubble(a); selection(b); insertion(c);
    System.out.println(Arrays.toString(a));
    System.out.println(Arrays.toString(b));
    System.out.println(Arrays.toString(c));
  }
}`,
  },
  {
    name: 'Merge Sort and Quick Sort',
    source: `
import java.util.Arrays;
public class Main {
  static void mergeSort(int[] a, int l, int r) {
    if (l >= r) return;
    int m = (l + r) / 2;
    mergeSort(a, l, m);
    mergeSort(a, m + 1, r);
    int[] tmp = new int[r - l + 1];
    int i = l, j = m + 1, k = 0;
    while (i <= m && j <= r) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
    while (i <= m) tmp[k++] = a[i++];
    while (j <= r) tmp[k++] = a[j++];
    for (int p = 0; p < tmp.length; p++) a[l + p] = tmp[p];
  }
  static void quickSort(int[] a, int l, int r) {
    if (l >= r) return;
    int pivot = a[(l + r) / 2], i = l, j = r;
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
    }
    if (l < j) quickSort(a, l, j);
    if (i < r) quickSort(a, i, r);
  }
  public static void main(String[] args) {
    int[] a = {9, 3, 7, 1, 8, 2, 6};
    int[] b = Arrays.copyOf(a, a.length);
    mergeSort(a, 0, a.length - 1);
    quickSort(b, 0, b.length - 1);
    System.out.println(Arrays.toString(a));
    System.out.println(Arrays.toString(b));
  }
}`,
  },
  {
    name: 'Prefix Sums, Two Pointers, Sliding Window',
    source: `
public class Main {
  public static void main(String[] args) {
    int[] a = {2, 1, 5, 1, 3, 2};
    int[] pref = new int[a.length + 1];
    for (int i = 0; i < a.length; i++) pref[i + 1] = pref[i] + a[i];
    int rangeSum = pref[5] - pref[1];
    int l = 0, r = a.length - 1, pairs = 0;
    while (l < r) {
      if (a[l] + a[r] <= 4) { pairs++; l++; r--; }
      else r--;
    }
    int k = 3, win = 0, best = 0;
    for (int i = 0; i < a.length; i++) {
      win += a[i];
      if (i >= k) win -= a[i - k];
      if (i >= k - 1 && win > best) best = win;
    }
    System.out.println(rangeSum + " " + pairs + " " + best);
  }
}`,
  },
  {
    name: 'Matrix Operations',
    source: `
public class Main {
  public static void main(String[] args) {
    int[][] m = {{1, 2, 3}, {4, 5, 6}};
    int[][] t = new int[3][2];
    for (int i = 0; i < 2; i++)
      for (int j = 0; j < 3; j++)
        t[j][i] = m[i][j];
    for (int i = 0; i < 3; i++)
      System.out.println(t[i][0] + " " + t[i][1]);
  }
}`,
  },
  {
    name: 'Factorial, Fibonacci, GCD',
    source: `
public class Main {
  static long fact(int n) { return n <= 1 ? 1L : n * fact(n - 1); }
  static int fib(int n) { return n <= 1 ? n : fib(n - 1) + fib(n - 2); }
  static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }
  public static void main(String[] args) {
    System.out.println(fact(10) + " " + fib(10) + " " + gcd(48, 18));
  }
}`,
  },
  {
    name: 'Linked List, Stack, Queue, HashMap, HashSet',
    source: `
import java.util.*;
public class Main {
  static class Node {
    int val;
    Node next;
    Node(int v) { this.val = v; }
  }
  public static void main(String[] args) {
    Node head = new Node(1);
    head.next = new Node(2);
    head.next.next = new Node(3);
    int sum = 0;
    for (Node c = head; c != null; c = c.next) sum += c.val;

    Stack<Integer> st = new Stack<>();
    st.push(10); st.push(20);
    int popped = st.pop();

    Queue<String> q = new ArrayDeque<>();
    q.add("a"); q.add("b");
    String front = q.poll();

    HashMap<String, Integer> map = new HashMap<>();
    map.put("k", 42);
    map.put("k", 99);

    HashSet<Integer> set = new HashSet<>();
    set.add(5); set.add(5); set.add(7);

    System.out.println(sum + " " + popped + " " + front + " " + map.get("k") + " " + set.size());
  }
}`,
  },
  {
    name: 'Binary Tree Traversal, BFS, DFS, Dijkstra',
    source: `
import java.util.*;
public class Main {
  static class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int v) { val = v; }
  }
  static void inorder(TreeNode n, StringBuilder sb) {
    if (n == null) return;
    inorder(n.left, sb);
    sb.append(n.val).append(" ");
    inorder(n.right, sb);
  }
  public static void main(String[] args) {
    TreeNode root = new TreeNode(2);
    root.left = new TreeNode(1);
    root.right = new TreeNode(3);
    StringBuilder sb = new StringBuilder();
    inorder(root, sb);

    int[][] g = {{0, 1, 4, 0}, {1, 0, 2, 6}, {4, 2, 0, 3}, {0, 6, 3, 0}};
    int n = 4;
    int[] dist = new int[n];
    Arrays.fill(dist, 999999);
    dist[0] = 0;
    boolean[] vis = new boolean[n];
    for (int it = 0; it < n; it++) {
      int u = -1;
      for (int i = 0; i < n; i++) if (!vis[i] && (u == -1 || dist[i] < dist[u])) u = i;
      if (u == -1) break;
      vis[u] = true;
      for (int v = 0; v < n; v++) {
        if (g[u][v] > 0 && dist[u] + g[u][v] < dist[v]) dist[v] = dist[u] + g[u][v];
      }
    }
    System.out.println(sb.toString().trim() + " | " + Arrays.toString(dist));
  }
}`,
  },
  {
    name: 'Edge Semantics: Min Literals, Shifts, Casts, Switch, Try/Catch, Scanner',
    stdin: '3 10 20 30\n',
    source: `
import java.util.Scanner;
public class Main {
  public static void main(String[] args) {
    int minInt = -2147483648;
    long minLong = -9223372036854775808L;
    int shifted = minInt >>> 1;
    byte b = 100;
    b += 50;
    double d = 1.0;
    int cast = (int) 3.99;
    int sw = 2, res = 0;
    switch (sw) {
      case 1: res += 10; break;
      case 2: res += 20;
      default: res += 5;
    }
    String caught = "none";
    try {
      int x = 1 / 0;
      System.out.println(x);
    } catch (ArithmeticException e) {
      caught = "div0";
    }
    Scanner sc = new Scanner(System.in);
    int n = sc.nextInt(), sum = 0;
    for (int i = 0; i < n; i++) sum += sc.nextInt();
    System.out.println(minInt + " " + minLong + " " + shifted + " " + b + " " + d + " " + cast + " " + res + " " + caught + " " + sum);
  }
}`,
  },
];

describe('P08.22 Java Differential Verification against JDK 17', () => {
  it('uses a Java 17 reference VM', () => {
    expect(spawnSync('java', ['-version'], { encoding: 'utf8' }).stderr).toMatch(/version "17\./);
    expect(execFileSync('javac', ['-version'], { encoding: 'utf8' })).toMatch(/^javac 17\./);
  });

  for (const tc of [...DSA_PROGRAMS, ...LIBRARY_PROGRAMS]) {
    it(`matches JDK 17 output for ${tc.name}`, () => {
      const jdk = runWithJdk17(tc.source, tc.stdin || '');
      const interp = executeEducationalJava({
        source: tc.source,
        stdin: tc.stdin || '',
      });
      expect(interp.ok, interp.error).toBe(true);
      expect(interp.exitCode).toBe(0);
      expect(interp.stdout).toBe(jdk.stdout);
    });
  }

  it.each([
    ['constructor narrowing', 'static class C {C(int i){}}', 'new C(1L);'],
    ['ambiguous null', 'static void f(int[] i){} static void f(String s){}', 'f(null);'],
    ['incompatible single method', 'static void f(String s){}', 'f(1);'],
    ['path without return', 'static int f(boolean b){if(b)return 1;}', ''],
    ['return narrowing', 'static int f(){return 4L;}', ''],
    ['rank mismatch', '', 'Object[][] x=new int[1][2];'],
    ['long dimension', '', 'int[] x=new int[1L];'],
    ['floating index', '', 'int[] x={0}; x[0.0]=1;'],
    ['incompatible generic argument', '', 'ArrayList<Integer> x=new ArrayList<>(); x.add("s");'],
  ])('agrees with javac on rejection of %s', (_, members, body) => {
    const source = 'import java.util.*; class Main {' + members + ' public static void main(String[] args){' + body + '}}';
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-invalid-java-'));
    try {
      fs.writeFileSync(path.join(dir, 'Main.java'), source);
      const jdk = spawnSync('javac', ['--release', '17', '-encoding', 'UTF-8', 'Main.java'], { cwd: dir, encoding: 'utf8', timeout: 10000 });
      expect(jdk.error).toBeUndefined();
      expect(jdk.status).toBe(1);
      expect(jdk.stderr).toMatch(/error:/);
      const result = executeEducationalJava({ source });
      expect(result.ok).toBe(false);
      expect(result.stdout).toBe('');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });

  it('fails closed in createEducationalJavaAdapter when Worker is unavailable', async () => {
    const adapter = createEducationalJavaAdapter({
      createWorker: () => {
        throw new Error('Workers disabled');
      },
    });
    const res = await adapter.execute({
      requestId: 'req-no-worker',
      languageId: 'java',
      sourceFiles: [{ name: 'Main.java', content: 'public class Main { public static void main(String[] a) {} }' }],
      entryFile: 'Main.java',
    });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(EXECUTION_STATUS.UNAVAILABLE);
    expect(res.error).toMatch(/Web Worker isolation/);
  });

  it('supports cancellation and timeout termination in createEducationalJavaAdapter', async () => {
    let terminated = false;
    const adapter = createEducationalJavaAdapter({
      timeoutMs: 50,
      createWorker: () => ({
        addEventListener: () => {},
        removeEventListener: () => {},
        postMessage: () => {},
        terminate: () => {
          terminated = true;
        },
      }),
    });

    const p = adapter.execute({
      requestId: 'req-timeout',
      languageId: 'java',
      sourceFiles: [{ name: 'Main.java', content: 'public class Main { public static void main(String[] a) {} }' }],
      entryFile: 'Main.java',
    });
    const res = await p;
    expect(terminated).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.status).toBe(EXECUTION_STATUS.TIMEOUT);
  });
});

describe('Problem 01 (01-A..01-K) JDK 17 differential closure', () => {
  it.each([
    [
      '01-A constructor overload resolution (exact, widening, boxing, null specificity, delegation)',
      `public class Main {
        static class Box {
          String tag;
          Box() { this("default"); }
          Box(Object o) { tag = "Object"; }
          Box(String s) { tag = "String:" + s; }
          Box(long x) { tag = "long:" + x; }
          Box(double x) { tag = "double:" + x; }
        }
        static class SubBox extends Box {
          SubBox(int x) { super(x); }
        }
        public static void main(String[] args) {
          System.out.println(new Box().tag);
          System.out.println(new Box(null).tag);
          System.out.println(new Box(42).tag);
          System.out.println(new Box(3.5).tag);
          System.out.println(new SubBox(7).tag);
        }
      }`,
      '',
    ],
    [
      '01-B method overload resolution (widening, boxing, null specificity, override vs overload)',
      `public class Main {
        static String pick(long x) { return "long"; }
        static String pick(Integer x) { return "Integer"; }
        static String pickRef(Object o) { return "Object"; }
        static String pickRef(CharSequence c) { return "CharSequence"; }
        static String pickRef(String s) { return "String"; }
        static class Base {
          String show(Object o) { return "Base.Object"; }
        }
        static class Sub extends Base {
          String show(Object o) { return "Sub.Object"; }
          String show(String s) { return "Sub.String"; }
        }
        public static void main(String[] args) {
          Base b = new Sub();
          Sub s = new Sub();
          System.out.println(pick(1) + " " + pick(Integer.valueOf(2)));
          System.out.println(pickRef(null));
          System.out.println(b.show("hi") + " " + s.show("hi"));
        }
      }`,
      '',
    ],
    [
      '01-C Scanner numeric ranges (byte, short, int, long, float, double boundaries & suffix rejection)',
      `import java.util.Scanner;
      public class Main {
        public static void main(String[] args) {
          Scanner sc = new Scanner("127 128 -32768 32768 2147483647 2147483648 9223372036854775807 9223372036854775808 12.34f 1,234.56");
          System.out.println(sc.hasNextByte() + ":" + sc.nextByte());
          System.out.println(sc.hasNextByte() + ":" + sc.nextShort());
          System.out.println(sc.hasNextShort() + ":" + sc.nextShort());
          System.out.println(sc.hasNextShort() + ":" + sc.nextInt());
          System.out.println(sc.hasNextInt() + ":" + sc.nextInt());
          System.out.println(sc.hasNextInt() + ":" + sc.nextLong());
          System.out.println(sc.hasNextLong() + ":" + sc.nextLong());
          System.out.println(sc.hasNextLong() + ":" + sc.next());
          System.out.println(sc.hasNextDouble() + ":" + sc.hasNextFloat() + ":" + sc.next());
          System.out.println(sc.hasNextDouble() + ":" + sc.nextDouble());
        }
      }`,
      '',
    ],
    [
      '01-D method return types (widening, constant narrowing, boxing/unboxing, subtype, null)',
      `public class Main {
        static double asDouble() { return 5; }
        static byte asByte() { return 42; }
        static Integer asBoxed() { return 7; }
        static int asUnboxed() { return Integer.valueOf(9); }
        static CharSequence asCharSeq() { return "ok"; }
        static String asNull() { return null; }
        static void doNothing() { return; }
        public static void main(String[] args) {
          doNothing();
          System.out.println(asDouble() + " " + asByte() + " " + asBoxed() + " " + asUnboxed() + " " + asCharSeq() + " " + asNull());
        }
      }`,
      '',
    ],
    [
      '01-E call-stack cleanup across exceptions, try/finally returns, and recursion',
      `public class Main {
        static int failDeep(int n) {
          if (n == 0) throw new IllegalStateException("unwound");
          return failDeep(n - 1);
        }
        static int tryFinallyReturn(int x) {
          try {
            if (x > 0) return x + 10;
          } finally {
            System.out.print("F:");
          }
          return 0;
        }
        static int sum(int n) { return n <= 0 ? 0 : n + sum(n - 1); }
        public static void main(String[] args) {
          try { failDeep(6); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
          System.out.println(tryFinallyReturn(5));
          System.out.println(sum(5));
        }
      }`,
      '',
    ],
    [
      '01-F printf formatting (flags, width, precision, hex, positional, null, %n, %%)',
      `public class Main {
        public static void main(String[] args) {
          System.out.printf("%+06d|%-5s|%8.2f|%08x|%X|%2$s-%1$d|%n", -42, "hi", 3.5, -1, 255);
          System.out.printf("%b|%c|%%|%.2s%n", null, 65, "hello");
        }
      }`,
      '',
    ],
    [
      '01-G array index types (byte, short, char, int, and boxed wrappers)',
      `public class Main {
        public static void main(String[] args) {
          int[] a = {10, 20, 30, 40, 50};
          byte b = 1;
          short s = 2;
          char c = 0;
          Byte bw = 3;
          Integer iw = 4;
          int[] sized = new int[b + s];
          System.out.println(a[b] + " " + a[s] + " " + a[c] + " " + a[bw] + " " + a[iw] + " " + sized.length);
        }
      }`,
      '',
    ],
    [
      '01-H reference compatibility (null, arrays, Cloneable/Object, ArrayStoreException, ClassCastException)',
      `public class Main {
        public static void main(String[] args) {
          Object[] arr = new String[2];
          arr[0] = "ok";
          try { arr[1] = 42; } catch (ArrayStoreException e) { System.out.println("ASE"); }
          Object o = "hello";
          try { Integer x = (Integer) o; } catch (ClassCastException e) { System.out.println("CCE"); }
          int[] nums = {1, 2};
          Object obj = nums;
          String s = null;
          System.out.println((obj instanceof Object) + " " + (s == null));
        }
      }`,
      '',
    ],
    [
      '01-I main-method signature: static public void main(String args[])',
      `public class Main {
        static public void main(String args[]) {
          System.out.println("cstyle:" + args.length);
        }
      }`,
      '',
    ],
    [
      '01-I main-method signature: public static void main(String... args)',
      `public class Main {
        public static void main(String... args) {
          System.out.println("varargs:" + args.length);
        }
      }`,
      '',
    ],
    [
      '01-J numeric edge semantics (MIN_VALUE negation, shifts, compound narrowing)',
      `public class Main {
        public static void main(String[] args) {
          int min = Integer.MIN_VALUE;
          byte b = 120;
          b += 20;
          System.out.println((-min == min) + " " + (1 << 33) + " " + b);
        }
      }`,
      '',
    ],
    [
      '01-K exception and control-flow cleanup (ArithmeticException, NPE, AIOOBE)',
      `public class Main {
        public static void main(String[] args) {
          try { int x = 1 / 0; } catch (ArithmeticException e) { System.out.println("AE"); }
          try { String s = null; s.length(); } catch (NullPointerException e) { System.out.println("NPE"); }
          try { int[] a = {1}; int y = a[2]; } catch (ArrayIndexOutOfBoundsException e) { System.out.println("AIOOBE"); }
        }
      }`,
      '',
    ],
  ])('matches JDK 17 for %s', (_, source, stdin) => {
    const jdk = runWithJdk17(source, stdin);
    const interp = executeEducationalJava({ source, stdin });
    expect(interp.ok).toBe(true);
    expect(interp.stdout).toBe(jdk.stdout);
    expect(interp.resourceSnapshot.callDepth).toBe(0);
  });

  it.each([
    ['01-A ambiguous constructor (String vs Integer)', 'static class C { C(String s){} C(Integer i){} }', 'new C(null);'],
    ['01-B ambiguous method (int,long vs long,int)', 'static void f(int a, long b){} static void f(long a, int b){}', 'f(1, 1);'],
    ['01-D void method returning value', 'static void f(){ return 1; }', ''],
    ['01-G boolean array index', '', 'int[] a={1}; a[true]=2;'],
    ['01-G String array index', '', 'int[] a={1}; a["0"]=2;'],
    ['01-H int[] assigned to Object[]', '', 'Object[] a = new int[1];'],
    ['01-I non-public main', 'static void main(String[] args){}', ''],
    ['01-I non-static main', 'public void main(String[] args){}', ''],
    ['01-I non-void main', 'public static int main(String[] args){ return 0; }', ''],
  ])('agrees with javac on rejection of %s', (_, members, body) => {
    const isMainOverride = _.startsWith('01-I');
    const source = isMainOverride
      ? 'public class Main { ' + members + ' }'
      : 'public class Main { ' + members + ' public static void main(String[] args){ ' + body + ' } }';
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-p01-invalid-'));
    try {
      fs.writeFileSync(path.join(dir, 'Main.java'), source);
      if (!isMainOverride) {
        const jdk = spawnSync('javac', ['--release', '17', '-encoding', 'UTF-8', 'Main.java'], { cwd: dir, encoding: 'utf8', timeout: 10000 });
        expect(jdk.error).toBeUndefined();
        expect(jdk.status).toBe(1);
      }
      const result = executeEducationalJava({ source });
      expect(result.ok).toBe(false);
      expect(result.resourceSnapshot.callDepth).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('01-E cleans up callDepth when recursion limit is exceeded', () => {
    const res = executeEducationalJava({
      source: 'public class Main { static int r(int n){ return 1 + r(n+1); } public static void main(String[] a){ r(0); } }',
    });
    expect(res.ok).toBe(false);
    expect(res.resourceSnapshot.callDepth).toBe(0);
  });
});
