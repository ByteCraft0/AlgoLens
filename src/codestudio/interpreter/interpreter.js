/**
 * @file interpreter.js
 * Deterministic, bounded AST interpreter for the P07 restricted educational JavaScript subset.
 * Produces immutable, versioned execution trace events for time-travel debugging.
 * Zero eval, zero Function, zero host globals, zero prototype traversal.
 */

import {
  CODE_STUDIO_LIMITS,
  FORBIDDEN_IDENTIFIERS,
  TRACE_CONTRACT_VERSION,
} from './limits.js';
import { tokenize } from './tokenizer.js';
import { parseTokens } from './parser.js';

class ReturnSignal {
  constructor(value) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

function sanitizeValue(val, depth = 0, seen = new Set()) {
  if (depth > 4) return '[MaxDepth]';
  if (val === null || val === undefined) return val;
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    return val.length > CODE_STUDIO_LIMITS.MAX_STRING_SIZE
      ? val.slice(0, CODE_STUDIO_LIMITS.MAX_STRING_SIZE)
      : val;
  }
  if (Array.isArray(val)) {
    if (seen.has(val)) return '[Circular]';
    seen.add(val);
    try {
      return val.slice(0, CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE).map((item) => sanitizeValue(item, depth + 1, seen));
    } finally {
      seen.delete(val);
    }
  }
  if (typeof val === 'function' || val?.__userFn) {
    return `[Function: ${val.name || 'anonymous'}]`;
  }
  return String(val);
}

function formatOutputArg(val, depth = 0, seen = new Set()) {
  if (depth > 6) return '[...]';
  if (Array.isArray(val)) {
    if (seen.has(val)) return '[Circular]';
    seen.add(val);
    try {
      const items = val.slice(0, CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE).map((v) => formatOutputArg(v, depth + 1, seen));
      const joined = `[${items.join(', ')}]`;
      return joined.length > CODE_STUDIO_LIMITS.MAX_STRING_SIZE
        ? `${joined.slice(0, CODE_STUDIO_LIMITS.MAX_STRING_SIZE)}...`
        : joined;
    } finally {
      seen.delete(val);
    }
  }
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  const s = String(val);
  return s.length > CODE_STUDIO_LIMITS.MAX_STRING_SIZE
    ? `${s.slice(0, CODE_STUDIO_LIMITS.MAX_STRING_SIZE)}...`
    : s;
}

function createScope(id, parent = null, fnName = '<global>') {
  return {
    id,
    parent,
    fnName,
    vars: Object.create(null),
    consts: new Set(),
  };
}

function resolveScope(scope, name) {
  let curr = scope;
  while (curr) {
    if (Object.prototype.hasOwnProperty.call(curr.vars, name)) {
      return curr;
    }
    curr = curr.parent;
  }
  return null;
}

function snapshotScopes(currentScope, globalScope, prevVarsMap) {
  const globals = {};
  for (const key of Object.keys(globalScope.vars)) {
    const v = globalScope.vars[key];
    if (v && v.__userFn) continue;
    globals[key] = sanitizeValue(v);
  }

  const locals = {};
  if (currentScope !== globalScope) {
    let curr = currentScope;
    while (curr && curr !== globalScope) {
      for (const key of Object.keys(curr.vars)) {
        if (!Object.prototype.hasOwnProperty.call(locals, key)) {
          const v = curr.vars[key];
          if (v && v.__userFn) continue;
          locals[key] = sanitizeValue(v);
        }
      }
      curr = curr.parent;
    }
  }

  const flatNow = { ...globals, ...locals };
  const changedVars = [];
  for (const [k, v] of Object.entries(flatNow)) {
    const prev = prevVarsMap.get(k);
    const serialized = JSON.stringify(v);
    if (prev !== serialized) {
      changedVars.push({ name: k, previous: prev !== undefined ? JSON.parse(prev) : undefined, current: v });
      prevVarsMap.set(k, serialized);
    }
  }

  const arrays = [];
  for (const [k, v] of Object.entries(flatNow)) {
    if (Array.isArray(v)) {
      arrays.push({ name: k, values: [...v] });
    }
  }

  return { globals, locals, changedVars, arrays };
}

/**
 * Execute source code under strict immutable limits and return a deterministic trace.
 */
export function executeEducationalProgram({ source, rawInput = '' } = {}) {
  const safeInput = typeof rawInput === 'string' ? rawInput : '';
  if (safeInput.length > CODE_STUDIO_LIMITS.MAX_INPUT_SIZE) {
    return {
      version: TRACE_CONTRACT_VERSION,
      ok: false,
      error: `Program input exceeds ${CODE_STUDIO_LIMITS.MAX_INPUT_SIZE} characters.`,
      events: [],
      output: [],
      instructionsExecuted: 0,
    };
  }

  let ast;
  try {
    const tokens = tokenize(source);
    ast = parseTokens(tokens);
  } catch (err) {
    return {
      version: TRACE_CONTRACT_VERSION,
      ok: false,
      error: err instanceof Error ? err.message : 'Syntax error.',
      events: [],
      output: [],
      instructionsExecuted: 0,
    };
  }

  const globalScope = createScope('global', null, '<global>');
  // Expose optional parsed INPUT safely if provided
  if (safeInput.trim().length > 0) {
    try {
      const parsed = JSON.parse(safeInput);
      if (Array.isArray(parsed)) {
        globalScope.vars.INPUT = parsed.slice(0, CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE);
      } else if (typeof parsed === 'number' || typeof parsed === 'boolean' || typeof parsed === 'string') {
        globalScope.vars.INPUT = parsed;
      } else {
        globalScope.vars.INPUT = safeInput;
      }
    } catch {
      globalScope.vars.INPUT = safeInput;
    }
  }

  const events = [];
  const output = [];
  const callStack = [{ id: 'global', name: '<global>', line: 1 }];
  const prevVarsMap = new Map();
  let instructionsExecuted = 0;
  let scopeCounter = 0;

  // Hoist top-level function declarations
  for (const stmt of ast.body) {
    if (stmt.type === 'FunctionDeclaration') {
      globalScope.vars[stmt.name] = {
        __userFn: true,
        name: stmt.name,
        params: stmt.params,
        body: stmt.body,
        closureScope: globalScope,
      };
    }
  }

  function recordEvent({ line, eventType, scope, instruction, diagnostic = null, status = 'running' }) {
    if (events.length >= CODE_STUDIO_LIMITS.MAX_TRACE_EVENTS) {
      throw new Error(`Trace limit exceeded (${CODE_STUDIO_LIMITS.MAX_TRACE_EVENTS} events).`);
    }
    const snap = snapshotScopes(scope, globalScope, prevVarsMap);
    events.push(
      Object.freeze({
        eventId: events.length,
        line: line || 1,
        eventType,
        scopeId: scope.id,
        functionName: scope.fnName,
        instruction,
        globals: snap.globals,
        locals: snap.locals,
        changedVars: snap.changedVars,
        arrays: snap.arrays,
        callStack: callStack.map((f) => ({ ...f })),
        output: [...output],
        diagnostic,
        status,
      })
    );
  }

  function tick(line) {
    instructionsExecuted += 1;
    if (instructionsExecuted > CODE_STUDIO_LIMITS.MAX_INSTRUCTIONS) {
      throw new Error(
        `Execution limit exceeded: maximum ${CODE_STUDIO_LIMITS.MAX_INSTRUCTIONS} instructions reached (possible infinite loop).`
      );
    }
    if (line < 0) return;
  }

  function evalExpression(node, scope) {
    tick(node.line);
    switch (node.type) {
      case 'Literal':
        return node.value;

      case 'Identifier': {
        if (FORBIDDEN_IDENTIFIERS.has(node.name)) {
          throw new Error(`Access to forbidden identifier "${node.name}" at line ${node.line}.`);
        }
        if (node.name === 'console' || node.name === 'Math' || node.name === 'Array') {
          return { __builtinNamespace: node.name };
        }
        const targetScope = resolveScope(scope, node.name);
        if (!targetScope) {
          throw new Error(`Undefined variable "${node.name}" at line ${node.line}.`);
        }
        return targetScope.vars[node.name];
      }

      case 'ArrayExpression': {
        if (node.elements.length > CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE) {
          throw new Error(
            `Array literal exceeds maximum size of ${CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE} elements (line ${node.line}).`
          );
        }
        return node.elements.map((el) => evalExpression(el, scope));
      }

      case 'UnaryExpression': {
        const val = evalExpression(node.argument, scope);
        if (node.operator === '!') return !val;
        if (node.operator === '-') return -Number(val);
        if (node.operator === '+') return Number(val);
        throw new Error(`Unsupported unary operator "${node.operator}" at line ${node.line}.`);
      }

      case 'UpdateExpression': {
        const delta = node.operator === '++' ? 1 : -1;
        if (node.argument.type === 'Identifier') {
          const targetScope = resolveScope(scope, node.argument.name);
          if (!targetScope) {
            throw new Error(`Undefined variable "${node.argument.name}" at line ${node.line}.`);
          }
          if (targetScope.consts.has(node.argument.name)) {
            throw new Error(`Cannot reassign const variable "${node.argument.name}" at line ${node.line}.`);
          }
          const prev = Number(targetScope.vars[node.argument.name]);
          const next = prev + delta;
          targetScope.vars[node.argument.name] = next;
          return node.prefix ? next : prev;
        }
        if (node.argument.type === 'MemberExpression') {
          const arr = evalExpression(node.argument.object, scope);
          const idx = evalExpression(node.argument.property, scope);
          if (!Array.isArray(arr) || !Number.isInteger(idx) || idx < 0 || idx >= arr.length) {
            throw new Error(`Invalid array index update at line ${node.line}.`);
          }
          const prev = Number(arr[idx]);
          const next = prev + delta;
          arr[idx] = next;
          return node.prefix ? next : prev;
        }
        throw new Error(`Invalid update expression at line ${node.line}.`);
      }

      case 'BinaryExpression': {
        const left = evalExpression(node.left, scope);
        const right = evalExpression(node.right, scope);
        switch (node.operator) {
          case '+': {
            const res = left + right;
            if (typeof res === 'string' && res.length > CODE_STUDIO_LIMITS.MAX_STRING_SIZE) {
              throw new Error(`String concatenation exceeds ${CODE_STUDIO_LIMITS.MAX_STRING_SIZE} chars (line ${node.line}).`);
            }
            return res;
          }
          case '-':
            return left - right;
          case '*':
            return left * right;
          case '/':
            return left / right;
          case '%':
            return left % right;
          case '===':
            return left === right;
          case '!==':
            return left !== right;
          case '==':
            return left == right;
          case '!=':
            return left != right;
          case '<':
            return left < right;
          case '<=':
            return left <= right;
          case '>':
            return left > right;
          case '>=':
            return left >= right;
          default:
            throw new Error(`Unsupported binary operator "${node.operator}" at line ${node.line}.`);
        }
      }

      case 'LogicalExpression': {
        const left = evalExpression(node.left, scope);
        if (node.operator === '&&') return left ? evalExpression(node.right, scope) : left;
        if (node.operator === '||') return left ? left : evalExpression(node.right, scope);
        throw new Error(`Unsupported logical operator "${node.operator}" at line ${node.line}.`);
      }

      case 'AssignmentExpression': {
        const rightVal = evalExpression(node.right, scope);
        const applyOp = (cur) => {
          switch (node.operator) {
            case '=':
              return rightVal;
            case '+=':
              return cur + rightVal;
            case '-=':
              return cur - rightVal;
            case '*=':
              return cur * rightVal;
            case '/=':
              return cur / rightVal;
            default:
              throw new Error(`Unsupported assignment "${node.operator}" at line ${node.line}.`);
          }
        };

        if (node.left.type === 'Identifier') {
          const targetScope = resolveScope(scope, node.left.name);
          if (!targetScope) {
            throw new Error(`Undefined variable "${node.left.name}" at line ${node.line}.`);
          }
          if (targetScope.consts.has(node.left.name)) {
            throw new Error(`Cannot reassign const variable "${node.left.name}" at line ${node.line}.`);
          }
          const nextVal = applyOp(targetScope.vars[node.left.name]);
          targetScope.vars[node.left.name] = nextVal;
          recordEvent({
            line: node.line,
            eventType: 'assign',
            scope,
            instruction: `${node.left.name} ${node.operator} ${formatOutputArg(nextVal)}`,
          });
          return nextVal;
        }

        if (node.left.type === 'MemberExpression' && node.left.computed) {
          const obj = evalExpression(node.left.object, scope);
          const idx = evalExpression(node.left.property, scope);
          if (!Array.isArray(obj)) {
            throw new Error(`Indexed assignment requires an array at line ${node.line}.`);
          }
          if (!Number.isInteger(idx) || idx < 0 || idx >= CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE) {
            throw new Error(`Array index ${String(idx)} out of bounds [0..${CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE - 1}] at line ${node.line}.`);
          }
          const nextVal = applyOp(obj[idx]);
          obj[idx] = nextVal;
          recordEvent({
            line: node.line,
            eventType: 'array-write',
            scope,
            instruction: `arr[${idx}] = ${formatOutputArg(nextVal)}`,
          });
          return nextVal;
        }

        throw new Error(`Unsupported assignment target at line ${node.line}.`);
      }

      case 'MemberExpression': {
        const obj = evalExpression(node.object, scope);
        if (node.computed) {
          const key = evalExpression(node.property, scope);
          if (Array.isArray(obj) || typeof obj === 'string') {
            if (!Number.isInteger(key) || key < 0 || key >= obj.length) {
              return undefined;
            }
            return obj[key];
          }
          throw new Error(`Bracket access is only supported on arrays and strings (line ${node.line}).`);
        }

        const propName = node.property.name;
        if (FORBIDDEN_IDENTIFIERS.has(propName)) {
          throw new Error(`Forbidden property access ".${propName}" at line ${node.line}.`);
        }
        if (obj && obj.__builtinNamespace) {
          return { __builtinMember: `${obj.__builtinNamespace}.${propName}` };
        }
        if (Array.isArray(obj)) {
          if (propName === 'length') return obj.length;
          if (propName === 'push' || propName === 'pop') {
            return { __arrayMethod: propName, target: obj };
          }
        }
        if (typeof obj === 'string' && propName === 'length') {
          return obj.length;
        }
        throw new Error(`Unsupported property ".${propName}" at line ${node.line}.`);
      }

      case 'CallExpression': {
        const callee = evalExpression(node.callee, scope);
        const args = node.args.map((a) => evalExpression(a, scope));

        if (callee && callee.__builtinMember) {
          const name = callee.__builtinMember;
          if (name === 'console.log') {
            if (output.length >= CODE_STUDIO_LIMITS.MAX_OUTPUT_LINES) {
              throw new Error(`Output limit exceeded (${CODE_STUDIO_LIMITS.MAX_OUTPUT_LINES} lines).`);
            }
            const lineText = args.map((v) => formatOutputArg(v)).join(' ');
            output.push(lineText.slice(0, CODE_STUDIO_LIMITS.MAX_STRING_SIZE));
            recordEvent({
              line: node.line,
              eventType: 'output',
              scope,
              instruction: `console.log(${args.map((v) => formatOutputArg(v)).join(', ')})`,
            });
            return undefined;
          }
          if (name === 'Math.floor') return Math.floor(args[0]);
          if (name === 'Math.ceil') return Math.ceil(args[0]);
          if (name === 'Math.round') return Math.round(args[0]);
          if (name === 'Math.abs') return Math.abs(args[0]);
          if (name === 'Math.min') return Math.min(...args);
          if (name === 'Math.max') return Math.max(...args);
          if (name === 'Math.sqrt') return Math.sqrt(args[0]);
          if (name === 'Math.pow') return Math.pow(args[0], args[1]);
          if (name === 'Array.isArray') return Array.isArray(args[0]);
          throw new Error(`Unsupported built-in function "${name}" at line ${node.line}.`);
        }

        if (callee && callee.__arrayMethod) {
          if (callee.__arrayMethod === 'push') {
            if (callee.target.length + args.length > CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE) {
              throw new Error(`Array size limit (${CODE_STUDIO_LIMITS.MAX_ARRAY_SIZE}) exceeded at line ${node.line}.`);
            }
            return callee.target.push(...args);
          }
          if (callee.__arrayMethod === 'pop') {
            return callee.target.pop();
          }
        }

        if (callee && callee.__userFn) {
          if (callStack.length >= CODE_STUDIO_LIMITS.MAX_RECURSION_DEPTH) {
            throw new Error(
              `Recursion depth limit exceeded (${CODE_STUDIO_LIMITS.MAX_RECURSION_DEPTH} frames) at line ${node.line}.`
            );
          }
          scopeCounter += 1;
          const fnScope = createScope(`fn-${scopeCounter}`, callee.closureScope, callee.name);
          for (let idx = 0; idx < callee.params.length; idx += 1) {
            fnScope.vars[callee.params[idx]] = args[idx];
          }
          callStack.push({ id: fnScope.id, name: callee.name, line: node.line });
          recordEvent({
            line: node.line,
            eventType: 'call',
            scope: fnScope,
            instruction: `call ${callee.name}(${args.map((v) => formatOutputArg(v)).join(', ')})`,
          });

          let returnValue = undefined;
          try {
            evalBlock(callee.body, fnScope, false);
          } catch (sig) {
            if (sig instanceof ReturnSignal) {
              returnValue = sig.value;
            } else {
              throw sig;
            }
          } finally {
            callStack.pop();
          }

          recordEvent({
            line: node.line,
            eventType: 'return',
            scope,
            instruction: `return ${formatOutputArg(returnValue)} from ${callee.name}`,
          });
          return returnValue;
        }

        throw new Error(`Attempted to call non-function value at line ${node.line}.`);
      }

      default:
        throw new Error(`Unsupported expression "${node.type}" at line ${node.line}.`);
    }
  }

  function evalBlock(blockNode, parentScope, createNewScope = true) {
    let blockScope = parentScope;
    if (createNewScope) {
      scopeCounter += 1;
      blockScope = createScope(`blk-${scopeCounter}`, parentScope, parentScope.fnName);
    }
    for (const stmt of blockNode.body) {
      evalStatement(stmt, blockScope);
    }
  }

  function evalStatement(node, scope) {
    tick(node.line);
    switch (node.type) {
      case 'FunctionDeclaration':
        // Top-level already hoisted; nested functions bind in current scope
        scope.vars[node.name] = {
          __userFn: true,
          name: node.name,
          params: node.params,
          body: node.body,
          closureScope: scope,
        };
        return;

      case 'VariableDeclaration': {
        const val = node.init ? evalExpression(node.init, scope) : undefined;
        scope.vars[node.name] = val;
        if (node.kind === 'const') scope.consts.add(node.name);
        recordEvent({
          line: node.line,
          eventType: 'assign',
          scope,
          instruction: `${node.kind} ${node.name} = ${formatOutputArg(val)}`,
        });
        return;
      }

      case 'ExpressionStatement':
        evalExpression(node.expression, scope);
        recordEvent({
          line: node.line,
          eventType: 'step',
          scope,
          instruction: `line ${node.line}`,
        });
        return;

      case 'BlockStatement':
        evalBlock(node, scope, true);
        return;

      case 'IfStatement': {
        const cond = Boolean(evalExpression(node.test, scope));
        recordEvent({
          line: node.line,
          eventType: 'step',
          scope,
          instruction: `if (${cond})`,
        });
        if (cond) evalStatement(node.consequent, scope);
        else if (node.alternate) evalStatement(node.alternate, scope);
        return;
      }

      case 'WhileStatement': {
        while (evalExpression(node.test, scope)) {
          recordEvent({
            line: node.line,
            eventType: 'step',
            scope,
            instruction: `while (true)`,
          });
          try {
            evalStatement(node.body, scope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'ForStatement': {
        scopeCounter += 1;
        const loopScope = createScope(`for-${scopeCounter}`, scope, scope.fnName);
        if (node.init) {
          if (node.init.type === 'VariableDeclaration') evalStatement(node.init, loopScope);
          else evalExpression(node.init, loopScope);
        }
        while (node.test ? evalExpression(node.test, loopScope) : true) {
          recordEvent({
            line: node.line,
            eventType: 'step',
            scope: loopScope,
            instruction: `for-iteration`,
          });
          try {
            evalStatement(node.body, loopScope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) {
              if (node.update) evalExpression(node.update, loopScope);
              continue;
            }
            throw sig;
          }
          if (node.update) evalExpression(node.update, loopScope);
        }
        return;
      }

      case 'ReturnStatement': {
        const val = node.argument ? evalExpression(node.argument, scope) : undefined;
        throw new ReturnSignal(val);
      }

      case 'BreakStatement':
        throw new BreakSignal();

      case 'ContinueStatement':
        throw new ContinueSignal();

      default:
        throw new Error(`Unsupported statement "${node.type}" at line ${node.line}.`);
    }
  }

  try {
    for (const stmt of ast.body) {
      evalStatement(stmt, globalScope);
    }
    recordEvent({
      line: events[events.length - 1]?.line || 1,
      eventType: 'complete',
      scope: globalScope,
      instruction: 'Program completed',
      status: 'completed',
    });
    return {
      version: TRACE_CONTRACT_VERSION,
      ok: true,
      error: null,
      events,
      output,
      instructionsExecuted,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Runtime execution error.';
    if (events.length < CODE_STUDIO_LIMITS.MAX_TRACE_EVENTS) {
      recordEvent({
        line: events[events.length - 1]?.line || 1,
        eventType: 'error',
        scope: globalScope,
        instruction: 'Runtime error',
        diagnostic: message,
        status: 'error',
      });
    }
    return {
      version: TRACE_CONTRACT_VERSION,
      ok: false,
      error: message,
      events,
      output,
      instructionsExecuted,
    };
  }
}
