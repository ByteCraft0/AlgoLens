/**
 * @file parser.js
 * Recursive-descent AST parser for the P07 restricted educational JavaScript subset.
 * Produces clean AST nodes with source line/column metadata.
 */

import { FORBIDDEN_IDENTIFIERS } from './limits.js';
import { TokenType } from './tokenizer.js';

export function parseTokens(tokens) {
  let pos = 0;

  const peek = (offset = 0) => tokens[pos + offset] || tokens[tokens.length - 1];
  const consume = () => {
    const tok = tokens[pos];
    pos += 1;
    return tok;
  };
  const match = (type, value = undefined) => {
    const tok = peek();
    if (tok.type !== type) return false;
    if (value !== undefined && tok.value !== value) return false;
    return true;
  };
  const expect = (type, value, message) => {
    const tok = peek();
    if (tok.type !== type || (value !== undefined && tok.value !== value)) {
      throw new Error(`${message} (line ${tok.line}, got "${tok.value ?? tok.type}")`);
    }
    return consume();
  };
  const consumeOptionalSemi = () => {
    if (match(TokenType.PUNCTUATION, ';')) consume();
  };

  function parseProgram() {
    const body = [];
    while (!match(TokenType.EOF)) {
      body.push(parseStatement());
    }
    return { type: 'Program', body };
  }

  function parseStatement() {
    if (match(TokenType.KEYWORD, 'function')) return parseFunctionDeclaration();
    if (match(TokenType.KEYWORD, 'let') || match(TokenType.KEYWORD, 'const') || match(TokenType.KEYWORD, 'var')) {
      return parseVariableDeclaration();
    }
    if (match(TokenType.KEYWORD, 'if')) return parseIfStatement();
    if (match(TokenType.KEYWORD, 'while')) return parseWhileStatement();
    if (match(TokenType.KEYWORD, 'for')) return parseForStatement();
    if (match(TokenType.KEYWORD, 'return')) return parseReturnStatement();
    if (match(TokenType.KEYWORD, 'break')) {
      const tok = consume();
      consumeOptionalSemi();
      return { type: 'BreakStatement', line: tok.line };
    }
    if (match(TokenType.KEYWORD, 'continue')) {
      const tok = consume();
      consumeOptionalSemi();
      return { type: 'ContinueStatement', line: tok.line };
    }
    if (match(TokenType.PUNCTUATION, '{')) return parseBlockStatement();

    const expr = parseExpression();
    consumeOptionalSemi();
    return { type: 'ExpressionStatement', expression: expr, line: expr.line };
  }

  function parseBlockStatement() {
    const open = expect(TokenType.PUNCTUATION, '{', 'Expected "{"');
    const body = [];
    while (!match(TokenType.PUNCTUATION, '}')) {
      if (match(TokenType.EOF)) {
        throw new Error(`Unclosed block "{" starting at line ${open.line}.`);
      }
      body.push(parseStatement());
    }
    consume();
    return { type: 'BlockStatement', body, line: open.line };
  }

  function parseFunctionDeclaration() {
    const kw = consume();
    const idTok = expect(TokenType.IDENTIFIER, undefined, 'Expected function name');
    if (FORBIDDEN_IDENTIFIERS.has(idTok.value)) {
      throw new Error(`Forbidden identifier "${idTok.value}" at line ${idTok.line}.`);
    }
    expect(TokenType.PUNCTUATION, '(', 'Expected "(" after function name');
    const params = [];
    while (!match(TokenType.PUNCTUATION, ')')) {
      const p = expect(TokenType.IDENTIFIER, undefined, 'Expected parameter name');
      if (FORBIDDEN_IDENTIFIERS.has(p.value)) {
        throw new Error(`Forbidden parameter name "${p.value}" at line ${p.line}.`);
      }
      params.push(p.value);
      if (match(TokenType.PUNCTUATION, ',')) consume();
      else break;
    }
    expect(TokenType.PUNCTUATION, ')', 'Expected ")" after parameters');
    const body = parseBlockStatement();
    return { type: 'FunctionDeclaration', name: idTok.value, params, body, line: kw.line };
  }

  function parseVariableDeclaration(requireSemi = true) {
    const kw = consume();
    const idTok = expect(TokenType.IDENTIFIER, undefined, 'Expected variable name');
    if (FORBIDDEN_IDENTIFIERS.has(idTok.value)) {
      throw new Error(`Forbidden identifier "${idTok.value}" at line ${idTok.line}.`);
    }
    let init = null;
    if (match(TokenType.OPERATOR, '=')) {
      consume();
      init = parseExpression();
    } else if (kw.value === 'const') {
      throw new Error(`Missing initializer in const declaration "${idTok.value}" at line ${idTok.line}.`);
    }
    if (requireSemi) consumeOptionalSemi();
    return { type: 'VariableDeclaration', kind: kw.value, name: idTok.value, init, line: kw.line };
  }

  function parseIfStatement() {
    const kw = consume();
    expect(TokenType.PUNCTUATION, '(', 'Expected "(" after if');
    const test = parseExpression();
    expect(TokenType.PUNCTUATION, ')', 'Expected ")" after if condition');
    const consequent = match(TokenType.PUNCTUATION, '{') ? parseBlockStatement() : parseStatement();
    let alternate = null;
    if (match(TokenType.KEYWORD, 'else')) {
      consume();
      alternate = match(TokenType.PUNCTUATION, '{') ? parseBlockStatement() : parseStatement();
    }
    return { type: 'IfStatement', test, consequent, alternate, line: kw.line };
  }

  function parseWhileStatement() {
    const kw = consume();
    expect(TokenType.PUNCTUATION, '(', 'Expected "(" after while');
    const test = parseExpression();
    expect(TokenType.PUNCTUATION, ')', 'Expected ")" after while condition');
    const body = match(TokenType.PUNCTUATION, '{') ? parseBlockStatement() : parseStatement();
    return { type: 'WhileStatement', test, body, line: kw.line };
  }

  function parseForStatement() {
    const kw = consume();
    expect(TokenType.PUNCTUATION, '(', 'Expected "(" after for');
    let init = null;
    if (!match(TokenType.PUNCTUATION, ';')) {
      if (match(TokenType.KEYWORD, 'let') || match(TokenType.KEYWORD, 'var')) {
        init = parseVariableDeclaration(false);
      } else {
        init = parseExpression();
      }
    }
    expect(TokenType.PUNCTUATION, ';', 'Expected ";" after for initializer');
    let test = null;
    if (!match(TokenType.PUNCTUATION, ';')) {
      test = parseExpression();
    }
    expect(TokenType.PUNCTUATION, ';', 'Expected ";" after for condition');
    let update = null;
    if (!match(TokenType.PUNCTUATION, ')')) {
      update = parseExpression();
    }
    expect(TokenType.PUNCTUATION, ')', 'Expected ")" after for update');
    const body = match(TokenType.PUNCTUATION, '{') ? parseBlockStatement() : parseStatement();
    return { type: 'ForStatement', init, test, update, body, line: kw.line };
  }

  function parseReturnStatement() {
    const kw = consume();
    let argument = null;
    if (!match(TokenType.PUNCTUATION, ';') && !match(TokenType.PUNCTUATION, '}') && !match(TokenType.EOF)) {
      if (peek().line === kw.line) {
        argument = parseExpression();
      }
    }
    consumeOptionalSemi();
    return { type: 'ReturnStatement', argument, line: kw.line };
  }

  function parseExpression() {
    return parseAssignment();
  }

  function parseAssignment() {
    const left = parseLogicalOr();
    if (
      match(TokenType.OPERATOR, '=') ||
      match(TokenType.OPERATOR, '+=') ||
      match(TokenType.OPERATOR, '-=') ||
      match(TokenType.OPERATOR, '*=') ||
      match(TokenType.OPERATOR, '/=')
    ) {
      const op = consume();
      const right = parseAssignment();
      if (left.type !== 'Identifier' && left.type !== 'MemberExpression') {
        throw new Error(`Invalid assignment target at line ${op.line}.`);
      }
      return { type: 'AssignmentExpression', operator: op.value, left, right, line: op.line };
    }
    return left;
  }

  function parseLogicalOr() {
    let expr = parseLogicalAnd();
    while (match(TokenType.OPERATOR, '||')) {
      const op = consume();
      expr = { type: 'LogicalExpression', operator: op.value, left: expr, right: parseLogicalAnd(), line: op.line };
    }
    return expr;
  }

  function parseLogicalAnd() {
    let expr = parseEquality();
    while (match(TokenType.OPERATOR, '&&')) {
      const op = consume();
      expr = { type: 'LogicalExpression', operator: op.value, left: expr, right: parseEquality(), line: op.line };
    }
    return expr;
  }

  function parseEquality() {
    let expr = parseComparison();
    while (
      match(TokenType.OPERATOR, '===') ||
      match(TokenType.OPERATOR, '!==') ||
      match(TokenType.OPERATOR, '==') ||
      match(TokenType.OPERATOR, '!=')
    ) {
      const op = consume();
      expr = { type: 'BinaryExpression', operator: op.value, left: expr, right: parseComparison(), line: op.line };
    }
    return expr;
  }

  function parseComparison() {
    let expr = parseAdditive();
    while (
      match(TokenType.OPERATOR, '<') ||
      match(TokenType.OPERATOR, '<=') ||
      match(TokenType.OPERATOR, '>') ||
      match(TokenType.OPERATOR, '>=')
    ) {
      const op = consume();
      expr = { type: 'BinaryExpression', operator: op.value, left: expr, right: parseAdditive(), line: op.line };
    }
    return expr;
  }

  function parseAdditive() {
    let expr = parseMultiplicative();
    while (match(TokenType.OPERATOR, '+') || match(TokenType.OPERATOR, '-')) {
      const op = consume();
      expr = { type: 'BinaryExpression', operator: op.value, left: expr, right: parseMultiplicative(), line: op.line };
    }
    return expr;
  }

  function parseMultiplicative() {
    let expr = parseUnary();
    while (match(TokenType.OPERATOR, '*') || match(TokenType.OPERATOR, '/') || match(TokenType.OPERATOR, '%')) {
      const op = consume();
      expr = { type: 'BinaryExpression', operator: op.value, left: expr, right: parseUnary(), line: op.line };
    }
    return expr;
  }

  function parseUnary() {
    if (match(TokenType.OPERATOR, '!') || match(TokenType.OPERATOR, '-') || match(TokenType.OPERATOR, '+')) {
      const op = consume();
      return { type: 'UnaryExpression', operator: op.value, argument: parseUnary(), line: op.line };
    }
    if (match(TokenType.OPERATOR, '++') || match(TokenType.OPERATOR, '--')) {
      const op = consume();
      const arg = parseUnary();
      return { type: 'UpdateExpression', operator: op.value, argument: arg, prefix: true, line: op.line };
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let expr = parsePrimary();
    while (true) {
      if (match(TokenType.PUNCTUATION, '(')) {
        const open = consume();
        const args = [];
        while (!match(TokenType.PUNCTUATION, ')')) {
          args.push(parseExpression());
          if (match(TokenType.PUNCTUATION, ',')) consume();
          else break;
        }
        expect(TokenType.PUNCTUATION, ')', 'Expected ")" after arguments');
        expr = { type: 'CallExpression', callee: expr, args, line: open.line };
        continue;
      }
      if (match(TokenType.PUNCTUATION, '[')) {
        const open = consume();
        const property = parseExpression();
        expect(TokenType.PUNCTUATION, ']', 'Expected "]" after index');
        expr = { type: 'MemberExpression', object: expr, property, computed: true, line: open.line };
        continue;
      }
      if (match(TokenType.PUNCTUATION, '.')) {
        const dot = consume();
        const prop = expect(TokenType.IDENTIFIER, undefined, 'Expected property name after "."');
        if (FORBIDDEN_IDENTIFIERS.has(prop.value)) {
          throw new Error(`Forbidden property access ".${prop.value}" at line ${prop.line}.`);
        }
        expr = {
          type: 'MemberExpression',
          object: expr,
          property: { type: 'Identifier', name: prop.value, line: prop.line },
          computed: false,
          line: dot.line,
        };
        continue;
      }
      if (match(TokenType.OPERATOR, '++') || match(TokenType.OPERATOR, '--')) {
        const op = consume();
        expr = { type: 'UpdateExpression', operator: op.value, argument: expr, prefix: false, line: op.line };
        continue;
      }
      break;
    }
    return expr;
  }

  function parsePrimary() {
    const tok = peek();
    if (
      tok.type === TokenType.NUMBER ||
      tok.type === TokenType.STRING ||
      tok.type === TokenType.BOOLEAN ||
      tok.type === TokenType.NULL ||
      tok.type === TokenType.UNDEFINED
    ) {
      consume();
      return { type: 'Literal', value: tok.value, line: tok.line };
    }

    if (tok.type === TokenType.IDENTIFIER) {
      consume();
      if (FORBIDDEN_IDENTIFIERS.has(tok.value)) {
        throw new Error(`Forbidden identifier "${tok.value}" at line ${tok.line}.`);
      }
      return { type: 'Identifier', name: tok.value, line: tok.line };
    }

    if (match(TokenType.PUNCTUATION, '[')) {
      const open = consume();
      const elements = [];
      while (!match(TokenType.PUNCTUATION, ']')) {
        elements.push(parseExpression());
        if (match(TokenType.PUNCTUATION, ',')) consume();
        else break;
      }
      expect(TokenType.PUNCTUATION, ']', 'Expected "]" after array literal');
      return { type: 'ArrayExpression', elements, line: open.line };
    }

    if (match(TokenType.PUNCTUATION, '(')) {
      consume();
      const expr = parseExpression();
      expect(TokenType.PUNCTUATION, ')', 'Expected ")" after expression');
      return expr;
    }

    throw new Error(`Unexpected token "${tok.value ?? tok.type}" at line ${tok.line}.`);
  }

  return parseProgram();
}
