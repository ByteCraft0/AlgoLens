import { describe, it, expect } from 'vitest';

import {
  executeEducationalJava,
  JAVA_INTERPRETER_LIMITS,
} from '../execution/java/javaInterpreter.js';

const program = body => `
public class Main {
  public static void main(String[] args) {
    ${body}
  }
}
`;

const run = body =>
  executeEducationalJava({ source: program(body) });

describe('P08.22 Core Educational Java Interpreter', () => {
  it.each([
    ['hello world',
      'System.out.println("Hello, AlgoLens!");',
      'Hello, AlgoLens!\n'],

    ['print and println',
      'System.out.print("A"); System.out.println("B");',
      'AB\n'],

    ['empty println',
      'System.out.println();',
      '\n'],

    ['integer arithmetic',
      'System.out.println(2 + 3 * 4);',
      '14\n'],

    ['integer division',
      'System.out.println(5 / 2);',
      '2\n'],

    ['negative division',
      'System.out.println(-5 / 2);',
      '-2\n'],

    ['integer overflow',
      'System.out.println(2147483647 + 1);',
      '-2147483648\n'],

    ['long arithmetic',
      'System.out.println(9007199254740993L + 1L);',
      '9007199254740994\n'],

    ['character output',
      "System.out.println('A');",
      'A\n'],

    ['boolean output',
      'System.out.println(true);',
      'true\n'],

    ['null output',
      'System.out.println(null);',
      'null\n'],

    ['local variables',
      'int x = 42; System.out.println(x);',
      '42\n'],

    ['assignment',
      'int x = 1; x = 5; System.out.println(x);',
      '5\n'],

    ['compound assignment',
      'int x = 5; x += 3; System.out.println(x);',
      '8\n'],

    ['prefix increment',
      'int x = 1; System.out.println(++x);',
      '2\n'],

    ['postfix increment',
      'int x = 1; System.out.println(x++); System.out.println(x);',
      '1\n2\n'],

    ['if and else',
      'if (3 > 2) System.out.println(1); else System.out.println(0);',
      '1\n'],

    ['while loop',
      'int i = 0; while (i < 3) { System.out.println(i); i++; }',
      '0\n1\n2\n'],

    ['do-while loop',
      'int i = 0; do { i++; } while (i < 3); System.out.println(i);',
      '3\n'],

    ['for-loop summation',
      'int sum = 0; for (int i = 1; i <= 10; i++) { sum += i; } System.out.println(sum);',
      '55\n'],

    ['nested loops',
      'int n = 0; for (int i = 0; i < 3; i++) { for (int j = 0; j < 4; j++) { n++; } } System.out.println(n);',
      '12\n'],

    ['break',
      'int i = 0; while (true) { if (i == 3) break; i++; } System.out.println(i);',
      '3\n'],

    ['continue',
      'int sum = 0; for (int i = 0; i < 5; i++) { if (i == 2) continue; sum += i; } System.out.println(sum);',
      '8\n'],

    ['blank final initialization',
      'final int x; x = 7; System.out.println(x);',
      '7\n'],

    ['boolean negation',
      'System.out.println(!false);',
      'true\n'],

    ['boolean equality',
      'System.out.println(true == false);',
      'false\n'],

    ['short circuit AND',
      'System.out.println(false && (1 / 0 == 1));',
      'false\n'],

    ['short circuit OR',
      'System.out.println(true || (1 / 0 == 1));',
      'true\n'],

    ['return from main',
      'if (true) return; System.out.println(5);',
      ''],

    ['child scope assignment',
      'int x = 1; { x = 9; } System.out.println(x);',
      '9\n'],
  ])('executes %s', (_name, source, expected) => {
    const result = run(source);

    expect(result.error).toBeNull();
    expect(result.ok).toBe(true);
    expect(result.stdout).toBe(expected);
    expect(result.exitCode).toBe(0);
  });

  it.each([
    ['division by zero',
      'System.out.println(1 / 0);',
      /by zero/],

    ['invalid condition',
      'if (1) {}',
      /boolean/],

    ['uninitialized variable',
      'int x; System.out.println(x);',
      /not initialized/],

    ['unknown variable',
      'System.out.println(x);',
      /Unknown variable/],

    ['incompatible assignment',
      'int x = 3.5;',
      /implicitly convert/],

    ['final reassignment',
      'final int x = 1; x = 2;',
      /final variable/],

    ['duplicate declaration',
      'int x = 1; int x = 2;',
      /already declared/],

    ['overlapping declaration',
      'int x = 1; { int x = 2; }',
      /already declared/],

    ['out-of-scope variable',
      '{ int x = 1; } System.out.println(x);',
      /Unknown variable/],

    ['break outside loop',
      'break;',
      /outside a loop/],

    ['continue outside loop',
      'continue;',
      /outside a loop/],

    ['invalid return',
      'return 5;',
      /cannot return a value/],

    ['unsupported class allocation',
      'UnknownClass x = new UnknownClass();',
      /Unsupported or unknown class/],

    ['unsupported call',
      'Math.random();',
      /Unsupported Math method/],

    ['unsupported branch before execution',
      'System.out.println(1); if (false) Math.random();',
      /Unsupported Math method/],

    ['unsupported member access',
      'System.out.println(System.out);',
      /System\.out\/err/],

    ['invalid console arguments',
      'System.out.println(1, 2);',
      /argument count/],

    ['reserved runtime name',
      'int System = 1;',
      /Reserved educational runtime name/],

    ['disallowed host class',
      'Socket s = new Socket();',
      /Unsupported or unknown class/],
  ])('rejects %s', (_name, source, expected) => {
    const result = run(source);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(expected);
    expect(result.exitCode).toBe(1);
  });

  it('rejects unsupported syntax before producing output', () => {
    const result = run(
      'System.out.println(1); if (false) Math.random();'
    );

    expect(result.ok).toBe(false);
    expect(result.stdout).toBe('');
  });

  it('rejects disallowed imports', () => {
    const result = executeEducationalJava({
      source: 'import java.net.*;' + program(''),
    });

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/disallowed Java import/);
  });

  it('requires the expected entry point', () => {
    const result = executeEducationalJava({
      source: 'class Main {}',
    });

    expect(result.ok).toBe(false);
  });

  it('enforces bounded execution', () => {
    const result = run('while (true) {}');

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(
      /instruction limit|deadline/
    );
  });

  it('enforces the output budget', () => {
    const result = run(`
      for (int i = 0; i < 20000; i++) {
        System.out.println("abcdefghij");
      }
    `);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/output limit/);

    expect(result.stdout.length).toBeLessThanOrEqual(
      JAVA_INTERPRETER_LIMITS.MAX_OUTPUT_CHARS
    );
  });

  it('produces deterministic output and instruction counts', () => {
    const source = 'int x = 5; System.out.println(x * x);';
    const a = run(source);
    const b = run(source);

    expect(a.stdout).toBe(b.stdout);
    expect(a.instructionsExecuted)
      .toBe(b.instructionsExecuted);
  });

  it('reports diagnostic source locations', () => {
    const result = run('System.out.println(missing);');

    expect(result.ok).toBe(false);
    expect(result.line).toBeGreaterThan(0);
    expect(result.column).toBeGreaterThan(0);
  });
});