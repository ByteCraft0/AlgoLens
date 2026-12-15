import { tokenizeJava } from './javaTokenizer.js';

export const JAVA_PARSER_LIMITS = Object.freeze({
  MAX_NESTING: 64,
  MAX_AST_NODES: 12000,
});

const PRIMITIVES = new Set([
  'byte', 'short', 'int', 'long', 'float',
  'double', 'boolean', 'char',
]);

const MODIFIERS = new Set([
  'public', 'private', 'protected',
  'static', 'final',
]);

const PRECEDENCE = Object.freeze({
  '||': 1,
  '&&': 2,
  '|': 3,
  '^': 4,
  '&': 5,
  '==': 6,
  '!=': 6,
  '<': 7,
  '>': 7,
  '<=': 7,
  '>=': 7,
  '<<': 8,
  '>>': 8,
  '>>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
});

const ASSIGNMENTS = new Set([
  '=', '+=', '-=', '*=', '/=', '%=',
  '&=', '|=', '^=', '<<=', '>>=', '>>>=',
]);

export class JavaParseError extends Error {
  constructor(message, token) {
    super(
      `${message} (line ${token.line}, column ${token.column})`
    );
    this.name = 'JavaParseError';
    this.line = token.line;
    this.column = token.column;
  }
}

export function parseJava(source) {
  const tokens = tokenizeJava(source);
  let pos = 0;
  let depth = 0;
  let nodeCount = 0;

  const peek = (offset = 0) =>
    tokens[pos + offset] || tokens.at(-1);

  const syntaxToken = t =>
    ['KEYWORD', 'OPERATOR', 'PUNCTUATION']
      .includes(t.type);

  const at = value =>
    syntaxToken(peek()) && peek().value === value;

  const eof = () => peek().type === 'EOF';

  function fail(message, token = peek()) {
    throw new JavaParseError(message, token);
  }

  function consume() {
    if (eof()) fail('Unexpected end of source');
    return tokens[pos++];
  }

  function accept(value) {
    if (!at(value)) return false;
    consume();
    return true;
  }

  function expect(value) {
    if (!at(value)) fail(`Expected "${value}"`);
    return consume();
  }

  function identifier() {
    if (peek().type !== 'IDENTIFIER') {
      fail('Expected an identifier');
    }

    const token = consume();

    if (token.value === '_') {
      fail('Reserved identifier "_"', token);
    }

    return token.value;
  }

  function bounded(callback) {
    depth++;

    try {
      if (depth > JAVA_PARSER_LIMITS.MAX_NESTING) {
        fail('Parser nesting limit exceeded');
      }

      return callback();
    } finally {
      depth--;
    }
  }

  function node(type, token, properties = {}) {
    nodeCount++;

    if (nodeCount > JAVA_PARSER_LIMITS.MAX_AST_NODES) {
      fail('AST node limit exceeded', token);
    }

    return {
      type,
      line: token.line,
      column: token.column,
      ...properties,
    };
  }

  function modifiers() {
    const result = [];

    while (
      peek().type === 'KEYWORD' &&
      MODIFIERS.has(peek().value)
    ) {
      const token = consume();

      if (result.includes(token.value)) {
        fail('Duplicate modifier', token);
      }

      result.push(token.value);
    }

    return result;
  }

  function skipTypeArguments() {
    if (!at('<')) return null;
    consume(); // '<'
    const args = [];
    let angleDepth = 1;
    let current = '';
    while (angleDepth > 0 && !eof()) {
      const t = peek();
      if (t.type === 'OPERATOR' && t.value === '<') {
        angleDepth++;
        current += '<';
        consume();
      } else if (t.type === 'OPERATOR' && t.value === '>') {
        angleDepth--;
        consume();
        if (angleDepth === 0) {
          if (current) args.push(current.trim());
          break;
        }
        current += '>';
      } else if (t.type === 'OPERATOR' && t.value === '>>') {
        consume();
        if (angleDepth <= 2) {
          angleDepth -= 2;
          if (angleDepth < 0) {
            // Put back one '>' conceptually by failing if unmatched
            fail('Unexpected ">>" in type arguments', t);
          }
          if (current) args.push(current.trim());
          break;
        }
        angleDepth -= 2;
        current += '>>';
      } else if (t.type === 'PUNCTUATION' && t.value === ',' && angleDepth === 1) {
        if (current) args.push(current.trim());
        current = '';
        consume();
      } else if (t.type === 'PUNCTUATION' && ['{', '}', ';', '(', ')'].includes(t.value)) {
        fail('Malformed generic type arguments', t);
      } else {
        current += (current ? ' ' : '') + String(t.value);
        consume();
      }
    }
    if (angleDepth !== 0) {
      fail('Unterminated generic type arguments');
    }
    return args;
  }

  function parseType(allowVoid = false) {
    const start = peek();

    if (
      start.type !== 'IDENTIFIER' &&
      !(start.type === 'KEYWORD' &&
        PRIMITIVES.has(start.value)) &&
      !(allowVoid && at('void'))
    ) {
      fail('Expected a supported Java type');
    }

    const name = consume().value;
    const typeArgs = name !== 'void' && !PRIMITIVES.has(name) && at('<')
      ? skipTypeArguments()
      : null;
    let dimensions = 0;

    while (accept('[')) {
      expect(']');
      dimensions++;

      if (dimensions > 8) {
        fail('Array dimension limit exceeded');
      }
    }

    if (name === 'void' && dimensions > 0) {
      fail('Invalid void array type', start);
    }

    const props = {
      name,
      dimensions,
    };
    if (typeArgs) props.typeArgs = typeArgs;

    return node('JavaType', start, props);
  }

  function tryParseCast() {
    const savedPos = pos;
    const start = peek();
    if (!accept('(')) return null;

    const first = peek();
    const isPrimitive = first.type === 'KEYWORD' && PRIMITIVES.has(first.value);
    const isIdent = first.type === 'IDENTIFIER';

    if (!isPrimitive && !isIdent) {
      pos = savedPos;
      return null;
    }

    try {
      const targetType = parseType(false);
      if (!accept(')')) {
        pos = savedPos;
        return null;
      }

      const after = peek();
      if (!isPrimitive) {
        const canStartCastOperand =
          ['IDENTIFIER', 'NUMBER', 'STRING', 'CHAR', 'BOOLEAN', 'NULL'].includes(after.type) ||
          (syntaxToken(after) && ['this', 'super', 'new', '(', '!', '~', '++', '--'].includes(after.value));
        if (!canStartCastOperand) {
          pos = savedPos;
          return null;
        }
      }

      return node('CastExpression', start, {
        targetType,
        argument: unary(),
      });
    } catch {
      pos = savedPos;
      return null;
    }
  }

  function parsePrimary() {
    const start = peek();

    if (
      ['NUMBER', 'STRING', 'CHAR', 'BOOLEAN', 'NULL']
        .includes(start.type)
    ) {
      consume();

      return node('Literal', start, {
        literalType: start.type,
        value: start.value,
      });
    }

    if (at('(')) {
      const castNode = tryParseCast();
      if (castNode) return castNode;
      consume();
      const result = expression();
      expect(')');
      return result;
    }

    if (accept('new')) {
      const typeToken = peek();

      if (
        typeToken.type !== 'IDENTIFIER' &&
        !(typeToken.type === 'KEYWORD' &&
          PRIMITIVES.has(typeToken.value))
      ) {
        fail('Expected allocation type');
      }

      const name = consume().value;
      const typeArgs = !PRIMITIVES.has(name) && at('<') ? skipTypeArguments() : null;

      if (accept('(')) {
        const props = {
          className: name,
          args: argumentsList(),
        };
        if (typeArgs) props.typeArgs = typeArgs;
        return node('NewObjectExpression', start, props);
      }

      const dimensions = [];
      let emptyDims = 0;

      while (accept('[')) {
        if (dimensions.length + emptyDims >= 8) {
          fail('Array dimension limit exceeded');
        }

        if (at(']')) {
          consume();
          emptyDims++;
        } else {
          if (emptyDims > 0) {
            fail('Cannot specify array dimension after an empty dimension', peek());
          }
          dimensions.push(expression());
          expect(']');
        }
      }

      if (!dimensions.length && !emptyDims) {
        fail('Expected constructor or array dimensions');
      }

      if (emptyDims > 0 && dimensions.length === 0 && at('{')) {
        const init = initializer();
        return node('NewArrayExpression', start, {
          elementType: name,
          dimensions: [],
          emptyDimensions: emptyDims,
          initializer: init,
        });
      }

      if (emptyDims > 0 && dimensions.length === 0) {
        fail('Array dimension missing', start);
      }

      return node('NewArrayExpression', start, {
        elementType: name,
        dimensions,
        ...(emptyDims > 0 ? { emptyDimensions: emptyDims } : {}),
      });
    }

    if (accept('this')) {
      return node('ThisExpression', start);
    }

    if (accept('super')) {
      return node('SuperExpression', start);
    }

    if (start.type === 'IDENTIFIER') {
      return node('Identifier', start, {
        name: identifier(),
      });
    }

    fail('Unsupported or unexpected expression', start);
  }

  function argumentsList() {
    const args = [];

    if (!at(')')) {
      do {
        args.push(expression());
      } while (accept(','));
    }

    expect(')');
    return args;
  }

  function postfix() {
    let result = parsePrimary();
    let chainLength = 0;

    while (!eof()) {
      const start = peek();

      if (
        !['.', '[', '(', '++', '--']
          .some(value => at(value))
      ) break;

      if (++chainLength > JAVA_PARSER_LIMITS.MAX_NESTING) {
        fail('Expression chain limit exceeded');
      }

      if (accept('.')) {
        result = node('MemberExpression', start, {
          object: result,
          property: identifier(),
        });
      } else if (accept('[')) {
        const index = expression();
        expect(']');

        result = node('IndexExpression', start, {
          object: result,
          index,
        });
      } else if (accept('(')) {
        result = node('CallExpression', start, {
          callee: result,
          args: argumentsList(),
        });
      } else {
        return node('UpdateExpression', start, {
          operator: consume().value,
          argument: result,
          prefix: false,
        });
      }
    }

    return result;
  }

  function unary() {
    return bounded(() => {
      const start = peek();

      if (
        ['!', '~', '+', '-', '++', '--']
          .some(value => at(value))
      ) {
        const operator = consume().value;

        return node(
          ['++', '--'].includes(operator)
            ? 'UpdateExpression'
            : 'UnaryExpression',
          start,
          {
            operator,
            argument: unary(),
            prefix: true,
          }
        );
      }

      return postfix();
    });
  }

  function binary(minimum = 1) {
    return bounded(() => {
      let left = unary();
      let chainLength = 0;

      while (
        peek().type === 'OPERATOR' ||
        (peek().type === 'KEYWORD' && peek().value === 'instanceof')
      ) {
        const isInstanceof = peek().type === 'KEYWORD' && peek().value === 'instanceof';
        const operator = peek().value;
        const precedence = isInstanceof
          ? 7
          : Object.hasOwn(PRECEDENCE, operator) ? PRECEDENCE[operator] : 0;

        if (precedence < minimum) break;

        if (++chainLength > JAVA_PARSER_LIMITS.MAX_NESTING) {
          fail('Binary expression chain limit exceeded');
        }

        const token = consume();
        if (isInstanceof) {
          const targetType = parseType(false);
          left = node('InstanceofExpression', token, {
            left,
            targetType,
          });
        } else {
          const right = binary(precedence + 1);

          left = node('BinaryExpression', token, {
            operator,
            left,
            right,
          });
        }
      }

      return left;
    });
  }

  function expression() {
    return bounded(() => {
      let result = binary();

      if (at('?')) {
        const token = consume();
        const consequent = expression();

        expect(':');

        result = node('ConditionalExpression', token, {
          test: result,
          consequent,
          alternate: expression(),
        });
      }

      if (
        peek().type === 'OPERATOR' &&
        ASSIGNMENTS.has(peek().value)
      ) {
        const token = consume();

        if (![
          'Identifier',
          'MemberExpression',
          'IndexExpression',
        ].includes(result.type)) {
          fail('Invalid assignment target', token);
        }

        return node('AssignmentExpression', token, {
          operator: token.value,
          left: result,
          right: expression(),
        });
      }

      return result;
    });
  }

  function initializer() {
    return bounded(() => {
      if (!at('{')) return expression();

      const start = consume();
      const elements = [];

      while (!at('}')) {
        elements.push(initializer());

        if (!accept(',')) break;
      }

      expect('}');

      return node('ArrayInitializer', start, {
        elements,
      });
    });
  }

  function looksLikeDeclaration() {
    if (at('final')) return true;

    const first = peek();

    if (
      first.type === 'KEYWORD' &&
      PRIMITIVES.has(first.value)
    ) return true;

    if (first.type !== 'IDENTIFIER') return false;

    let offset = 1;

    if (peek(offset).type === 'OPERATOR' && peek(offset).value === '<') {
      let angleDepth = 1;
      offset++;
      while (angleDepth > 0 && peek(offset).type !== 'EOF') {
        const t = peek(offset);
        if (t.type === 'OPERATOR' && t.value === '<') angleDepth++;
        else if (t.type === 'OPERATOR' && t.value === '>') angleDepth--;
        else if (t.type === 'OPERATOR' && t.value === '>>') angleDepth -= 2;
        else if (t.type === 'PUNCTUATION' && ['{', '}', ';', '(', ')'].includes(t.value)) return false;
        offset++;
      }
      if (angleDepth !== 0) return false;
    }

    while (
      peek(offset).type === 'PUNCTUATION' &&
      peek(offset).value === '[' &&
      peek(offset + 1).type === 'PUNCTUATION' &&
      peek(offset + 1).value === ']'
    ) {
      offset += 2;
    }

    return peek(offset).type === 'IDENTIFIER';
  }

  function variableDeclaration(requireSemi = true) {
    const start = peek();
    const isFinal = accept('final');
    const declaredType = parseType();
    const declarations = [];

    do {
      const token = peek();
      const name = identifier();
      const init = accept('=') ? initializer() : null;

      declarations.push(node('VariableDeclarator', token, {
        name,
        init,
      }));
    } while (accept(','));

    if (requireSemi) expect(';');

    return node('VariableDeclaration', start, {
      declaredType,
      isFinal,
      declarations,
    });
  }

  function block() {
    return bounded(() => {
      const start = expect('{');
      const body = [];

      while (!at('}')) {
        if (eof()) fail('Unclosed block');
        body.push(statement());
      }

      expect('}');

      return node('BlockStatement', start, { body });
    });
  }

  function condition() {
    expect('(');
    const result = expression();
    expect(')');
    return result;
  }

  function statement() {
    return bounded(() => {
      const start = peek();

      if (at('{')) return block();

      if (accept(';')) {
        return node('EmptyStatement', start);
      }

      if (accept('if')) {
        const test = condition();
        const consequent = statement();
        const alternate = accept('else')
          ? statement()
          : null;

        return node('IfStatement', start, {
          test, consequent, alternate,
        });
      }

      if (accept('while')) {
        return node('WhileStatement', start, {
          test: condition(),
          body: statement(),
        });
      }

      if (accept('do')) {
        const body = statement();
        expect('while');
        const test = condition();
        expect(';');

        return node('DoWhileStatement', start, {
          body, test,
        });
      }

      if (accept('for')) {
        expect('(');

        const init = at(';')
          ? null
          : looksLikeDeclaration()
            ? variableDeclaration(false)
            : expression();

        if (
          init &&
          init.type === 'VariableDeclaration' &&
          init.declarations.length === 1 &&
          init.declarations[0].init === null &&
          accept(':')
        ) {
          const iterable = expression();
          expect(')');
          return node('EnhancedForStatement', start, {
            declaredType: init.declaredType,
            isFinal: init.isFinal,
            name: init.declarations[0].name,
            iterable,
            body: statement(),
          });
        }

        expect(';');

        const test = at(';') ? null : expression();

        expect(';');

        const update = [];

        if (!at(')')) {
          do {
            update.push(expression());
          } while (accept(','));
        }

        expect(')');

        return node('ForStatement', start, {
          init, test, update,
          body: statement(),
        });
      }

      if (accept('switch')) {
        const discriminant = condition();
        expect('{');
        const cases = [];
        while (!at('}')) {
          if (eof()) fail('Unclosed switch statement');
          const caseStart = peek();
          let test = null;
          if (accept('case')) {
            test = expression();
            expect(':');
          } else if (accept('default')) {
            expect(':');
          } else {
            fail('Expected "case" or "default" inside switch');
          }
          const consequent = [];
          while (!at('case') && !at('default') && !at('}')) {
            if (eof()) fail('Unclosed switch case');
            consequent.push(statement());
          }
          cases.push(node('SwitchCase', caseStart, { test, consequent }));
        }
        expect('}');
        return node('SwitchStatement', start, { discriminant, cases });
      }

      if (accept('try')) {
        const tryBlock = block();
        const handlers = [];
        while (accept('catch')) {
          const catchStart = peek();
          expect('(');
          const paramType = parseType(false);
          const paramName = identifier();
          expect(')');
          handlers.push(node('CatchClause', catchStart, {
            paramType,
            paramName,
            body: block(),
          }));
        }
        const finalizer = accept('finally') ? block() : null;
        if (!handlers.length && !finalizer) {
          fail('try statement requires catch or finally', start);
        }
        return node('TryStatement', start, {
          block: tryBlock,
          handlers,
          finalizer,
        });
      }

      if (accept('throw')) {
        const argument = expression();
        expect(';');
        return node('ThrowStatement', start, { argument });
      }

      if (accept('return')) {
        const argument = at(';') ? null : expression();
        expect(';');

        return node('ReturnStatement', start, {
          argument,
        });
      }

      if (at('break') || at('continue')) {
        const keyword = consume().value;
        expect(';');

        return node(
          keyword === 'break'
            ? 'BreakStatement'
            : 'ContinueStatement',
          start
        );
      }

      if (looksLikeDeclaration()) {
        return variableDeclaration();
      }

      const result = expression();
      expect(';');

      return node('ExpressionStatement', start, {
        expression: result,
      });
    });
  }

  function parameters() {
    const result = [];

    if (!at(')')) {
      do {
        const start = peek();
        const isFinal = accept('final');
        const declaredType = parseType();
        const varargs = accept('...');
        const name = identifier();
        while (accept('[')) {
          expect(']');
          declaredType.dimensions++;
        }
        if (varargs) {
          if (!at(')')) fail('Varargs must be the last parameter');
          declaredType.dimensions++;
        }
        if (declaredType.dimensions > 8) fail('Array dimension limit exceeded');

        result.push(node('Parameter', start, {
          name, declaredType, isFinal, ...(varargs ? { varargs: true } : {}),
        }));
      } while (accept(','));
    }

    expect(')');
    return result;
  }

  function skipAnnotations() {
    while (at('@')) {
      consume(); // '@'
      identifier();
      if (accept('(')) {
        let parenDepth = 1;
        while (parenDepth > 0 && !eof()) {
          if (accept('(')) parenDepth++;
          else if (accept(')')) parenDepth--;
          else consume();
        }
      }
    }
  }

  function classDeclaration(outerFlags = null) {
    return bounded(() => {
      skipAnnotations();
      const start = peek();
      const flags = outerFlags || modifiers();

      expect('class');

      const name = identifier();
      if (at('<')) skipTypeArguments();
      const superClass = accept('extends')
        ? (() => {
            const sc = identifier();
            if (at('<')) skipTypeArguments();
            return sc;
          })()
        : null;

      const interfaces = [];
      if (accept('implements')) {
        do {
          interfaces.push(identifier());
          if (at('<')) skipTypeArguments();
        } while (accept(','));
      }

      expect('{');

      const members = [];

      while (!at('}')) {
        if (eof()) fail('Unclosed class declaration');

        skipAnnotations();
        const token = peek();
        const memberModifiers = modifiers();

        if (at('class')) {
          members.push(classDeclaration(memberModifiers));
          continue;
        }

        if (
          peek().type === 'IDENTIFIER' &&
          peek().value === name &&
          peek(1).value === '(' &&
          peek(1).type === 'PUNCTUATION'
        ) {
          consume();
          expect('(');

          members.push(node('ConstructorDeclaration', token, {
            name,
            modifiers: memberModifiers,
            params: parameters(),
            body: block(),
          }));

          continue;
        }

        const declaredType = parseType(true);
        const memberName = identifier();

        if (accept('(')) {
          members.push(node('MethodDeclaration', token, {
            name: memberName,
            modifiers: memberModifiers,
            returnType: declaredType,
            params: parameters(),
            body: block(),
          }));
        } else {
          if (declaredType.name === 'void') {
            fail('Field cannot have void type', token);
          }

          const firstInit = accept('=') ? initializer() : null;
          members.push(node('FieldDeclaration', token, {
            name: memberName,
            modifiers: memberModifiers,
            declaredType,
            init: firstInit,
          }));

          while (accept(',')) {
            const extraToken = peek();
            const extraName = identifier();
            const extraInit = accept('=') ? initializer() : null;
            members.push(node('FieldDeclaration', extraToken, {
              name: extraName,
              modifiers: memberModifiers,
              declaredType,
              init: extraInit,
            }));
          }

          expect(';');
        }
      }

      expect('}');

      const props = {
        name,
        modifiers: flags,
        superClass,
        members,
      };
      if (interfaces.length) props.interfaces = interfaces;

      return node('ClassDeclaration', start, props);
    });
  }

  let packageName = null;
  if (at('package')) {
    consume();
    const pkgParts = [identifier()];
    while (accept('.')) {
      pkgParts.push(identifier());
    }
    expect(';');
    packageName = pkgParts.join('.');
  }

  const imports = [];

  while (at('import')) {
    const start = consume();
    const path = [identifier()];

    while (accept('.')) {
      if (accept('*')) {
        path.push('*');
        break;
      }

      path.push(identifier());
    }

    expect(';');

    imports.push(node('ImportDeclaration', start, {
      path: path.join('.'),
    }));
  }

  const classes = [];

  while (!eof()) {
    classes.push(classDeclaration());
  }

  if (!classes.length) {
    fail('Expected at least one Java class');
  }

  return node('CompilationUnit', tokens[0], {
    ...(packageName ? { packageName } : {}),
    imports,
    classes,
  });
}