import { describe, it, expect } from 'vitest';

import {
  parseJava,
  JavaParseError,
} from '../execution/java/javaParser.js';

const program = body => `
  public class Main {
    public static void main(String[] args) {
      ${body}
    }
  }
`;

const statements = body =>
  parseJava(program(body))
    .classes[0].members[0].body.body;

describe('P08.22 Educational Java Parser', () => {
  it('parses Main and its entry method', () => {
    const ast = parseJava(program(''));

    expect(ast.type).toBe('CompilationUnit');
    expect(ast.classes[0].name).toBe('Main');

    const main = ast.classes[0].members[0];

    expect(main.name).toBe('main');
    expect(main.modifiers).toEqual(['public', 'static']);
    expect(main.returnType.name).toBe('void');
    expect(main.params[0].declaredType.dimensions).toBe(1);
  });

  it('parses typed variables', () => {
    const [stmt] = statements('int x = 42;');

    expect(stmt.type).toBe('VariableDeclaration');
    expect(stmt.declaredType.name).toBe('int');
    expect(stmt.declarations[0].name).toBe('x');
  });

  it('preserves arithmetic precedence', () => {
    const [stmt] = statements('int x = 2 + 3 * 4;');
    const expr = stmt.declarations[0].init;

    expect(expr.operator).toBe('+');
    expect(expr.right.operator).toBe('*');
  });

  it('handles parenthesized expressions', () => {
    const [stmt] = statements('int x = (2 + 3) * 4;');
    const expr = stmt.declarations[0].init;

    expect(expr.operator).toBe('*');
    expect(expr.left.operator).toBe('+');
  });

  it('parses multiple variable declarations', () => {
    const [stmt] = statements('int a = 1, b = 2;');

    expect(stmt.declarations.map(d => d.name))
      .toEqual(['a', 'b']);
  });

  it('parses final local variables', () => {
    const [stmt] = statements('final int x = 1;');

    expect(stmt.isFinal).toBe(true);
  });

  it('parses console method calls', () => {
    const [stmt] = statements(
      'System.out.println("Hello");'
    );

    expect(stmt.expression.type).toBe('CallExpression');
    expect(stmt.expression.callee.property).toBe('println');
    expect(stmt.expression.args[0].value).toBe('Hello');
  });

  it('parses if and else branches', () => {
    const [stmt] = statements(
      'if (x > 0) x++; else x--;'
    );

    expect(stmt.type).toBe('IfStatement');
    expect(stmt.alternate.type).toBe('ExpressionStatement');
  });

  it('parses while loops', () => {
    const [stmt] = statements(
      'while (x < 10) { x++; }'
    );

    expect(stmt.type).toBe('WhileStatement');
  });

  it('parses do-while loops', () => {
    const [stmt] = statements(
      'do { x++; } while (x < 10);'
    );

    expect(stmt.type).toBe('DoWhileStatement');
  });

  it('parses classic for loops', () => {
    const [stmt] = statements(
      'for (int i = 0; i < 5; i++) {}'
    );

    expect(stmt.type).toBe('ForStatement');
    expect(stmt.init.type).toBe('VariableDeclaration');
    expect(stmt.update[0].type).toBe('UpdateExpression');
  });

  it('parses multiple for-loop updates', () => {
    const [stmt] = statements(
      'for (int i = 0, j = 9; i < j; i++, j--) {}'
    );

    expect(stmt.update).toHaveLength(2);
  });

  it('parses break and continue syntax', () => {
    const [stmt] = statements(
      'while (true) { break; continue; }'
    );

    expect(stmt.body.body.map(n => n.type)).toEqual([
      'BreakStatement',
      'ContinueStatement',
    ]);
  });

  it('parses array initializers', () => {
    const [stmt] = statements(
      'int[] a = {1, 2, 3};'
    );

    expect(stmt.declaredType.dimensions).toBe(1);
    expect(stmt.declarations[0].init.elements)
      .toHaveLength(3);
  });

  it('parses multidimensional allocation', () => {
    const [stmt] = statements(
      'int[][] a = new int[2][3];'
    );

    expect(stmt.declarations[0].init.dimensions)
      .toHaveLength(2);
  });

  it('parses indexed assignment', () => {
    const [stmt] = statements('a[0] = 9;');

    expect(stmt.expression.type)
      .toBe('AssignmentExpression');

    expect(stmt.expression.left.type)
      .toBe('IndexExpression');
  });

  it('parses constructor calls', () => {
    const [stmt] = statements(
      'Node n = new Node(5);'
    );

    expect(stmt.declarations[0].init.type)
      .toBe('NewObjectExpression');
  });

  it('parses classes, fields and constructors', () => {
    const ast = parseJava(`
      class Node {
        int value;

        Node(int value) {
          this.value = value;
        }
      }
    `);

    expect(ast.classes[0].members.map(n => n.type))
      .toEqual([
        'FieldDeclaration',
        'ConstructorDeclaration',
      ]);
  });

  it('parses inheritance declarations', () => {
    const ast = parseJava(
      'class Child extends Parent {}'
    );

    expect(ast.classes[0].superClass).toBe('Parent');
  });

  it('parses import declarations', () => {
    const ast = parseJava(
      'import java.util.*; class Main {}'
    );

    expect(ast.imports[0].path).toBe('java.util.*');
  });

  it('parses return expressions', () => {
    const ast = parseJava(
      'class Main { static int sum() { return 1 + 2; } }'
    );

    expect(ast.classes[0].members[0].body.body[0].type)
      .toBe('ReturnStatement');
  });

  it('parses conditional expressions', () => {
    const [stmt] = statements(
      'int x = a > b ? a : b;'
    );

    expect(stmt.declarations[0].init.type)
      .toBe('ConditionalExpression');
  });

  it('parses assignment right associatively', () => {
    const [stmt] = statements('a = b = 3;');

    expect(stmt.expression.right.type)
      .toBe('AssignmentExpression');
  });

  it('rejects missing semicolons', () => {
    expect(() => statements('int x = 1'))
      .toThrow(JavaParseError);
  });

  it('rejects invalid assignment targets', () => {
    expect(() => statements('1 = 2;'))
      .toThrow(/Invalid assignment target/);
  });

  it('rejects incomplete classes', () => {
    expect(() => parseJava('class Main {'))
      .toThrow(JavaParseError);
  });

  it('rejects unsupported lambda syntax', () => {
    expect(() => statements('x -> x + 1;'))
      .toThrow(JavaParseError);
  });

  it('does not interpret string values as syntax', () => {
    const [stmt] = statements('String x = "(";');

    expect(stmt.declarations[0].init.value).toBe('(');
  });

  it('enforces parser nesting limits', () => {
    const deep = '('.repeat(200) +
      '1' + ')'.repeat(200);

    expect(() => statements(`int x = ${deep};`))
      .toThrow(/nesting limit/);
  });

  it('bounds long binary expression chains', () => {
    const expr = Array(200).fill('1').join('+');

    expect(() => statements(`int x = ${expr};`))
      .toThrow(/chain limit/);
  });

  it('preserves error source locations', () => {
    try {
      parseJava('class Main {\n  int x = ;\n}');
      throw new Error('Expected parser rejection');
    } catch (error) {
      expect(error).toBeInstanceOf(JavaParseError);
      expect(error.line).toBe(2);
    }
  });
});