import { assignable, invocationCompatible, selectOverload, typeName, valueType } from './javaCompatibility.js';
import { completions } from './javaFlow.js';
import { formatPrintf } from './javaFormat.js';
import { parseJava } from './javaParser.js';
import {
  JAVA_PRIMITIVE_TYPES,
  JavaTypeError,
  bitwiseBinary,
  canConstantNarrow,
  castPrimitive,
  createPrimitive,
  defaultPrimitiveValue,
  isNumericType,
  numericPromotion,
  literalToValue,
  numericBinary,
  parseNumericLiteral,
  requireBoolean as primitiveBoolean,
  widenPrimitive,
} from './javaTypeSystem.js';
import {
  JAVA_RESOURCE_LIMITS,
  JavaResourceBudget,
  JavaResourceError,
} from './javaResourceBudget.js';
import {
  JavaArray,
  JavaReferenceArray,
} from './javaArray.js';
import {
  boxPrimitiveIfNeeded,
  callStdLibInstanceMethod,
  callStdLibStaticMethod,
  callStringMethod,
  collectionItems,
  createStdLibObject,
  formatJavaValue,
  isImportAllowed,
  libraryCallType,
  SUPPORTED_STDLIB_CLASSES,
  javaValuesEqual,
  unboxNumericOrValue,
} from './javaStdLib.js';

export const JAVA_INTERPRETER_LIMITS = Object.freeze({
  MAX_INSTRUCTIONS: 500000,
  MAX_OUTPUT_CHARS: 16384,
  MAX_EVALUATION_DEPTH: 256,
  MAX_PROJECT_BYTES: 64000,
  MAX_FILE_BYTES: 12000,
  TIMEOUT_MS: 5000,
});

export class JavaRuntimeError extends Error {
  constructor(message, node = {}) {
    super(
      `${message} (line ${node.line || 1}, column ${node.column || 1})`
    );
    this.name = 'JavaRuntimeError';
    this.line = node.line || 1;
    this.column = node.column || 1;
  }
}

class JavaThrownException {
  constructor(exceptionObj, node) {
    this.exceptionObj = exceptionObj;
    this.node = node;
  }
}

const PRIMITIVE_SET = new Set(JAVA_PRIMITIVE_TYPES);
const NULL_VAL = Object.freeze({ type: 'null', value: null });
const VOID_VAL = Object.freeze({ type: 'void', value: null });

const intVal = v => createPrimitive('int', v | 0);
const boolVal = v => createPrimitive('boolean', Boolean(v));

class Scope {
  #bindings = new Map();

  constructor(parent = null, { isMethodRoot = false } = {}) {
    this.parent = parent;
    this.isMethodRoot = isMethodRoot;
    this.constructorOwner = parent?.constructorOwner;
    this.depth = parent ? parent.depth + 1 : 0;
    if (this.depth > 128) {
      throw new JavaRuntimeError('Scope depth limit exceeded');
    }
  }

  hasInMethod(name) {
    let s = this;
    while (s) {
      if (s.#bindings.has(name)) return true;
      if (s.isMethodRoot) break;
      s = s.parent;
    }
    return false;
  }

  resolve(name) {
    let s = this;
    while (s) {
      if (s.#bindings.has(name)) return s.#bindings.get(name);
      s = s.parent;
    }
    return null;
  }

  declare(name, typeDesc, initialValue, { isFinal = false } = {}) {
    if (this.hasInMethod(name)) {
      throw new JavaTypeError(`Variable "${name}" is already declared`);
    }
    if (this.#bindings.size >= 256) {
      throw new JavaTypeError('Variable count limit exceeded');
    }
    const initialized = initialValue !== undefined;
    this.#bindings.set(name, {
      typeDesc,
      value: initialized ? initialValue : undefined,
      initialized,
      isFinal,
    });
  }

  read(name) {
    const b = this.resolve(name);
    if (!b) return undefined;
    if (!b.initialized) {
      throw new JavaTypeError(`Variable "${name}" is not initialized`);
    }
    return b.value;
  }

  assign(name, value) {
    const b = this.resolve(name);
    if (!b) return undefined;
    if (b.isFinal && b.initialized) {
      throw new JavaTypeError(`Cannot reassign final variable "${name}"`);
    }
    b.value = value;
    b.initialized = true;
    return value;
  }
}

function unbox(value) {
  if (value.type === 'null') throw new JavaTypeError('NullPointerException: cannot unbox null');
  return unboxNumericOrValue(value);
}

function requireBoolean(value) {
  return primitiveBoolean(unbox(value));
}

function defaultForType(typeDesc) {
  if (!typeDesc || typeDesc.dimensions > 0) return NULL_VAL;
  if (PRIMITIVE_SET.has(typeDesc.name)) {
    return defaultPrimitiveValue(typeDesc.name);
  }
  return NULL_VAL;
}

function isLiteralConstant(node) {
  if (!node) return false;
  if (node.type === 'Literal') return true;
  if (['UnaryExpression', 'CastExpression'].includes(node.type)) return isLiteralConstant(node.argument);
  return node.type === 'BinaryExpression' && isLiteralConstant(node.left) && isLiteralConstant(node.right);
}

function isConsoleOutOrErr(node) {
  const callee = node.callee;
  return (
    callee?.type === 'MemberExpression' &&
    ['print', 'println', 'printf'].includes(callee.property) &&
    callee.object?.type === 'MemberExpression' &&
    ['out', 'err'].includes(callee.object.property) &&
    callee.object.object?.type === 'Identifier' &&
    callee.object.object.name === 'System'
  );
}

function classifyRuntimeExceptionName(err) {
  const msg = String(err?.message || '');
  const known = [
    'ArrayStoreException',
    'UnsupportedOperationException',
    'ArithmeticException',
    'NullPointerException',
    'ArrayIndexOutOfBoundsException',
    'StringIndexOutOfBoundsException',
    'IndexOutOfBoundsException',
    'NegativeArraySizeException',
    'NumberFormatException',
    'IllegalArgumentException',
    'IllegalStateException',
    'NoSuchElementException',
    'EmptyStackException',
    'InputMismatchException',
    'ClassCastException',
  ];
  for (const name of known) {
    if (msg === name || msg.startsWith(name + ':') || msg.startsWith(name + ' (')) return name;
  }
  return null;
}

export function executeEducationalJava({
  source,
  sourceFiles,
  entryFile,
  stdin = '',
  args = [],
  timeoutMs = JAVA_INTERPRETER_LIMITS.TIMEOUT_MS,
  maxInstructions = JAVA_INTERPRETER_LIMITS.MAX_INSTRUCTIONS,
  maxOutputChars = JAVA_INTERPRETER_LIMITS.MAX_OUTPUT_CHARS,
} = {}) {
  const startedAt = performance.now();
  const budget = new JavaResourceBudget();
  let instructionsExecuted = 0;
  let evaluationDepth = 0;
  let currentNode = null;
  let stdout = '';
  let stderr = '';
  let objIdCounter = 1;

  const nextObjId = () => objIdCounter++;

  function fail(message, node = currentNode) {
    throw new JavaRuntimeError(message, node || {});
  }

  function tick(node) {
    currentNode = node || currentNode;
    instructionsExecuted++;
    if (instructionsExecuted > maxInstructions) {
      fail('Java instruction limit exceeded', node);
    }
    if (performance.now() - startedAt > timeoutMs) {
      const error = new JavaRuntimeError('Java execution deadline exceeded', node);
      error.timedOut = true;
      throw error;
    }
  }

  function bounded(node, callback) {
    tick(node);
    evaluationDepth++;
    try {
      if (evaluationDepth > JAVA_INTERPRETER_LIMITS.MAX_EVALUATION_DEPTH) {
        fail('Java evaluation depth exceeded', node);
      }
      return callback();
    } finally {
      evaluationDepth--;
    }
  }

  function appendOutput(text, node, isErr = false) {
    if (stdout.length + stderr.length + text.length > maxOutputChars) {
      fail('Java output limit exceeded', node);
    }
    budget.reserve(text.length * 2);
    if (isErr) stderr += text;
    else stdout += text;
  }

  function result(ok, error = null) {
    return {
      ok,
      stdout,
      stderr: stderr || error?.message || '',
      error: error?.message || null,
      line: error?.line || null,
      column: error?.column || null,
      instructionsExecuted,
      timedOut: error?.timedOut === true,
      executionDurationMs: Number((performance.now() - startedAt).toFixed(2)),
      exitCode: ok ? 0 : 1,
      resourceSnapshot: budget.snapshot(),
    };
  }

  const classes = new Map();

  const expressionTypes = new WeakMap();
  const genericArgs = new WeakMap();
  const constantLocals = new WeakMap();
  const interned = new Map();
  function isConstant(node) {
    return constantLocals.has(node) || isLiteralConstant(node);
  }
  function intern(text) {
    if (!interned.has(text)) {
      budget.reserveString(text.length);
      interned.set(text, Object.freeze({ type: 'String', value: text }));
    }
    return interned.get(text);
  }

  function coerceValueForType(value, desc, constant = false, allocation = budget, source = valueType(value)) {
    const target = typeName(desc);
    if (target === 'var') return value;
    if (value.type === 'null' && PRIMITIVE_SET.has(target)) fail('NullPointerException: cannot unbox null');
    const boxedNarrow = { Byte: 'byte', Short: 'short', Character: 'char' }[target];
    if (constant && canConstantNarrow(value, boxedNarrow || target)) {
      const prim = createPrimitive(boxedNarrow || target, value.value);
      return boxedNarrow ? boxPrimitiveIfNeeded(prim, allocation) : prim;
    }
    if (!invocationCompatible(source, target, classes, true)) {
      throw new JavaTypeError(`Cannot implicitly convert ${source} to ${target}`);
    }
    if (PRIMITIVE_SET.has(target)) {
      const raw = unboxNumericOrValue(value);
      if (!raw) fail('NullPointerException: cannot unbox null');
      return widenPrimitive(raw, target);
    }
    return boxPrimitiveIfNeeded(value, allocation);
  }

  function indexValue(value) {
    const raw = unboxNumericOrValue(value);
    if (!raw) fail('NullPointerException: cannot unbox array index');
    if (!['byte', 'short', 'char', 'int'].includes(raw.type)) fail('Array index or dimension must convert to int');
    return raw.value;
  }

  function registerClass(clsNode, outerName = null) {
    const fullName = clsNode.name;
    if (SUPPORTED_STDLIB_CLASSES.includes(fullName) || ['Object', 'Throwable', 'Number', 'Comparable', 'CharSequence',
      'Collection', 'Iterable', 'List', 'Set', 'Map', 'Deque', 'Comparator', 'Short', 'Byte'].includes(fullName) ||
      assignable(fullName, 'Throwable', new Map())) fail('Reserved educational class name ' + fullName, clsNode);
    const fields = [];
    const staticFields = new Map();
    const methods = [];
    const constructors = [];

    for (const member of clsNode.members) {
      if (member.type === 'ClassDeclaration') {
        registerClass(member, fullName);
      } else if (member.type === 'FieldDeclaration') {
        fields.push(member);
      } else if (member.type === 'MethodDeclaration') {
        methods.push(member);
      } else if (member.type === 'ConstructorDeclaration') {
        constructors.push(member);
      }
    }

    if (classes.has(fullName)) fail('Duplicate class ' + fullName, clsNode);
    if (clsNode.interfaces?.length) fail('Interface implementations are unsupported', clsNode);
    classes.set(fullName, {
      node: clsNode,
      name: fullName,
      outerName,
      superClass: clsNode.superClass,
      fields,
      staticFields,
      staticInitialized: false,
      methods,
      constructors,
    });
  }

  function ensureStaticInitialized(className) {
    const cls = classes.get(className);
    if (!cls || cls.staticInitialized) return;
    cls.staticInitialized = true;
    if (cls.superClass && classes.has(cls.superClass)) {
      ensureStaticInitialized(cls.superClass);
    }
    const staticEnv = new Scope(null, { isMethodRoot: true });
    const fields = cls.fields.filter(f => f.modifiers.includes('static'));
    for (const f of fields) {
      budget.reserve(48);
      cls.staticFields.set(f.name, { declaredType: f.declaredType, value: defaultForType(f.declaredType), isFinal: f.modifiers.includes('final') });
    }
    for (const f of fields) {
      if (!f.init) continue;
      const value = evaluateInitializer(f.init, f.declaredType, staticEnv, null, className);
      cls.staticFields.get(f.name).value = coerceValueForType(value, f.declaredType, isConstant(f.init));
    }
  }

  function staticField(className, name) {
    ensureStaticInitialized(className);
    for (let cls = classes.get(className); cls; cls = classes.get(cls.superClass)) {
      if (cls.staticFields.has(name)) return cls.staticFields.get(name);
    }
  }

  function signature(method) {
    return method.name + '(' + method.params.map(p => typeName(p.declaredType)).join(',') + ')';
  }

  function findOverride(className, key) {
    for (let cls = classes.get(className); cls; cls = classes.get(cls.superClass)) {
      const method = cls.methods.find(m => signature(m) === key);
      if (method) return { owner: cls.name, method };
    }
  }

  function findMethod(className, methodName, argTypes, isStaticOnly = false) {
    const candidates = new Map();
    for (let cls = classes.get(className); cls; cls = classes.get(cls.superClass)) {
      for (const method of cls.methods) {
        if (method.name !== methodName || (isStaticOnly && !method.modifiers.includes('static'))) continue;
        const key = signature(method);
        if (!candidates.has(key)) candidates.set(key, { owner: cls.name, method });
      }
    }
    return selectOverload([...candidates.values()], argTypes, classes, methodName);
  }

  function instantiateUserClass(className, argValues, argTypes, node) {
    ensureStaticInitialized(className);
    const cls = classes.get(className);
    if (!cls) fail(`Unknown class: ${className}`, node);

    budget.reserve(64);
    const instance = {
      type: 'Object',
      className,
      __objId: nextObjId(),
      fields: new Map(),
    };

    // Initialize inheritance chain fields top-down
    const chain = [];
    let cur = className;
    while (cur && classes.has(cur)) {
      chain.unshift(classes.get(cur));
      cur = classes.get(cur).superClass;
    }

    for (const c of chain) {
      for (const f of c.fields.filter(f => !f.modifiers.includes('static'))) {
        budget.reserve(48);
        instance.fields.set(f.name, {
          declaredType: f.declaredType, value: defaultForType(f.declaredType), isFinal: f.modifiers.includes('final'),
          declaringClass: c.name, blank: !f.init,
        });
      }
    }

    const constructing = new Set();
    function construct(c, values, types) {
      if (!c) return;
      const selected = selectOverload(c.constructors.map(method => ({ method })), types, classes, c.name);
      if (!selected && (types.length || c.constructors.length)) fail('No matching constructor for ' + c.name, node);
      const ctor = selected?.method || { params: [], body: { type: 'BlockStatement', body: [] } };
      if (constructing.has(ctor)) fail('Recursive constructor invocation', node);
      constructing.add(ctor);
      invokeCallable(ctor, values, instance, c.name, node, env => {
        const first = ctor.body.body[0]?.expression;
        const delegation = first?.type === 'CallExpression' && ['SuperExpression', 'ThisExpression'].includes(first.callee.type);
        const nextValues = delegation ? first.args.map(a => evaluate(a, env, instance, c.name)) : [];
        const nextTypes = delegation ? first.args.map((a, i) => expressionTypes.get(a) || valueType(nextValues[i])) : [];
        const delegatesToThis = delegation && first.callee.type === 'ThisExpression';
        if (delegatesToThis) construct(c, nextValues, nextTypes);
        else {
          const parent = classes.get(c.superClass);
          if (!parent && nextTypes.length) fail('No matching Object constructor', node);
          construct(parent, nextValues, nextTypes);
          const fieldEnv = new Scope(null, { isMethodRoot: true });
          for (const f of c.fields) {
            if (f.modifiers.includes('static') || !f.init) continue;
            const value = evaluateInitializer(f.init, f.declaredType, fieldEnv, instance, c.name);
            instance.fields.get(f.name).value = coerceValueForType(value, f.declaredType, isConstant(f.init));
          }
        }
        const body = delegation ? { ...ctor.body, body: ctor.body.body.slice(1) } : ctor.body;
        env.constructorOwner = c.name;
        return executeStatement(body, env, instance, c.name);
      });
      constructing.delete(ctor);
    }
    construct(cls, argValues, argTypes);
    return instance;
  }

  function invokeCallable(callable, argValues, thisObj, ownerClass, node, runBody) {
    budget.enterCall();
    try {
      budget.reserve(64);
      const fnEnv = new Scope(null, { isMethodRoot: true });
      for (const [i, p] of callable.params.entries()) {
        const coerced = coerceValueForType(argValues[i], p.declaredType);
        fnEnv.declare(p.name, p.declaredType, coerced, { isFinal: p.isFinal });
      }
      const signal = runBody ? runBody(fnEnv) : executeStatement(callable.body, fnEnv, thisObj, ownerClass);
      if (!callable.returnType || callable.returnType.name === 'void') return VOID_VAL;
      if (!signal?.value || signal.value.type === 'void') fail('Missing return value in ' + callable.name, node);
      return coerceValueForType(signal.value, callable.returnType, signal.constant, budget, signal.sourceType);
    } finally {
      budget.leaveCall();
    }
  }

  function convertElement(arr, value, constant = false) {
    const component = { name: arr.elementType, dimensions: arr.dimensions - 1 };
    if (!PRIMITIVE_SET.has(typeName(component)) && !invocationCompatible(valueType(value), typeName(component), classes, true)) {
      fail('ArrayStoreException: incompatible array element');
    }
    return coerceValueForType(value, component, constant);
  }

  function createMultiDimArray(elementType, dimSizes, totalDims, node) {
    const len = dimSizes[0];
    if (dimSizes.length === 1 && totalDims === 1 && PRIMITIVE_SET.has(elementType)) {
      const arr = new JavaArray(elementType, len, budget);
      return { type: 'Array', elementType, dimensions: 1, __objId: nextObjId(), array: arr };
    }
    const arr = new JavaReferenceArray(elementType, totalDims, len, budget);
    if (dimSizes.length > 1) {
      const rest = dimSizes.slice(1);
      for (let i = 0; i < len; i++) {
        tick(node);
        arr.set(i, createMultiDimArray(elementType, rest, totalDims - 1, node));
      }
    }
    return { type: 'Array', elementType, dimensions: totalDims, __objId: nextObjId(), array: arr };
  }

  function evaluateInitializer(node, declaredType, env, thisObj, currentClass) {
    if (node.type !== 'ArrayInitializer') {
      return evaluate(node, env, thisObj, currentClass);
    }
    const dims = declaredType.dimensions;
    if (!dims) fail('Array initializer requires an array type', node);
    const elemType = declaredType.name;
    const len = node.elements.length;

    if (dims === 1 && PRIMITIVE_SET.has(elemType)) {
      const arr = new JavaArray(elemType, len, budget);
      for (let i = 0; i < len; i++) {
        tick(node);
        const val = evaluate(node.elements[i], env, thisObj, currentClass);
        arr.set(
          i,
          coerceValueForType(
            val,
            { name: elemType, dimensions: 0 },
            isConstant(node.elements[i]),
            budget
          )
        );
      }
      return { type: 'Array', elementType: elemType, dimensions: 1, __objId: nextObjId(), array: arr };
    }

    const arr = new JavaReferenceArray(elemType, dims, len, budget);
    const subType = { name: elemType, dimensions: dims - 1 };
    for (let i = 0; i < len; i++) {
      tick(node);
      const val = evaluateInitializer(node.elements[i], subType, env, thisObj, currentClass);
      arr.set(
        i,
        coerceValueForType(
          val,
          subType,
          isConstant(node.elements[i]),
          budget
        )
      );
    }
    return { type: 'Array', elementType: elemType, dimensions: dims, __objId: nextObjId(), array: arr };
  }

  function fieldLocation(field, name, writableBlank = false) {
    return {
      get: () => field.value,
      set(value, constant, source) {
        if (field.isFinal && !(writableBlank && field.blank)) throw new JavaTypeError('Cannot reassign final field ' + name);
        field.value = coerceValueForType(value, field.declaredType, constant, budget, source);
        field.blank = false;
        return field.value;
      },
    };
  }

  function resolveLValue(targetNode, env, thisObj, currentClass) {
    if (targetNode.type === 'Identifier') {
      const name = targetNode.name;
      if (env.resolve(name)) {
        return {
          get: () => env.read(name),
          set: (val, constant, source) => env.assign(name, coerceValueForType(val, env.resolve(name).typeDesc, constant, budget, source)),
        };
      }
      if (thisObj && thisObj.fields?.has(name)) {
        const field = thisObj.fields.get(name);
        return fieldLocation(field, name, env.constructorOwner === field.declaringClass);
      }
      const field = staticField(currentClass, name);
      if (field) return fieldLocation(field, name);
      fail(`Unknown variable or field "${name}"`, targetNode);
    }

    if (targetNode.type === 'IndexExpression') {
      const arrObj = evaluate(targetNode.object, env, thisObj, currentClass);
      if (!arrObj || arrObj.type === 'null') fail('NullPointerException: array is null', targetNode);
      if (arrObj.type !== 'Array') fail('Target is not an array', targetNode);
      const idxVal = evaluate(targetNode.index, env, thisObj, currentClass);
      const idx = indexValue(idxVal);
      return {
        get: () => arrObj.array.get(idx),
        set: (val, constant) => arrObj.array.set(idx, convertElement(arrObj, val, constant)),
      };
    }

    if (targetNode.type === 'MemberExpression') {
      if (targetNode.object.type === 'Identifier' && classes.has(targetNode.object.name) && !env.resolve(targetNode.object.name)) {
        const cn = targetNode.object.name;
        const sf = staticField(cn, targetNode.property);
        if (!sf) fail('Unknown static field ' + cn + '.' + targetNode.property, targetNode);
        return fieldLocation(sf, targetNode.property);
      }
      const obj = evaluate(targetNode.object, env, thisObj, currentClass);
      if (!obj || obj.type === 'null') fail('NullPointerException', targetNode);
      const f = obj.fields?.get(targetNode.property);
      if (!f) fail(`Unknown field "${targetNode.property}"`, targetNode);
      return fieldLocation(f, targetNode.property, obj === thisObj && env.constructorOwner === f.declaringClass);

    }

    fail('Invalid assignment target', targetNode);
  }

  function readIdentifier(name, env, thisObj, currentClass, node) {
    const local = env.read(name);
    if (local !== undefined) return local;
    if (thisObj && thisObj.fields?.has(name)) {
      return thisObj.fields.get(name).value;
    }
    let cur = currentClass;
    while (cur && classes.has(cur)) {
      ensureStaticInitialized(cur);
      const cls = classes.get(cur);
      if (cls.staticFields.has(name)) return cls.staticFields.get(name).value;
      cur = cls.superClass;
    }
    fail(`Unknown variable "${name}"`, node);
  }

  function evaluate(node, env, thisObj, currentClass) {
    return bounded(node, () => {
      switch (node.type) {
        case 'Literal': {
          const val = literalToValue(node);
          if (val.type === 'String') {
            return intern(val.value);
          }
          return val;
        }

        case 'ThisExpression':
          if (!thisObj) fail('"this" cannot be used in a static context', node);
          return thisObj;

        case 'SuperExpression':
          if (!thisObj) fail('"super" cannot be used in a static context', node);
          return thisObj;

        case 'Identifier': {
          const desc = env.resolve(node.name)?.typeDesc || thisObj?.fields?.get(node.name)?.declaredType ||
            classes.get(currentClass)?.staticFields.get(node.name)?.declaredType;
          if (desc && desc.name !== 'var') expressionTypes.set(node, typeName(desc));
          return readIdentifier(node.name, env, thisObj, currentClass, node);
        }

        case 'UnaryExpression': {
          if (
            node.operator === '-' &&
            node.argument.type === 'Literal' &&
            node.argument.literalType === 'NUMBER'
          ) {
            return parseNumericLiteral(node.argument.value, { negative: true });
          }

          const value = unbox(evaluate(node.argument, env, thisObj, currentClass));

          if (node.operator === '!') {
            return boolVal(!requireBoolean(value));
          }

          if (node.operator === '~') {
            if (!['byte', 'short', 'char', 'int', 'long'].includes(value.type)) {
              fail('Bitwise ~ requires integral operand', node);
            }
            if (value.type === 'long') {
              return createPrimitive('long', ~value.value);
            }
            return createPrimitive('int', ~widenPrimitive(value, 'int').value);
          }

          if (!isNumericType(value.type)) {
            fail('Numeric operand required', node);
          }

          const type = ['byte', 'short', 'char'].includes(value.type) ? 'int' : value.type;
          const promoted = widenPrimitive(value, type);

          return createPrimitive(
            type,
            node.operator === '-' ? -promoted.value : promoted.value
          );
        }

        case 'CastExpression': {
          const val = evaluate(node.argument, env, thisObj, currentClass);
          const target = node.targetType.name;
          if (node.targetType.dimensions === 0 && PRIMITIVE_SET.has(target)) {
            return castPrimitive(unbox(val), target);
          }
          if (!assignable(valueType(val), typeName(node.targetType), classes)) fail('ClassCastException', node);
          expressionTypes.set(node, typeName(node.targetType));
          return val;
        }

        case 'InstanceofExpression': {
          const left = evaluate(node.left, env, thisObj, currentClass);
          if (!left || left.type === 'null') return boolVal(false);
          return boolVal(assignable(valueType(left), typeName(node.targetType), classes));
        }

        case 'BinaryExpression': {
          const left = evaluate(node.left, env, thisObj, currentClass);

          if (node.operator === '&&') {
            const first = requireBoolean(left);
            return boolVal(first && requireBoolean(evaluate(node.right, env, thisObj, currentClass)));
          }

          if (node.operator === '||') {
            const first = requireBoolean(left);
            return boolVal(first || requireBoolean(evaluate(node.right, env, thisObj, currentClass)));
          }

          const right = evaluate(node.right, env, thisObj, currentClass);

          if (node.operator === '+' && (expressionTypes.get(node) === 'String' || left.type === 'String' || right.type === 'String')) {
            const text = formatJavaValue(left, budget) + formatJavaValue(right, budget);
            if (text.length > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
              throw new JavaResourceError('Java string length limit exceeded');
            }
            budget.reserveString(text.length);
            return isConstant(node) ? intern(text) : Object.freeze({ type: 'String', value: text });
          }

          if (['==', '!='].includes(node.operator)) {
            const leftType = expressionTypes.get(node.left) || valueType(left);
            const rightType = expressionTypes.get(node.right) || valueType(right);
            if (!PRIMITIVE_SET.has(leftType) && !PRIMITIVE_SET.has(rightType)) {
              const equal = left.type === 'null' ? right.type === 'null' : left === right;
              return boolVal(node.operator === '==' ? equal : !equal);
            }
            const a = unbox(left), b = unbox(right);
            if (a.type === 'boolean' && b.type === 'boolean') {
              return boolVal(node.operator === '==' ? a.value === b.value : a.value !== b.value);
            }
          }

          if (['&', '|', '^', '<<', '>>', '>>>'].includes(node.operator)) {
            return bitwiseBinary(node.operator, unbox(left), unbox(right));
          }

          return numericBinary(node.operator, unbox(left), unbox(right));
        }

        case 'ConditionalExpression': {
          const test = requireBoolean(evaluate(node.test, env, thisObj, currentClass));
          const res = test
            ? evaluate(node.consequent, env, thisObj, currentClass)
            : evaluate(node.alternate, env, thisObj, currentClass);
          const type = expressionTypes.get(node);
          return type && isNumericType(type) && isNumericType(res.type) ? widenPrimitive(res, type) : res;
        }

        case 'AssignmentExpression': {
          const lval = resolveLValue(node.left, env, thisObj, currentClass);

          if (node.operator === '=') {
            const rhs = evaluate(node.right, env, thisObj, currentClass);
            return lval.set(rhs, isConstant(node.right), expressionTypes.get(node.right));
          }

          const original = lval.get();
          const stringTarget = expressionTypes.get(node.left) === 'String';
          const previous = stringTarget ? original : unbox(original);
          const right = evaluate(node.right, env, thisObj, currentClass);
          const op = node.operator.slice(0, -1);

          if (op === '+' && stringTarget) {
            const text = formatJavaValue(previous, budget) + formatJavaValue(right, budget);
            if (text.length > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
              throw new JavaResourceError('Java string length limit exceeded');
            }
            budget.reserveString(text.length);
            return lval.set(Object.freeze({ type: 'String', value: text }));
          }

          let next;
          if (['&', '|', '^', '<<', '>>', '>>>'].includes(op)) {
            next = bitwiseBinary(op, previous, unbox(right));
          } else {
            next = numericBinary(op, previous, unbox(right));
          }

          // Compound assignment includes implicit narrowing cast to LHS type
          const narrowed = PRIMITIVE_SET.has(previous.type) && next.type !== previous.type
            ? castPrimitive(next, previous.type)
            : next;

          return lval.set(narrowed);
        }

        case 'UpdateExpression': {
          const lval = resolveLValue(node.argument, env, thisObj, currentClass);
          const previous = unbox(lval.get());
          if (!isNumericType(previous.type)) {
            fail('Update expression requires a numeric variable', node);
          }
          const delta = createPrimitive(previous.type === 'long' ? 'long' : 'int', previous.type === 'long' ? 1n : 1);
          const rawNext = numericBinary(node.operator === '++' ? '+' : '-', previous, delta);
          const next = rawNext.type !== previous.type ? castPrimitive(rawNext, previous.type) : rawNext;
          lval.set(next);
          return node.prefix ? next : previous;
        }

        case 'MemberExpression': {
          const objNode = node.object;
          if (objNode.type === 'Identifier' && !env.resolve(objNode.name)) {
            const name = objNode.name;
            if (name === 'System' && node.property === 'in') {
              return Object.freeze({ type: 'SystemIn', value: 'System.in' });
            }
            if (name === 'Integer') {
              if (node.property === 'MAX_VALUE') return intVal(2147483647);
              if (node.property === 'MIN_VALUE') return intVal(-2147483648);
            }
            if (name === 'Long') {
              if (node.property === 'MAX_VALUE') return createPrimitive('long', 9223372036854775807n);
              if (node.property === 'MIN_VALUE') return createPrimitive('long', -9223372036854775808n);
            }
            if (name === 'Math') {
              if (node.property === 'PI') return createPrimitive('double', Math.PI);
              if (node.property === 'E') return createPrimitive('double', Math.E);
            }
            if (classes.has(name)) {
              ensureStaticInitialized(name);
              const sf = staticField(name, node.property);
              if (sf) return sf.value;
            }
          }

          const obj = evaluate(objNode, env, thisObj, currentClass);
          if (!obj || obj.type === 'null') fail('NullPointerException', node);
          if (obj.type === 'Array' && node.property === 'length') {
            return intVal(obj.array.length);
          }
          if (obj.type === 'Object' && obj.fields?.has(node.property)) {
            return obj.fields.get(node.property).value;
          }
          return fail(`Unknown property "${node.property}"`, node);
        }

        case 'IndexExpression': {
          const arrObj = evaluate(node.object, env, thisObj, currentClass);
          if (!arrObj || arrObj.type === 'null') fail('NullPointerException', node);
          if (arrObj.type !== 'Array') fail('Cannot index non-array value', node);
          const idx = indexValue(evaluate(node.index, env, thisObj, currentClass));
          return arrObj.array.get(idx);
        }

        case 'NewArrayExpression': {
          if (node.initializer) {
            return evaluateInitializer(
              node.initializer,
              { name: node.elementType, dimensions: node.emptyDimensions || 1 },
              env,
              thisObj,
              currentClass
            );
          }
          const dimSizes = node.dimensions.map(d => indexValue(evaluate(d, env, thisObj, currentClass)));
          if (dimSizes.some(n => n < 0)) fail('NegativeArraySizeException', node);
          const totalDims = dimSizes.length + (node.emptyDimensions || 0);
          return createMultiDimArray(node.elementType, dimSizes, totalDims, node);
        }

        case 'NewObjectExpression': {
          const argValues = node.args.map(a => evaluate(a, env, thisObj, currentClass));
          const argTypes = node.args.map((a, i) => expressionTypes.get(a) || valueType(argValues[i]));
          const stdObj = createStdLibObject(node.className, argValues, {
            stdin,
            budget,
            nextObjId,
            tick,
            node,
          });
          if (stdObj) return stdObj;

          if (classes.has(node.className)) {
            return instantiateUserClass(node.className, argValues, argTypes, node);
          }

          if (['Exception', 'RuntimeException', 'IllegalArgumentException', 'IllegalStateException', 'NullPointerException', 'IndexOutOfBoundsException'].includes(node.className)) {
            budget.reserve(48);
            const msg = argValues[0]?.type === 'String' ? argValues[0].value : '';
            return {
              type: 'Object',
              className: node.className,
              __objId: nextObjId(),
              fields: new Map([['message', { declaredType: { name: 'String', dimensions: 0 }, value: { type: 'String', value: msg }, isFinal: true }]]),
            };
          }

          return fail(`Unsupported or unknown class: ${node.className}`, node);
        }

        case 'CallExpression': {
          if (isConsoleOutOrErr(node)) {
            const isErr = node.callee.object.property === 'err';
            const argValues = node.args.map(a => evaluate(a, env, thisObj, currentClass));
            if (node.callee.property === 'printf') {
              formatPrintf(argValues, budget, text => appendOutput(text, node, isErr));
              return VOID_VAL;
            }
            const text = argValues.length ? formatJavaValue(argValues[0], budget) : '';
            appendOutput(text + (node.callee.property === 'println' ? '\n' : ''), node, isErr);
            return VOID_VAL;
          }

          const receiver = node.callee.object;
          const staticReceiver = receiver?.type === 'Identifier' && !env.resolve(receiver.name) &&
            (classes.has(receiver.name) || SUPPORTED_STDLIB_CLASSES.includes(receiver.name));
          const receiverValue = receiver && !staticReceiver ? evaluate(receiver, env, thisObj, currentClass) : null;
          const argValues = node.args.map(a => evaluate(a, env, thisObj, currentClass));
          const argTypes = node.args.map((a, i) => expressionTypes.get(a) || valueType(argValues[i]));
          function call(found, receiver) {
            expressionTypes.set(node, typeName(found.method.returnType));
            const isStatic = found.method.modifiers.includes('static');
            if (receiver && !isStatic && node.callee.object?.type !== 'SuperExpression') {
              const actual = findOverride(receiver.className, signature(found.method));
              if (actual) found = actual;
            }
            return invokeCallable(found.method, argValues, isStatic ? null : receiver, found.owner, node);
          }
          const callee = node.callee;

          if (callee.type === 'Identifier') {
            if (thisObj) {
              const found = findMethod(currentClass, callee.name, argTypes, false);
              if (found) return call(found, thisObj);
            }
            if (currentClass) {
              const found = findMethod(currentClass, callee.name, argTypes, true);
              if (found) return call(found, null);
            }
            fail(`Unknown method "${callee.name}"`, node);
          }

          if (callee.type === 'MemberExpression') {
            const objNode = callee.object;
            if (objNode.type === 'Identifier' && !env.resolve(objNode.name)) {
              const cn = objNode.name;
              if (['Math', 'Arrays', 'Collections', 'Integer', 'Long', 'Double', 'Character', 'String', 'Objects'].includes(cn)) {
                return callStdLibStaticMethod(cn, callee.property, argValues, {
                  argTypes,
                  convertElement,
                  budget,
                  nextObjId,
                  tick,
                  node,
                  fail,
                });
              }
              if (classes.has(cn)) {
                ensureStaticInitialized(cn);
                const found = findMethod(cn, callee.property, argTypes, true);
                if (found) return call(found, null);
                fail(`Unknown static method ${cn}.${callee.property}`, node);
              }
            }

            const target = receiverValue;
            if (!target || target.type === 'null') {
              fail(`NullPointerException: cannot invoke "${callee.property}" on null`, node);
            }
            if (target.type === 'String') {
              return callStringMethod(target, callee.property, argValues, {
                budget,
                nextObjId,
                tick,
                node,
                fail,
              });
            }
            if (target.type === 'Object') {
              if (target.internal || target.boxedValue !== undefined) {
                return callStdLibInstanceMethod(target, callee.property, argValues, {
                  argTypes,
                  budget,
                  nextObjId,
                  tick,
                  node,
                  fail,
                });
              }
              if (callee.property === 'getMessage' && target.fields?.has('message')) {
                return target.fields.get('message').value;
              }
              const lookupClass = objNode.type === 'SuperExpression'
                ? classes.get(currentClass)?.superClass
                : expressionTypes.get(objNode) || target.className;
              const found = findMethod(lookupClass, callee.property, argTypes, false);
              if (found) {
                return call(found, target);
              }
            }
            fail(`Unsupported method call "${callee.property}"`, node);
          }

          return fail('Unsupported method call', node);
        }

        default:
          fail(`Unsupported expression: ${node.type}`, node);
      }
    });
  }

  function executeStatement(node, env, thisObj, currentClass) {
    return bounded(node, () => {
      switch (node.type) {
        case 'BlockStatement': {
          const child = new Scope(env);
          for (const stmt of node.body) {
            const signal = executeStatement(stmt, child, thisObj, currentClass);
            if (signal) return signal;
          }
          return null;
        }

        case 'EmptyStatement':
          return null;

        case 'VariableDeclaration':
          for (const decl of node.declarations) {
            tick(decl);
            if (decl.name === 'System') fail('Reserved educational runtime name', decl);
            let val;
            if (decl.init) {
              val = evaluateInitializer(decl.init, node.declaredType, env, thisObj, currentClass);
              val = coerceValueForType(val, node.declaredType, isConstant(decl.init), budget, expressionTypes.get(decl.init));
            }
            env.declare(decl.name, node.declaredType, val, { isFinal: node.isFinal });
          }
          return null;

        case 'ExpressionStatement':
          evaluate(node.expression, env, thisObj, currentClass);
          return null;

        case 'IfStatement': {
          const cond = requireBoolean(evaluate(node.test, env, thisObj, currentClass));
          const branch = cond ? node.consequent : node.alternate;
          return branch ? executeStatement(branch, env, thisObj, currentClass) : null;
        }

        case 'WhileStatement':
          while (requireBoolean(evaluate(node.test, env, thisObj, currentClass))) {
            tick(node);
            const signal = executeStatement(node.body, env, thisObj, currentClass);
            if (signal === 'break') break;
            if (signal && typeof signal === 'object' && signal.type === 'return') return signal;
          }
          return null;

        case 'DoWhileStatement':
          do {
            tick(node);
            const signal = executeStatement(node.body, env, thisObj, currentClass);
            if (signal === 'break') break;
            if (signal && typeof signal === 'object' && signal.type === 'return') return signal;
          } while (requireBoolean(evaluate(node.test, env, thisObj, currentClass)));
          return null;

        case 'ForStatement': {
          const loopEnv = new Scope(env);
          if (node.init) {
            if (node.init.type === 'VariableDeclaration') {
              executeStatement(node.init, loopEnv, thisObj, currentClass);
            } else {
              evaluate(node.init, loopEnv, thisObj, currentClass);
            }
          }
          while (!node.test || requireBoolean(evaluate(node.test, loopEnv, thisObj, currentClass))) {
            tick(node);
            const signal = executeStatement(node.body, loopEnv, thisObj, currentClass);
            if (signal === 'break') break;
            if (signal && typeof signal === 'object' && signal.type === 'return') return signal;
            for (const upd of node.update) {
              evaluate(upd, loopEnv, thisObj, currentClass);
            }
          }
          return null;
        }

        case 'EnhancedForStatement': {
          const iterable = evaluate(node.iterable, env, thisObj, currentClass);
          if (!iterable || iterable.type === 'null') fail('NullPointerException in for-each', node);
          let items;
          if (iterable.type === 'Array') {
            budget.reserveArray(iterable.array.length);
            items = [];
            for (let i = 0; i < iterable.array.length; i++) {
              tick(node);
              items.push(iterable.array.get(i));
            }
          } else {
            items = collectionItems(iterable, { budget, tick, node });
            if (!items) fail('Enhanced for-each requires an array or supported collection', node);
          }

          for (const item of items) {
            tick(node);
            const iterEnv = new Scope(env);
            const coerced = coerceValueForType(item, node.declaredType, false, budget);
            iterEnv.declare(node.name, node.declaredType, coerced, { isFinal: node.isFinal });
            const signal = executeStatement(node.body, iterEnv, thisObj, currentClass);
            if (signal === 'break') break;
            if (signal && typeof signal === 'object' && signal.type === 'return') return signal;
          }
          return null;
        }

        case 'SwitchStatement': {
          const disc = evaluate(node.discriminant, env, thisObj, currentClass);
          const switchEnv = new Scope(env);
          let matched = false;
          let defaultIndex = -1;
          for (let i = 0; i < node.cases.length; i++) {
            const c = node.cases[i];
            if (c.test === null) {
              defaultIndex = i;
              continue;
            }
            const caseVal = evaluate(c.test, env, thisObj, currentClass);
            if (javaValuesEqual(disc, caseVal)) {
              matched = true;
              for (let j = i; j < node.cases.length; j++) {
                for (const s of node.cases[j].consequent) {
                  const sig = executeStatement(s, switchEnv, thisObj, currentClass);
                  if (sig === 'break') return null;
                  if (sig === 'continue' || (sig && typeof sig === 'object')) return sig;
                }
              }
              return null;
            }
          }
          if (!matched && defaultIndex >= 0) {
            for (let j = defaultIndex; j < node.cases.length; j++) {
              for (const s of node.cases[j].consequent) {
                const sig = executeStatement(s, switchEnv, thisObj, currentClass);
                if (sig === 'break') return null;
                if (sig === 'continue' || (sig && typeof sig === 'object')) return sig;
              }
            }
          }
          return null;
        }

        case 'TryStatement': {
          let pendingReturn = null;
          let pendingThrow;
          try {
            try {
              pendingReturn = executeStatement(node.block, env, thisObj, currentClass);
            } catch (err) {
              if (err instanceof JavaResourceError || (err instanceof JavaRuntimeError && /instruction limit|deadline exceeded|evaluation depth/i.test(err.message))) {
                throw err;
              }
              let exObj;
              if (err instanceof JavaThrownException) {
                exObj = err.exceptionObj;
              } else {
                const exName = classifyRuntimeExceptionName(err);
                if (!exName) throw err;
                budget.reserve(64);
                exObj = {
                  type: 'Object',
                  className: exName,
                  __objId: nextObjId(),
                  fields: new Map([['message', { declaredType: { name: 'String', dimensions: 0 }, value: { type: 'String', value: err.message || exName }, isFinal: true }]]),
                };
              }
              let caught = false;
              for (const handler of node.handlers) {
                if (assignable(exObj.className, handler.paramType.name, classes)) {
                  caught = true;
                  const catchEnv = new Scope(env);
                  catchEnv.declare(handler.paramName, handler.paramType, exObj, { isFinal: false });
                  pendingReturn = executeStatement(handler.body, catchEnv, thisObj, currentClass);
                  break;
                }
              }
              if (!caught) {
                throw err;
              }
            }
          } catch (err) {
            if (!(err instanceof JavaThrownException) && !classifyRuntimeExceptionName(err)) throw err;
            pendingThrow = err;
          }
          if (node.finalizer) {
            const final = executeStatement(node.finalizer, env, thisObj, currentClass);
            if (final) return final;
          }
          if (pendingThrow) throw pendingThrow;
          return pendingReturn;
        }

        case 'ThrowStatement': {
          const exObj = evaluate(node.argument, env, thisObj, currentClass);
          if (!exObj || exObj.type === 'null') fail('NullPointerException: cannot throw null', node);
          if (!assignable(valueType(exObj), 'Throwable', classes)) fail('throw requires a Throwable', node);
          throw new JavaThrownException(exObj, node);
        }

        case 'BreakStatement':
          return 'break';

        case 'ContinueStatement':
          return 'continue';

        case 'ReturnStatement':
          return {
            constant: isConstant(node.argument),
            type: 'return',
            value: node.argument ? evaluate(node.argument, env, thisObj, currentClass) : VOID_VAL,
            sourceType: expressionTypes.get(node.argument),
          };

        default:
          fail(`Unsupported statement: ${node.type}`, node);
      }
    });
  }

  try {
    for (const limit of [timeoutMs, maxInstructions, maxOutputChars]) {
      if (!Number.isFinite(limit) || limit < 0) fail('Invalid Java execution limit');
    }
    timeoutMs = Math.min(timeoutMs, JAVA_INTERPRETER_LIMITS.TIMEOUT_MS);
    maxInstructions = Math.min(maxInstructions, JAVA_INTERPRETER_LIMITS.MAX_INSTRUCTIONS);
    maxOutputChars = Math.min(maxOutputChars, JAVA_INTERPRETER_LIMITS.MAX_OUTPUT_CHARS);
    if (typeof stdin !== 'string' || stdin.length > 4096) fail('Java stdin length limit exceeded');
    if (sourceFiles && (!Array.isArray(sourceFiles) || sourceFiles.length > 64 ||
        sourceFiles.some(f => typeof f?.content !== 'string'))) fail('Invalid Java source files');
    const files = Array.isArray(sourceFiles) && sourceFiles.length
      ? sourceFiles.filter(f => f && typeof f.content === 'string')
      : [{ name: entryFile || 'Main.java', content: source }];

    let totalBytes = 0;
    const encoder = new TextEncoder();
    for (const f of files) {
      const len = typeof f.content === 'string' && f.content.length <= JAVA_INTERPRETER_LIMITS.MAX_FILE_BYTES
        ? encoder.encode(f.content).byteLength : Infinity;
      if (len > JAVA_INTERPRETER_LIMITS.MAX_FILE_BYTES) {
        fail(`Java source file "${f.name}" exceeds ${JAVA_INTERPRETER_LIMITS.MAX_FILE_BYTES} bytes`);
      }
      totalBytes += len;
    }
    if (totalBytes > JAVA_INTERPRETER_LIMITS.MAX_PROJECT_BYTES) {
      fail(`Java project exceeds ${JAVA_INTERPRETER_LIMITS.MAX_PROJECT_BYTES} bytes`);
    }

    for (const f of files) {
      const ast = parseJava(f.content);
      if (ast.packageName) fail('Packages are unsupported in educational Java', ast);
      for (const imp of ast.imports) {
        if (!isImportAllowed(imp.path)) {
          fail(`Unsupported or disallowed Java import: ${imp.path}`, imp);
        }
      }
      for (const cls of ast.classes) {
        registerClass(cls);
      }
    }

    for (const cls of classes.values()) {
      const seen = new Set();
      for (let base = cls; base; base = classes.get(base.superClass)) {
        tick(base.node);
        if (seen.size >= JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH) fail('Class hierarchy depth limit exceeded', base.node);
        if (seen.has(base)) fail('Cyclic inheritance involving ' + base.name, base.node);
        seen.add(base);
        if (base.superClass && base.superClass !== 'Object' && !classes.has(base.superClass)) {
          fail('Unsupported or unknown superclass ' + base.superClass, base.node);
        }
      }
      const fieldNames = new Set();
      for (const field of cls.fields) {
        if (fieldNames.has(field.name)) fail('Duplicate field ' + field.name, field);
        fieldNames.add(field.name);
        for (let base = classes.get(cls.superClass); base; base = classes.get(base.superClass)) {
          if (base.fields.some(f => f.name === field.name)) fail('Inherited field hiding is unsupported', field);
        }
      }
      const signatures = new Set();
      for (const method of [...cls.methods, ...cls.constructors]) {
        const key = method.type + signature(method);
        if (signatures.has(key)) fail('Duplicate signature ' + signature(method), method);
        signatures.add(key);
        if (new Set(method.params.map(p => p.name)).size !== method.params.length) fail('Duplicate parameter', method);
        for (const p of method.params) if (p.varargs && method.name !== 'main') fail('Variable-arity calls are unsupported', p);
      }
    }

    const ALLOWED_MATH_METHODS = new Set([
      'abs', 'max', 'min', 'pow', 'sqrt', 'cbrt', 'floor', 'ceil', 'round',
      'log', 'log10', 'exp', 'sin', 'cos', 'tan',
    ]);

    let lexical = new Map();
    let owner;
    let staticContext = false;
    let constructorPrefix;
    const knownNames = new Set([...SUPPORTED_STDLIB_CLASSES, ...PRIMITIVE_SET, 'Object', 'Number',
      'Comparable', 'Byte', 'Short', 'CharSequence', 'Collection', 'Iterable', 'List', 'Map', 'Set', 'Deque', 'Comparator']);
    function knownType(name, node) {
      if (name !== 'void' && name !== 'var' && !knownNames.has(name) && !classes.has(name) &&
          !assignable(name, 'Throwable', classes)) fail('Unsupported or unknown class: ' + name, node);
    }
    function fieldType(cls, name) {
      for (; cls; cls = classes.get(cls.superClass)) {
        const field = cls.fields.find(f => f.name === name);
        if (field) return typeName(field.declaredType);
      }
    }
    function checkConversion(expression, target) {
      if (!expression || !target) return;
      if (expression.type === 'ArrayInitializer') {
        if (!target.endsWith('[]')) fail('Array initializer requires an array type', expression);
        for (const element of expression.elements) checkConversion(element, target.slice(0, -2));
        return;
      }
      const source = expressionTypes.get(expression);
      if (!source || invocationCompatible(source, target, classes, true)) return;
      const narrowTarget = { Byte: 'byte', Short: 'short', Character: 'char' }[target] || target;
      if (isConstant(expression) && source === 'int' && ['byte', 'short', 'char'].includes(narrowTarget)) {
        const v = constantLocals.get(expression) || evaluate(expression, new Scope(), null, owner.name);
        if (canConstantNarrow(v, narrowTarget)) return;
      }
      fail('Cannot implicitly convert ' + source + ' to ' + target, expression);
    }

    function infer(node) {
      const typeOf = child => expressionTypes.get(child);
      switch (node.type) {
        case 'Literal': return literalToValue(node).type;
        case 'ThisExpression':
        case 'SuperExpression':
          if (staticContext) fail('Cannot use this or super in a static context', node);
          return node.type === 'ThisExpression' ? owner.name : owner.superClass;
        case 'Identifier':
          if (lexical.has(node.name + ':constant')) constantLocals.set(node, lexical.get(node.name + ':constant'));
          if (lexical.has(node.name + '<>')) genericArgs.set(node, lexical.get(node.name + '<>'));
          if (lexical.has(node.name)) return lexical.get(node.name);
          if (fieldType(owner, node.name)) return fieldType(owner, node.name);
          if (!knownNames.has(node.name) && !classes.has(node.name)) fail('Unknown variable ' + node.name, node);
          return undefined;
        case 'NewObjectExpression':
          knownType(node.className, node);
          if (classes.has(node.className) && node.args.every(a => typeOf(a))) {
            const ctors = classes.get(node.className).constructors;
            if ((ctors.length || node.args.length) &&
                !selectOverload(ctors.map(method => ({ method })), node.args.map(typeOf), classes, node.className)) {
              fail('No matching constructor for ' + node.className, node);
            }
          }
          if (node.typeArgs?.length) genericArgs.set(node, node.typeArgs);
          return node.className;
        case 'NewArrayExpression': return node.elementType + '[]'.repeat(node.dimensions.length + (node.emptyDimensions || 0));
        case 'CastExpression': knownType(node.targetType.name, node); return typeName(node.targetType);
        case 'InstanceofExpression': return 'boolean';
        case 'UnaryExpression': {
          if (node.operator === '!') return 'boolean';
          if (node.operator === '-' && node.argument.literalType === 'NUMBER') return parseNumericLiteral(node.argument.value, { negative: true }).type;
          const t = typeOf(node.argument);
          return ['byte', 'short', 'char'].includes(t) ? 'int' : t;
        }
        case 'AssignmentExpression':
          if (node.operator === '=' && typeOf(node.left)) checkConversion(node.right, typeOf(node.left));
          return typeOf(node.left);
        case 'UpdateExpression': return typeOf(node.argument);
        case 'MemberExpression': {
          const receiver = typeOf(node.object) || node.object.name;
          if (receiver === 'System' && node.property === 'in') return 'SystemIn';
          if (['Integer', 'Long'].includes(receiver) && ['MAX_VALUE', 'MIN_VALUE'].includes(node.property)) return receiver === 'Long' ? 'long' : 'int';
          if (receiver === 'Math' && ['E', 'PI'].includes(node.property)) return 'double';
          if (receiver?.endsWith('[]') && node.property === 'length') return 'int';
          return fieldType(classes.get(receiver), node.property);
        }
        case 'IndexExpression': {
          const arr = typeOf(node.object);
          if (typeOf(node.index)) checkConversion(node.index, 'int');
          return arr?.endsWith('[]') ? arr.slice(0, -2) : undefined;
        }
        case 'BinaryExpression': {
          const a = typeOf(node.left), b = typeOf(node.right);
          if (['==', '!=', '>', '<', '>=', '<=', '&&', '||'].includes(node.operator)) return 'boolean';
          if (node.operator === '+' && (a === 'String' || b === 'String')) return 'String';
          if (['<<', '>>', '>>>'].includes(node.operator)) return a === 'long' ? 'long' : 'int';
          if (isNumericType(a) && isNumericType(b)) return numericPromotion({ type: a }, { type: b });
          break;
        }
        case 'ConditionalExpression': {
          const a = typeOf(node.consequent), b = typeOf(node.alternate);
          if (!a || !b) break;
          if (a === b) return a;
          if (isNumericType(a) && isNumericType(b)) return numericPromotion({ type: a }, { type: b });
          if (assignable(a, b, classes)) return b;
          if (assignable(b, a, classes)) return a;
          break;
        }
        case 'CallExpression': {
          if (isConsoleOutOrErr(node)) {
            if (node.args.some(a => typeOf(a) === 'void')) fail('Cannot print a void result', node);
            return 'void';
          }
          if (['SuperExpression', 'ThisExpression'].includes(node.callee.type)) {
            if (node !== constructorPrefix) fail('Constructor delegation must be the first constructor statement', node);
            return 'void';
          }
          const receiver = node.callee.object;
          const cls = receiver ? classes.get(typeOf(receiver) || receiver.name) : owner;
          const types = node.args.map(typeOf);
          if (!cls) {
            const receiverType = typeOf(receiver) || receiver?.name;
            const method = node.callee.property;
            if (!receiverType || !method) break;
            const generic = genericArgs.get(receiver) || [];
            if (generic.length) {
              const map = receiverType.endsWith('Map');
              if (map && ['put', 'putIfAbsent'].includes(method)) {
                checkConversion(node.args[0], generic[0]);
                checkConversion(node.args[1], generic[1]);
              } else if (['add', 'offer', 'set', 'push', 'addLast', 'addFirst', 'offerFirst', 'offerLast'].includes(method)) {
                checkConversion(node.args.at(-1), generic[0]);
              }
              if (method === 'keySet') genericArgs.set(node, [generic[0]]);
              if (method === 'values') genericArgs.set(node, [generic[1]]);
            }
            return libraryCallType(receiverType, method, types, generic, !typeOf(receiver));
          }
          if (types.some(t => !t)) break;
          const name = node.callee.name || node.callee.property;
          if (!name) break;
          const method = findMethod(cls.name, name, types, receiver ? !typeOf(receiver) : staticContext);
          if (!method) fail('Unknown method or incompatible arguments: ' + name, node);
          return typeName(method.method.returnType);
        }
      }
    }

    function validateExpression(node, depth = 0) {
      visitExpression(node, depth);
      const type = infer(node);
      if (type) expressionTypes.set(node, type);
    }
    function visitExpression(node, depth) {
      tick(node);
      if (depth > JAVA_INTERPRETER_LIMITS.MAX_EVALUATION_DEPTH) {
        fail('Expression validation depth exceeded', node);
      }
      const visit = child => validateExpression(child, depth + 1);
      switch (node.type) {
        case 'Literal':
          literalToValue(node);
          return;
        case 'Identifier':
        case 'ThisExpression':
        case 'SuperExpression':
          return;
        case 'UnaryExpression':
          if (
            node.operator === '-' &&
            node.argument.type === 'Literal' &&
            node.argument.literalType === 'NUMBER'
          ) {
            parseNumericLiteral(node.argument.value, { negative: true });
            return;
          }
          visit(node.argument);
          return;
        case 'CastExpression':
        case 'InstanceofExpression':
          visit(node.argument || node.left);
          return;
        case 'BinaryExpression':
          visit(node.left);
          visit(node.right);
          return;
        case 'ConditionalExpression':
          visit(node.test);
          visit(node.consequent);
          visit(node.alternate);
          return;
        case 'AssignmentExpression':
          visit(node.left);
          visit(node.right);
          return;
        case 'UpdateExpression':
          visit(node.argument);
          return;
        case 'MemberExpression':
          if (
            node.object?.type === 'Identifier' &&
            node.object.name === 'System'
          ) {
            if (node.property === 'in') return;
            if (['out', 'err'].includes(node.property)) {
              fail('System.out/err cannot be used as a value expression', node);
            }
          }
          visit(node.object);
          return;
        case 'IndexExpression':
          visit(node.object);
          visit(node.index);
          return;
        case 'NewArrayExpression':
          knownType(node.elementType, node);
          for (const d of node.dimensions) { visit(d); checkConversion(d, 'int'); }
          if (node.initializer) {
            visit(node.initializer);
            checkConversion(node.initializer, node.elementType + '[]'.repeat(node.emptyDimensions));
          }
          return;
        case 'ArrayInitializer':
          for (const el of node.elements) visit(el);
          return;
        case 'NewObjectExpression':
          for (const a of node.args) visit(a);
          return;
        case 'CallExpression':
          if (isConsoleOutOrErr(node)) {
            if (node.callee.property !== 'printf') {
              if (
                node.args.length > 1 ||
                (node.args.length === 0 && node.callee.property === 'print')
              ) {
                fail('Invalid console argument count', node);
              }
            }
            for (const a of node.args) visit(a);
            return;
          }
          if (
            node.callee?.type === 'MemberExpression' &&
            node.callee.object?.type === 'Identifier' &&
            node.callee.object.name === 'Math' &&
            !ALLOWED_MATH_METHODS.has(node.callee.property)
          ) {
            fail(`Unsupported Math method: ${node.callee.property}`, node);
          }
          if (node.callee?.type === 'MemberExpression') {
            visit(node.callee.object);
          } else if (node.callee?.type !== 'Identifier') {
            visit(node.callee);
          }
          for (const a of node.args) visit(a);
          return;
        default:
          fail(`Unsupported expression: ${node.type}`, node);
      }
    }

    function validateStatement(node, { loopDepth = 0, switchDepth = 0, returnType = 'void' } = {}, depth = 0) {
      tick(node);
      if (depth > JAVA_INTERPRETER_LIMITS.MAX_EVALUATION_DEPTH) {
        fail('Statement validation depth exceeded', node);
      }
      if (['BlockStatement', 'ForStatement', 'EnhancedForStatement', 'SwitchStatement'].includes(node.type)) {
        const previous = lexical;
        lexical = new Map(lexical);
        validateContents();
        lexical = previous;
      } else validateContents();

      function visit(child, opts = { loopDepth, switchDepth, returnType }) {
        const previous = lexical;
        lexical = new Map(lexical);
        validateStatement(child, opts, depth + 1);
        lexical = previous;
      }

      function validateContents() {
        switch (node.type) {
          case 'BlockStatement':
            for (const s of node.body) validateStatement(s, { loopDepth, switchDepth, returnType }, depth + 1);
            return;
          case 'EmptyStatement':
            return;
          case 'VariableDeclaration':
            for (const decl of node.declarations) {
              if (decl.name === 'System') fail('Reserved educational runtime name', decl);
              if (lexical.has(decl.name)) fail('Variable ' + decl.name + ' is already declared', decl);
              knownType(node.declaredType.name, decl);
              if (decl.init) {
                validateExpression(decl.init);
                if (node.declaredType.name !== 'var') checkConversion(decl.init, typeName(node.declaredType));
              }
              if (node.isFinal && decl.init && isConstant(decl.init) && PRIMITIVE_SET.has(node.declaredType.name)) {
                lexical.set(decl.name + ':constant', constantLocals.get(decl.init) || evaluate(decl.init, new Scope(), null, owner.name));
              }
              if (node.declaredType.typeArgs) {
                const args = genericArgs.get(decl.init);
                if (args && args.join(',') !== node.declaredType.typeArgs.join(',')) fail('Incompatible generic arguments', decl);
                lexical.set(decl.name + '<>', node.declaredType.typeArgs);
              }
              lexical.set(decl.name, node.declaredType.name === 'var' ? expressionTypes.get(decl.init) : typeName(node.declaredType));
            }
            return;
          case 'ExpressionStatement':
            if (!['AssignmentExpression', 'UpdateExpression', 'CallExpression', 'NewObjectExpression'].includes(node.expression.type)) {
              fail('Invalid Java expression statement', node);
            }
            validateExpression(node.expression);
            return;
          case 'IfStatement':
            validateExpression(node.test);
            checkConversion(node.test, 'boolean');
            visit(node.consequent);
            if (node.alternate) visit(node.alternate);
            return;
          case 'WhileStatement':
          case 'DoWhileStatement':
            validateExpression(node.test);
            checkConversion(node.test, 'boolean');
            visit(node.body, { loopDepth: loopDepth + 1, switchDepth, returnType });
            return;
          case 'ForStatement':
            if (node.init) {
              if (node.init.type === 'VariableDeclaration') validateStatement(node.init, { loopDepth, switchDepth, returnType }, depth + 1);
              else validateExpression(node.init);
            }
            if (node.test) { validateExpression(node.test); checkConversion(node.test, 'boolean'); }
            for (const u of node.update) validateExpression(u);
            visit(node.body, { loopDepth: loopDepth + 1, switchDepth, returnType });
            return;
          case 'EnhancedForStatement':
            validateExpression(node.iterable);
            lexical.set(node.name, typeName(node.declaredType));
            visit(node.body, { loopDepth: loopDepth + 1, switchDepth, returnType });
            return;
          case 'SwitchStatement':
            validateExpression(node.discriminant);
            for (const c of node.cases) {
              if (c.test) validateExpression(c.test);
              for (const s of c.consequent) {
                visit(s, { loopDepth, switchDepth: switchDepth + 1, returnType });
              }
            }
            return;
          case 'TryStatement':
            visit(node.block);
            for (const h of node.handlers) {
              if (!assignable(h.paramType.name, 'Throwable', classes)) fail('catch requires an exception type', h);
              const previous = lexical;
              lexical = new Map(lexical).set(h.paramName, h.paramType.name);
              visit(h.body);
              lexical = previous;
            }
            if (node.finalizer) visit(node.finalizer);
            return;
          case 'ThrowStatement':
            validateExpression(node.argument);
            return;
          case 'BreakStatement':
            if (loopDepth === 0 && switchDepth === 0) {
              fail('Loop control used outside a loop', node);
            }
            return;
          case 'ContinueStatement':
            if (loopDepth === 0) {
              fail('Loop control used outside a loop', node);
            }
            return;
          case 'ReturnStatement':
            if (returnType !== 'void' && !node.argument) fail('Missing return value', node);
            if (returnType === 'void' && node.argument) {
              fail('Void method cannot return a value', node);
            }
            if (node.argument) { validateExpression(node.argument); checkConversion(node.argument, returnType); }
            return;
          default:
            fail(`Unsupported statement: ${node.type}`, node);
        }
      }
    }

    for (const cls of classes.values()) {
      owner = cls;
      lexical = new Map();
      for (const f of cls.fields) {
        staticContext = f.modifiers.includes('static');
        knownType(f.declaredType.name, f);
        if (f.init) { validateExpression(f.init); checkConversion(f.init, typeName(f.declaredType)); }
      }
      for (const c of cls.constructors) {
        staticContext = false;
        constructorPrefix = c.body.body[0]?.expression;
        lexical = new Map(c.params.map(p => [p.name, typeName(p.declaredType)]));
        validateStatement(c.body, { loopDepth: 0, switchDepth: 0, returnType: 'void' });
      }
      for (const m of cls.methods) {
        staticContext = m.modifiers.includes('static');
        constructorPrefix = null;
        lexical = new Map(m.params.map(p => [p.name, typeName(p.declaredType)]));
        const ret = typeName(m.returnType);
        knownType(m.returnType.name, m);
        validateStatement(m.body, { loopDepth: 0, switchDepth: 0, returnType: ret });
        if (ret !== 'void' && completions(m.body).has('next')) fail('Missing return in ' + m.name, m);
      }
    }

    const entryClassName = entryFile?.split(/[\\\\/]/).pop().replace(/\.java$/i, '');
    let mainOwner;
    let mainMethod;
    const owners = entryClassName ? [entryClassName] : classes.has('Main') ? ['Main'] :
      [...classes.values()].filter(c => !c.outerName).map(c => c.name);
    for (const owner of owners) {
      const candidate = findOverride(owner, 'main(String[])');
      if (!candidate) continue;
      const m = candidate.method;
      if (typeName(m.returnType) !== 'void' || !['static', 'public'].every(x => m.modifiers.includes(x))) continue;
      if (mainMethod) fail('Ambiguous Java entry point', m);
      mainOwner = owner;
      mainMethod = m;
    }
    if (!mainMethod) fail('Expected public static void main(String[] args)');

    ensureStaticInitialized(mainOwner);

    if (!Array.isArray(args)) fail('Java main arguments must be a String array');
    const argsArr = new JavaReferenceArray('String', 1, args.length, budget);
    for (let i = 0; i < args.length; i++) {
      if (typeof args[i] !== 'string') fail('Java main arguments must be strings');
      const s = args[i];
      budget.reserveString(s.length);
      argsArr.set(i, Object.freeze({ type: 'String', value: s }));
    }
    const argsVal = { type: 'Array', elementType: 'String', dimensions: 1, __objId: nextObjId(), array: argsArr };

    invokeCallable(mainMethod, [argsVal], null, mainOwner, mainMethod);
    return result(true);
  } catch (error) {
    if (error instanceof JavaThrownException) {
      const msg = error.exceptionObj.fields?.get('message')?.value?.value || '';
      const exMsg = `${error.exceptionObj.className}${msg ? `: ${msg}` : ''}`;
      return result(false, new JavaRuntimeError(exMsg, error.node));
    }
    const diagnostic = error?.line
      ? error
      : new JavaRuntimeError(
          error instanceof Error ? error.message : 'Java execution failed',
          currentNode || {}
        );
    return result(false, diagnostic);
  }
}
