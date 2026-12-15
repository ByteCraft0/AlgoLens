import { describe, it, expect } from 'vitest';

import {
  executeEducationalJava,
} from '../execution/java/javaInterpreter.js';

import {
  parseJava,
  JavaParseError,
} from '../execution/java/javaParser.js';

const main = body => `
  public class Main {
    public static void main(String[] args) {
      ${body}
    }
  }
`;

const execute = (source, options = {}) =>
  executeEducationalJava({ source, ...options });

function expectOutput(source, output, options = {}) {
  const result = execute(source, options);

  expect(result.error).toBeNull();
  expect(result.ok).toBe(true);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toBe(output);
  expect(result.resourceSnapshot.callDepth).toBe(0);

  return result;
}

function expectFailure(source, diagnostic, options = {}) {
  const result = execute(source, options);

  expect(result.ok).toBe(false);
  expect(result.exitCode).toBe(1);
  expect(result.error).toMatch(diagnostic);
  expect(result.resourceSnapshot.callDepth).toBe(0);

  return result;
}

describe('Batch 15.4 - Java project and entry-point validation', () => {
  it('executes multiple source files with explicit entry selection', () => {
    expectOutput(undefined, '42\n', {
      entryFile: 'Main.java',
      sourceFiles: [
        {
          name: 'Helper.java',
          content: `
            class Helper {
              static int answer() { return 42; }
            }
          `,
        },
        {
          name: 'Main.java',
          content: main(
            'System.out.println(Helper.answer());'
          ),
        },
      ],
    });
  });

  it('passes explicit main arguments with correct array metadata', () => {
    expectOutput(
      main(`
        System.out.println(args.length);
        for (String arg : args) {
          System.out.println(arg);
        }
      `),
      '3\nfirst\n\nthird\n',
      { args: ['first', '', 'third'] }
    );
  });

  it('rejects invalid main argument types', () => {
    expectFailure(
      main(''),
      /main arguments must be a String array/,
      { args: 'invalid' }
    );

    expectFailure(
      main(''),
      /main arguments must be strings/,
      { args: [42] }
    );
  });

  it('rejects invalid input and source file descriptors', () => {
    for (const stdin of [42, 'x'.repeat(4097)]) {
      expectFailure(
        main(''), /stdin length limit/, { stdin }
      );
    }

    for (const sourceFiles of [
      {},
      [null],
      [{ name: 'Main.java', content: 42 }],
      Array.from({ length: 65 }, () => ({
        name: 'A.java', content: '',
      })),
    ]) {
      expectFailure(
        main(''), /Invalid Java source files/, { sourceFiles }
      );
    }
  });

  it('enforces individual and aggregate source byte limits', () => {
    expectFailure(
      'x'.repeat(12001),
      /source file.*exceeds/
    );

    expectFailure(
      '\u00e9'.repeat(6001),
      /source file.*exceeds/
    );

    expectFailure(undefined, /project exceeds/, {
      sourceFiles: Array.from({ length: 6 }, (_, index) => ({
        name: 'File' + index + '.java',
        content: ' '.repeat(11000),
      })),
    });
  });

  it('rejects ambiguous and invalid entry points', () => {
    expectFailure(`
      class A {
        public static void main(String[] a) {}
      }
      class B {
        public static void main(String[] a) {}
      }
    `, /Ambiguous Java entry point/);

    expectFailure(`
      class Main {
        static void main(String[] a) {}
      }
    `, /Expected public static void main/);

    expectFailure(
      main(''),
      /Expected public static void main/,
      { entryFile: 'Missing.java' }
    );

    expectOutput(`
      class Other {
        public static void main(String[] a) {
          System.out.println(7);
        }
      }
    `, '7\n');
  });
});

describe('Batch 15.4 - Java class validation', () => {
  it('rejects duplicate classes, fields and signatures', () => {
    const cases = [
      [
        'class A {} class A {}',
        /Duplicate class/,
      ],
      [
        'class A { int x; int x; }',
        /Duplicate field/,
      ],
      [
        'class A { void f() {} void f() {} }',
        /Duplicate signature/,
      ],
      [
        'class A { void f(int x, int x) {} }',
        /Duplicate parameter/,
      ],
    ];

    for (const [source, diagnostic] of cases) {
      expectFailure(source, diagnostic);
    }
  });

  it('rejects invalid inheritance and unsupported interfaces', () => {
    expectFailure(
      'class A extends B {} class B extends A {}',
      /Cyclic inheritance/
    );

    expectFailure(
      'class A extends Unknown {}',
      /unknown superclass/
    );

    expectFailure(
      'class A implements Runnable {}',
      /Interface implementations are unsupported/
    );

    expectFailure(
      'class A { int x; } class B extends A { int x; }',
      /Inherited field hiding/
    );
  });

  it('rejects reserved runtime class and variable names', () => {
    expectFailure(
      'class String {}',
      /Reserved educational class name/
    );

    expectFailure(
      'class Object {}',
      /Reserved educational class name/
    );

    expectFailure(
      main('int System = 1;'),
      /Reserved educational runtime name/
    );
  });

  it('rejects packages and unsupported imports', () => {
    expectFailure(
      'package example; ' + main(''),
      /Packages are unsupported/
    );

    expectFailure(
      'import java.time.LocalDate; ' + main(''),
      /Unsupported or disallowed Java import/
    );
  });
});

describe('Batch 15.4 - Object and field semantics', () => {
  it('initializes inherited static and instance fields in order', () => {
    expectOutput(`
      class Base {
        static int count = 4;
        int value = 7;
      }

      public class Main extends Base {
        static int next = count + 2;
        int extra = value + 1;

        public static void main(String[] args) {
          Main m = new Main();
          System.out.println(Main.next);
          System.out.println(m.value);
          System.out.println(m.extra);
          Main.next = 12;
          m.extra = 15;
          System.out.println(Main.next);
          System.out.println(m.extra);
        }
      }
    `, '6\n7\n8\n12\n15\n');
  });

  it('supports blank final fields assigned by constructors', () => {
    expectOutput(`
      class Item {
        final int value;

        Item(int x) {
          this.value = x;
        }
      }

      public class Main {
        public static void main(String[] args) {
          Item item = new Item(9);
          System.out.println(item.value);
        }
      }
    `, '9\n');
  });

  it('rejects final field reassignment and uninitialized locals', () => {
    expectFailure(`
      public class Main {
        final int value = 1;

        public static void main(String[] args) {
          Main m = new Main();
          m.value = 2;
        }
      }
    `, /final field/);

    expectFailure(
      main('int x; System.out.println(x);'),
      /not initialized/
    );
  });

  it('supports nested classes and constructor delegation', () => {
    expectOutput(`
      public class Main {
        static class Node {
          int value;

          Node() {
            this(11);
          }

          Node(int x) {
            value = x;
          }
        }

        public static void main(String[] args) {
          Node n = new Node();
          System.out.println(n.value);
        }
      }
    `, '11\n');
  });

  it('rejects recursive constructor delegation', () => {
    expectFailure(`
      public class Main {
        Main() {
          this(1);
        }

        Main(int x) {
          this();
        }

        public static void main(String[] args) {
          Main m = new Main();
        }
      }
    `, /Recursive constructor invocation/);
  });
});

describe('Batch 15.4 - Arrays and primitive operations', () => {
  it('supports partially allocated multidimensional arrays', () => {
    expectOutput(main(`
      int[][] matrix = new int[2][];
      System.out.println(matrix.length);
      System.out.println(matrix[0] == null);
      matrix[0] = new int[]{4, 8};
      System.out.println(matrix[0][1]);
    `), '2\ntrue\n8\n');
  });

  it('rejects negative dimensions and null boxed indices', () => {
    expectFailure(
      main('int[] a = new int[-1];'),
      /NegativeArraySizeException/
    );

    expectFailure(
      main(`
        Integer index = null;
        int[] a = {1, 2};
        System.out.println(a[index]);
      `),
      /NullPointerException/
    );
  });

  it('checks covariance with runtime array store protection', () => {
    expectOutput(main(`
      Object[] items = new String[2];
      items[0] = "valid";

      try {
        items[1] = Integer.valueOf(7);
      } catch (ArrayStoreException ex) {
        System.out.println("rejected");
      }

      System.out.println(items[0]);
      System.out.println(items[1] == null);
    `), 'rejected\nvalid\ntrue\n');
  });

  it('preserves compound narrowing and long update semantics', () => {
    expectOutput(main(`
      byte x = 127;
      x += 1;
      long n = 9L;
      System.out.println(n++);
      System.out.println(++n);
      int bits = 3;
      bits <<= 2;
      bits ^= 1;
      System.out.println(x);
      System.out.println(bits);
    `), '9\n11\n-128\n13\n');
  });

  it('preserves conditional promotion and short-circuit evaluation', () => {
    expectOutput(main(`
      int x = 0;

      boolean a = false && (++x > 0);
      boolean b = true || (++x > 0);

      double y = false ? 2 : 3.5;

      System.out.println(x);
      System.out.println(a);
      System.out.println(b);
      System.out.println(y);
    `), '0\nfalse\ntrue\n3.5\n');
  });
});

describe('Batch 15.4 - Control flow and exception handling', () => {
  it('handles expression-based for initialization and infinite-loop breaks', () => {
    expectOutput(main(`
      int x = 0;
      for (x = 1; x < 4; x++) {
        System.out.print(x);
      }

      for (;;) {
        x++;
        break;
      }

      System.out.println();
      System.out.println(x);
    `), '123\n5\n');
  });

  it('returns correctly from while, do-while and enhanced for loops', () => {
    expectOutput(`
      public class Main {
        static int fromWhile() {
          while (true) {
            return 1;
          }
        }

        static int fromDo() {
          do {
            return 2;
          } while (false);
        }

        static int fromEach() {
          for (int v : new int[]{3, 4}) {
            return v;
          }
          return -1;
        }

        public static void main(String[] args) {
          System.out.println(fromWhile());
          System.out.println(fromDo());
          System.out.println(fromEach());
        }
      }
    `, '1\n2\n3\n');
  });

  it('preserves default-case fallthrough and return behavior', () => {
    expectOutput(`
      public class Main {
        static int value(int n) {
          switch (n) {
            case 1:
              return 10;
            default:
              return 20;
          }
        }

        public static void main(String[] args) {
          System.out.println(value(1));
          System.out.println(value(9));

          switch (8) {
            default:
              System.out.print("a");
            case 2:
              System.out.print("b");
              break;
          }

          System.out.println();
        }
      }
    `, '10\n20\nab\n');
  });

  it('executes finally and selects compatible exception handlers', () => {
    expectOutput(main(`
      try {
        throw new IllegalArgumentException("invalid");
      } catch (NullPointerException ex) {
        System.out.println("wrong");
      } catch (RuntimeException ex) {
        System.out.println(ex.getMessage());
      } finally {
        System.out.println("finally");
      }
    `), 'invalid\nfinally\n');
  });

  it('preserves finally output when an exception escapes', () => {
    const result = expectFailure(main(`
      try {
        throw new IllegalStateException("escaped");
      } catch (NullPointerException ex) {
        System.out.println("wrong");
      } finally {
        System.out.println("cleanup");
      }
    `), /IllegalStateException: escaped/);

    expect(result.stdout).toBe('cleanup\n');
  });

  it('rejects invalid loop controls and exception handler types', () => {
    expectFailure(
      main('break;'),
      /Loop control used outside a loop/
    );

    expectFailure(
      main('continue;'),
      /Loop control used outside a loop/
    );

    expectFailure(
      main('try {} catch (String ex) {}'),
      /catch requires an exception type/
    );
  });

  it('rejects invalid returns and constructor delegation placement', () => {
    expectFailure(`
      class Main {
        int f() { return; }
        public static void main(String[] args) {}
      }
    `, /Missing return value/);

    expectFailure(`
      class Main {
        Main() {
          int x = 1;
          this(2);
        }

        Main(int x) {}

        public static void main(String[] args) {}
      }
    `, /Constructor delegation must be the first/);
  });
});

describe('Batch 15.4 - Runtime limits and diagnostics', () => {
  it('preserves independent stdout and stderr streams', () => {
    const result = expectOutput(main(`
      System.out.print("out");
      System.err.println("error");
      System.out.println();
    `), 'out\n');

    expect(result.stderr).toBe('error\n');
  });

  it('enforces combined stdout and stderr output limits', () => {
    const result = expectFailure(
      main(`
        System.out.print("1234");
        System.err.print("5678");
      `),
      /output limit exceeded/,
      { maxOutputChars: 6 }
    );

    expect(result.stdout).toBe('1234');
  });

  it('does not allow exception handlers to bypass instruction limits', () => {
    const result = expectFailure(
      main(`
        try {
          while (true) {}
        } catch (Exception ex) {
          System.out.println("caught");
        }
      `),
      /instruction limit exceeded/,
      { maxInstructions: 500 }
    );

    expect(result.stdout).not.toContain('caught');
  });

  it('rejects invalid execution limit parameters', () => {
    for (const options of [
      { timeoutMs: NaN },
      { timeoutMs: Infinity },
      { maxInstructions: -1 },
      { maxOutputChars: -1 },
    ]) {
      expectFailure(
        main(''),
        /Invalid Java execution limit/,
        options
      );
    }
  });

  it('rejects invalid console calls and unsupported Math methods', () => {
    expectFailure(
      main('System.out.print();'),
      /Invalid console argument count/
    );

    expectFailure(
      main('System.out.println(1, 2);'),
      /Invalid console argument count/
    );

    expectFailure(
      main('Math.random();'),
      /Unsupported Math method/
    );
  });
});

describe('Batch 15.4 - Java parser structure and limits', () => {
  it('retains package, import, inheritance and interface metadata', () => {
    const ast = parseJava(`
      package example.demo;
      import java.util.List;

      public class Sample<T>
        extends Parent<T>
        implements First, Second {
        private int x = 1, y = 2;
      }
    `);

    expect(ast.packageName).toBe('example.demo');
    expect(ast.imports[0].path).toBe('java.util.List');

    expect(ast.classes[0]).toMatchObject({
      name: 'Sample',
      superClass: 'Parent',
      interfaces: ['First', 'Second'],
    });

    expect(ast.classes[0].members.map(m => m.name))
      .toEqual(['x', 'y']);
  });

  it('distinguishes grouped expressions from casts', () => {
    const ast = parseJava(main(`
      int x = (1 + 2) * 3;
      int y = (int) 2.5;
      int z = (x) + y;
    `));

    const statements = ast.classes[0].members[0].body.body;

    expect(statements[0].declarations[0].init)
      .toMatchObject({
        type: 'BinaryExpression',
        operator: '*',
      });

    expect(statements[1].declarations[0].init)
      .toMatchObject({
        type: 'CastExpression',
        targetType: { name: 'int' },
      });

    expect(statements[2].declarations[0].init.type)
      .toBe('BinaryExpression');
  });

  it('rejects invalid allocation dimensions and void fields', () => {
    for (const [source, diagnostic] of [
      [
        main('int[][] a = new int[][2];'),
        /after an empty dimension/,
      ],
      [
        main('int[] a = new int[];'),
        /Array dimension missing/,
      ],
      [
        main('int a = new int;'),
        /Expected constructor or array dimensions/,
      ],
      [
        'class A { void value; }',
        /Field cannot have void type/,
      ],
    ]) {
      expect(() => parseJava(source)).toThrow(diagnostic);
    }
  });

  it('rejects malformed blocks, switches and try statements', () => {
    for (const [source, diagnostic] of [
      [
        'class A {',
        /Unclosed class declaration/,
      ],
      [
        'class A { void f() {',
        /Unclosed block/,
      ],
      [
        main('switch (1) { int x = 2; }'),
        /Expected "case" or "default"/,
      ],
      [
        main('try {}'),
        /requires catch or finally/,
      ],
    ]) {
      expect(() => parseJava(source)).toThrow(diagnostic);
    }
  });

  it('enforces postfix and binary expression chain limits', () => {
    expect(() => parseJava(
      main('x' + '.value'.repeat(65) + ';')
    )).toThrow(/Expression chain limit/);

    expect(() => parseJava(
      main('int x = ' + Array(67).fill('1').join('+') + ';')
    )).toThrow(/Binary expression chain limit/);
  });

  it('preserves diagnostic positions for malformed declarations', () => {
    try {
      parseJava('class Main {\n  int _;\n}');
      throw new Error('Expected parser rejection');
    } catch (error) {
      expect(error).toBeInstanceOf(JavaParseError);
      expect(error.line).toBe(2);
      expect(error.column).toBe(7);
      expect(error.message).toMatch(/Reserved identifier/);
    }
  });
});
