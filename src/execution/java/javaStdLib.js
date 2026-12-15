import {
  createPrimitive,
  castPrimitive,
  numericPromotion,
  widenPrimitive,
  formatJavaFloat,
  isNumericType,
  JavaTypeError,
} from './javaTypeSystem.js';
import { BOX, invocationCompatible, valueType } from './javaCompatibility.js';
import { JavaArray, JavaReferenceArray } from './javaArray.js';
import { JAVA_RESOURCE_LIMITS, JavaResourceError } from './javaResourceBudget.js';

export const ALLOWED_JAVA_IMPORTS = Object.freeze(new Set([
  'java.util.*',
  'java.util.ArrayList',
  'java.util.LinkedList',
  'java.util.List',
  'java.util.Stack',
  'java.util.Queue',
  'java.util.Deque',
  'java.util.ArrayDeque',
  'java.util.HashMap',
  'java.util.Map',
  'java.util.TreeMap',
  'java.util.HashSet',
  'java.util.Set',
  'java.util.TreeSet',
  'java.util.PriorityQueue',
  'java.util.Arrays',
  'java.util.Collections',
  'java.util.Comparator',
  'java.util.Scanner',
  'java.util.Objects',
  'java.lang.*',
  'java.lang.Math',
  'java.lang.String',
  'java.lang.StringBuilder',
  'java.lang.Integer',
  'java.lang.Long',
  'java.lang.Double',
  'java.lang.Float',
  'java.lang.Boolean',
  'java.lang.Character',
]));

export const SUPPORTED_STDLIB_CLASSES = Object.freeze([
  'ArrayList',
  'LinkedList',
  'Stack',
  'Queue',
  'ArrayDeque',
  'HashMap',
  'TreeMap',
  'HashSet',
  'TreeSet',
  'PriorityQueue',
  'Arrays',
  'Collections',
  'Math',
  'Scanner',
  'String',
  'StringBuilder',
  'Integer',
  'Long',
  'Double',
  'Float',
  'Boolean',
  'Character',
  'Objects',
  'System',
]);

const intVal = v => createPrimitive('int', v | 0);
const longVal = v => createPrimitive('long', BigInt.asIntN(64, BigInt(v)));
const doubleVal = v => createPrimitive('double', Number(v));
const boolVal = v => createPrimitive('boolean', Boolean(v));
const charVal = v => createPrimitive('char', v);
const strVal = (v, budget) => {
  const s = String(v);
  budget?.reserveString(s.length);
  return Object.freeze({ type: 'String', value: s });
};
const nullVal = () => Object.freeze({ type: 'null', value: null });
const voidVal = () => Object.freeze({ type: 'void', value: null });

export function isImportAllowed(importPath) {
  return ALLOWED_JAVA_IMPORTS.has(importPath);
}

export function unboxNumericOrValue(val) {
  if (!val || val.type === 'null') return null;
  if (val.type === 'Object' && val.boxedValue !== undefined) {
    return val.boxedValue;
  }
  return val;
}

const wrapperCaches = new WeakMap();

export function boxPrimitiveIfNeeded(val, budget) {
  if (!val) return nullVal();
  if (val.type === 'null' || val.type === 'String' || val.type === 'Object' || val.type === 'Array') {
    return val;
  }
  const className = BOX.get(val.type);
  if (!className) return val;
  let cache;
  if (budget && (val.type === 'boolean' || ['byte', 'short', 'char', 'int', 'long'].includes(val.type) &&
      val.value >= -128 && val.value <= 127)) {
    if (!wrapperCaches.has(budget)) wrapperCaches.set(budget, new Map());
    cache = wrapperCaches.get(budget);
    const cached = cache.get(javaValueKey(val));
    if (cached) return cached;
  }
  budget?.reserve(32);
  const wrapper = { type: 'Object', className, boxedValue: val, fields: new Map() };
  cache?.set(javaValueKey(val), wrapper);
  return wrapper;
}

export function javaValuesEqual(a, b) {
  if (!a || !b) return false;
  if (a.type === 'null' && b.type === 'null') return true;
  if (a.type === 'null' || b.type === 'null') return false;
  const ua = unboxNumericOrValue(a);
  const ub = unboxNumericOrValue(b);
  if (ua.type === 'String' && ub.type === 'String') {
    return ua.value === ub.value;
  }
  if (isNumericType(ua.type) && isNumericType(ub.type)) {
    return ua.type === ub.type && Object.is(ua.value, ub.value);
  }
  if (ua.type === 'boolean' && ub.type === 'boolean') {
    return ua.value === ub.value;
  }
  return a === b;
}

export function javaCompareValues(a, b) {
  const ua = unboxNumericOrValue(a);
  const ub = unboxNumericOrValue(b);
  if (!ua || !ub || ua.type === 'null' || ub.type === 'null') {
    throw new JavaTypeError('NullPointerException: cannot compare null');
  }
  if (ua.type === 'String' && ub.type === 'String') {
    return ua.value < ub.value ? -1 : ua.value > ub.value ? 1 : 0;
  }
  if (ua.type === 'long' && ub.type === 'long') {
    return ua.value < ub.value ? -1 : ua.value > ub.value ? 1 : 0;
  }
  if (isNumericType(ua.type) && isNumericType(ub.type)) {
    if (ua.type !== ub.type) throw new JavaTypeError('ClassCastException: incompatible numeric types');
    if (Object.is(ua.value, ub.value)) return 0;
    if (Number.isNaN(ua.value)) return 1;
    if (Number.isNaN(ub.value)) return -1;
    if (ua.value === ub.value) return Object.is(ua.value, -0) ? -1 : 1;
    const na = Number(ua.value);
    const nb = Number(ub.value);
    return na < nb ? -1 : na > nb ? 1 : 0;
  }
  if (ua.type === 'boolean' && ub.type === 'boolean') {
    return ua.value === ub.value ? 0 : ua.value ? 1 : -1;
  }
  throw new JavaTypeError(`Cannot compare ${ua.type} with ${ub.type}`);
}

export function javaValueKey(val) {
  const u = unboxNumericOrValue(val);
  if (!u || u.type === 'null') return 'null';
  if (u.type === 'String') return `S:${u.value}`;
  if (isNumericType(u.type)) return u.type + ':' + (Object.is(u.value, -0) ? '-0' : String(u.value));
  if (u.type === 'boolean') return `B:${u.value}`;
  if (u.type === 'Object') {
    if (!u.__objId) {
      throw new JavaTypeError('Object missing identity');
    }
    return `O:${u.__objId}`;
  }
  if (u.type === 'Array') {
    return `A:${u.__objId || ''}`;
  }
  return `X:${String(u.value)}`;
}

function joinBounded(values, separator, prefix, suffix, render, budget) {
  let text = prefix;
  let count = 0;
  for (const value of values) {
    const part = render(value);
    const addition = (!count ? '' : separator) + part;
    if (text.length + addition.length + suffix.length > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
      throw new JavaResourceError('Java string length limit exceeded');
    }
    budget?.reserve(addition.length * 2);
    text += addition;
    count++;
  }
  return text + suffix;
}

export function formatJavaValue(value, budget, seen = new Set()) {
  if (!value || value.type === 'null') return 'null';
  if (value.type === 'Object' && value.boxedValue !== undefined) {
    return formatJavaValue(value.boxedValue, budget);
  }
  switch (value.type) {
    case 'char':
      return String.fromCharCode(value.value);
    case 'float':
    case 'double':
      return formatJavaFloat(value.value, value.type);
    case 'String':
    case 'boolean':
    case 'byte':
    case 'short':
    case 'int':
    case 'long':
      return String(value.value);
    case 'Array':
      return `${value.elementType}[]@${value.__objId || 0}`;
    case 'Object':
      if (value.className === 'StringBuilder') {
        return value.internal.buffer;
      }
      if (value.internal && Array.isArray(value.internal.items)) {
        if (seen.has(value)) return '(this Collection)';
        if (seen.size >= JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH) throw new JavaResourceError('Collection depth limit exceeded');
        seen.add(value);
        try {
          return joinBounded(value.internal.items, ', ', '[', ']', item => formatJavaValue(item, budget, seen), budget);
        } finally {
          seen.delete(value);
        }
      }
      if ((value.className === 'HashSet' || value.className === 'TreeSet') && value.internal?.map) {
        if (seen.has(value)) return '(this Collection)';
        if (seen.size >= JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH) throw new JavaResourceError('Collection depth limit exceeded');
        seen.add(value);
        try {
          const vals = [...value.internal.map.values()];
          if (value.internal.ordered) vals.sort((a, b) => javaCompareValues(a, b));
          return joinBounded(vals, ', ', '[', ']', item => formatJavaValue(item, budget, seen), budget);
        } finally {
          seen.delete(value);
        }
      }
      if ((value.className === 'HashMap' || value.className === 'TreeMap') && value.internal?.map) {
        if (seen.has(value)) return '(this Map)';
        if (seen.size >= JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH) throw new JavaResourceError('Collection depth limit exceeded');
        seen.add(value);
        try {
          const entries = [...value.internal.map.values()];
          if (value.internal.ordered) entries.sort((a, b) => javaCompareValues(a.key, b.key));
          return joinBounded(
            entries,
            ', ',
            '{',
            '}',
            entry => `${formatJavaValue(entry.key, budget, seen)}=${formatJavaValue(entry.value, budget, seen)}`,
            budget
          );
        } finally {
          seen.delete(value);
        }
      }
      return `${value.className}@${value.__objId || 0}`;
    default:
      return String(value.value);
  }
}

// Accumulate only while the value fits. Long input never goes through Number.
function javaWhitespace(ch) {
  const code = ch.charCodeAt(0);
  return (code >= 9 && code <= 13) || (code >= 28 && code <= 31) ||
    (/^\p{Z}$/u.test(ch) && !/[\u00a0\u2007\u202f]/.test(ch));
}

function normalizeDigits(text) {
  return text.replace(/\p{Nd}/gu, ch => {
    if (ch <= '9') return ch;
    const code = ch.codePointAt(0);
    let start = code;
    while (start > 0 && /^\p{Nd}$/u.test(String.fromCodePoint(start - 1))) start--;
    return String((code - start) % 10);
  });
}

function parseSigned(text, bits, radix = 10) {
  if (typeof text === 'string') text = normalizeDigits(text);
  if (typeof text !== 'string' || !/^[+-]?[0-9a-z]+$/i.test(text) ||
      !Number.isInteger(radix) || radix < 2 || radix > 36) return null;
  const negative = text[0] === '-';
  const limit = (1n << BigInt(bits - 1)) - (negative ? 0n : 1n);
  let n = 0n;
  for (let i = /^[+-]/.test(text) ? 1 : 0; i < text.length; i++) {
    const digit = parseInt(text[i], 36);
    if (digit >= radix) return null;
    n = n * BigInt(radix) + BigInt(digit);
    if (n > limit) return null;
  }
  return negative ? -n : n;
}

function parseDecimal(text, allowSuffix = true) {
  const re = allowSuffix
    ? /^[+-]?(?:NaN|Infinity|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[dDfF]?)$/
    : /^[+-]?(?:NaN|Infinity|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/;
  if (!re.test(text)) return null;
  return Number(allowSuffix ? text.replace(/[dDfF]$/, '') : text);
}

export function createStdLibObject(className, args, { stdin = '', budget, nextObjId, tick, node }) {
  if (!Object.hasOwn(constructorTypes, className)) return null;
  args = libraryArguments(constructorTypes, className, className, args);
  if (args[0]?.type === 'null') throw new JavaTypeError('NullPointerException');
  if (args[0]?.type === 'int') {
    if (className === 'PriorityQueue' && args[0].value < 1) throw new JavaTypeError('IllegalArgumentException: capacity');
    if (args[0].value < 0 && className !== 'ArrayDeque') throw new JavaTypeError(
      className === 'StringBuilder' ? 'NegativeArraySizeException' : 'IllegalArgumentException: capacity');
    budget.reserveArray(Math.max(0, args[0].value));
  }
  budget.reserve(64);
  const objId = nextObjId();

  switch (className) {
    case 'ArrayList':
    case 'LinkedList':
    case 'Stack':
    case 'ArrayDeque': {
      const items = [];
      if (args.length === 1 && args[0]?.internal?.items) {
        for (const item of args[0].internal.items) {
          tick(node);
          budget.reserve(32);
          items.push(item);
        }
      }
      return {
        type: 'Object',
        className,
        __objId: objId,
        internal: { items },
      };
    }

    case 'HashMap':
    case 'TreeMap': {
      return {
        type: 'Object',
        className,
        __objId: objId,
        internal: {
          ordered: className === 'TreeMap',
          map: new Map(), // keyStr -> { key, value }
        },
      };
    }

    case 'HashSet':
    case 'TreeSet': {
      const map = new Map();
      if (args.length === 1 && args[0]?.internal?.items) {
        for (const item of args[0].internal.items) {
          tick(node);
          budget.reserve(32);
          map.set(javaValueKey(item), item);
        }
      }
      return {
        type: 'Object',
        className,
        __objId: objId,
        internal: {
          ordered: className === 'TreeSet',
          map,
        },
      };
    }

    case 'PriorityQueue': {
      let reverse = false;
      if (args.length === 1 && args[0]?.type === 'Comparator' && args[0].reverse) {
        reverse = true;
      }
      return {
        type: 'Object',
        className: 'PriorityQueue',
        __objId: objId,
        internal: {
          heap: [],
          reverse,
        },
      };
    }

    case 'String': return strVal(args[0]?.value || '', budget);
    case 'StringBuilder': {
      const initial = args.length > 0 && args[0]?.type === 'String' ? args[0].value : '';
      budget.reserveString(initial.length);
      return {
        type: 'Object',
        className: 'StringBuilder',
        __objId: objId,
        internal: { buffer: initial },
      };
    }

    case 'Scanner': {
      if (args.length !== 1 || !['String', 'SystemIn'].includes(args[0].type)) throw new JavaTypeError('Scanner requires System.in or a String');
      const text = args[0].type === 'String' ? args[0].value : stdin;
      return {
        type: 'Object',
        className: 'Scanner',
        __objId: objId,
        internal: {
          text,
          pos: 0,
          closed: false,
        },
      };
    }

  }
}

export function collectionItems(obj, { budget, tick, node }) {
  const data = obj.internal;
  if (!data) return null;
  if (data.items || data.heap) {
    const items = data.items || data.heap;
    budget.reserveArray(items.length);
    return items.slice();
  }
  if (data.mapView) {
    const { map, ordered } = data.mapView.internal;
    budget.reserveArray(map.size, 48);
    const entries = [...map.values()];
    if (ordered) entries.sort((a, b) => { tick(node); return javaCompareValues(a.key, b.key); });
    return entries.map(e => data.keys ? e.key : e.value);
  }
  if (obj.className.endsWith('Set')) {
    budget.reserveArray(data.map.size);
    const values = [...data.map.values()];
    if (data.ordered) values.sort((a, b) => { tick(node); return javaCompareValues(a, b); });
    return values;
  }
  return null;
}

function heapPush(heap, val, reverse, tick, node) {
  heap.push(val);
  let i = heap.length - 1;
  while (i > 0) {
    tick(node);
    const parent = (i - 1) >> 1;
    const cmp = javaCompareValues(heap[i], heap[parent]);
    if (reverse ? cmp > 0 : cmp < 0) {
      [heap[i], heap[parent]] = [heap[parent], heap[i]];
      i = parent;
    } else {
      break;
    }
  }
}

function heapPop(heap, reverse, tick, node) {
  if (!heap.length) return nullVal();
  const top = heap[0];
  const last = heap.pop();
  if (heap.length > 0) {
    heap[0] = last;
    let i = 0;
    while (true) {
      tick(node);
      let best = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < heap.length) {
        const cmpL = javaCompareValues(heap[l], heap[best]);
        if (reverse ? cmpL > 0 : cmpL < 0) best = l;
      }
      if (r < heap.length) {
        const cmpR = javaCompareValues(heap[r], heap[best]);
        if (reverse ? cmpR > 0 : cmpR < 0) best = r;
      }
      if (best === i) break;
      [heap[i], heap[best]] = [heap[best], heap[i]];
      i = best;
    }
  }
  return top;
}

// Each alternative is a supported Java signature. Object arguments retain identity;
// primitive parameters are unboxed and widened before entering library code.
const stringMethods = {
  length: '', isEmpty: '', isBlank: '', charAt: 'int', substring: 'int|int int',
  indexOf: 'String|int|String int|int int', lastIndexOf: 'String|int|String int|int int',
  contains: 'String', startsWith: 'String|String int', endsWith: 'String', equals: 'Object',
  equalsIgnoreCase: 'String', compareTo: 'String', toLowerCase: '', toUpperCase: '', trim: '',
  replace: 'char char|String String', repeat: 'int', toCharArray: '', split: 'String', toString: '',
};
const collectionMethods = {
  size: '', isEmpty: '', clear: '', contains: 'Object', add: 'Object', remove: 'Object', toArray: '', toString: '',
};
const listMethods = {
  ...collectionMethods, add: 'Object|int Object', get: 'int', set: 'int Object',
  remove: 'int|Object', indexOf: 'Object',
};
const dequeMethods = {
  ...collectionMethods, offer: 'Object', addLast: 'Object', offerLast: 'Object', addFirst: 'Object',
  offerFirst: 'Object', push: 'Object', pop: '', peek: '', peekFirst: '', peekLast: '', poll: '',
  pollFirst: '', pollLast: '', getFirst: '', getLast: '', remove: '|Object', removeFirst: '', removeLast: '',
};
const mapMethods = {
  put: 'Object Object', putIfAbsent: 'Object Object', get: 'Object', getOrDefault: 'Object Object',
  containsKey: 'Object', containsValue: 'Object', remove: 'Object', size: '', isEmpty: '', clear: '',
  keySet: '', values: '', toString: '',
};
const instanceMethods = {
  String: stringMethods, ArrayList: listMethods, LinkedList: { ...dequeMethods, ...listMethods, remove: '|int|Object' },
  Stack: { ...listMethods, empty: '', peek: '', push: 'Object', pop: '' }, ArrayDeque: dequeMethods,
  HashMap: mapMethods, TreeMap: { ...mapMethods, firstKey: '', lastKey: '' }, HashSet: collectionMethods,
  TreeSet: { ...collectionMethods, first: '', last: '' },
  PriorityQueue: { add: 'Object', offer: 'Object', poll: '', peek: '', size: '', isEmpty: '', clear: '', contains: 'Object', toString: '' },
  StringBuilder: { append: 'Object', insert: 'int Object', toString: '', length: '', charAt: 'int', setCharAt: 'int char',
    deleteCharAt: 'int', reverse: '', substring: 'int|int int' },
};
const staticMethods = {
  Arrays: { sort: 'array|array int int', fill: 'array Object|array int int Object', copyOf: 'array int',
    copyOfRange: 'array int int', binarySearch: 'array Object', equals: 'array array', toString: 'array', asList: 'array' },
  Collections: { reverseOrder: '', sort: 'List|List Comparator', reverse: 'List', swap: 'List int int',
    min: 'Collection', max: 'Collection', emptyList: '' },
  Integer: { parseInt: 'String|String int', toString: 'int|int int', valueOf: 'int|String|String int',
    compare: 'int int', bitCount: 'int' },
  Long: { parseLong: 'String|String int', toString: 'long|long int', valueOf: 'long|String|String int' },
  Double: { parseDouble: 'String', isNaN: 'double', isInfinite: 'double', toString: 'double' },
  Objects: { equals: 'Object Object', isNull: 'Object', nonNull: 'Object' },
};
const libraryClasses = new Map();

function libraryParams(table, owner, method, types) {
  if (!Object.hasOwn(table, method)) throw new JavaTypeError('Unsupported ' + owner + ' method: ' + method);
  if (owner === 'Arrays' && method === 'asList') {
    if (types.length === 1 && (types[0] === 'null' || types[0].endsWith('[]'))) return ['array'];
    return types.map(() => 'Object');
  }
  const alternatives = table[method].split('|').map(a => a ? a.split(' ') : []);
  for (const loose of [false, true]) {
    for (const params of alternatives) {
      if (params.length !== types.length) continue;
      if (!params.every((p, i) => p === 'array' ? (types[i] === 'null' || types[i].endsWith('[]')) :
        invocationCompatible(types[i], p, libraryClasses, loose))) continue;
      return params;
    }
  }
  throw new JavaTypeError('Invalid arguments for ' + owner + '.' + method);
}

function libraryArguments(table, owner, method, args, declaredTypes = args.map(valueType)) {
  const params = libraryParams(table, owner, method, declaredTypes);
  return args.map((v, i) => {
    if (!BOX.has(params[i])) return v;
    if (v.type === 'null') throw new JavaTypeError('NullPointerException: cannot unbox null');
    return widenPrimitive(unboxNumericOrValue(v), params[i]);
  });
}

const numericInstance = { intValue: '', longValue: '', doubleValue: '' };
const scannerMethods = { hasNext: '', hasNextLine: '', hasNextByte: '', hasNextShort: '', hasNextInt: '', hasNextLong: '', hasNextFloat: '', hasNextDouble: '',
  next: '', nextLine: '', nextByte: '', nextShort: '', nextInt: '', nextLong: '', nextFloat: '', nextDouble: '', close: '' };
const interfaceMethods = { List: listMethods, Queue: { ...collectionMethods, offer: 'Object', peek: '', poll: '', remove: '|Object' },
  Deque: dequeMethods, Collection: collectionMethods, Set: collectionMethods, Map: mapMethods };
const stringResults = new Set(['next', 'nextLine', 'substring', 'trim', 'repeat', 'replace', 'toLowerCase', 'toUpperCase', 'toString',
  'join', 'valueOf']);
const booleanResults = new Set(['equals', 'isNull', 'nonNull', 'isEmpty', 'isBlank', 'contains', 'containsKey', 'containsValue',
  'startsWith', 'endsWith', 'equalsIgnoreCase', 'isInfinite', 'isNaN', 'isLetter', 'isDigit', 'isLetterOrDigit', 'isWhitespace',
  'empty', 'offer', 'offerFirst', 'offerLast']);
const intResults = new Set(['length', 'size', 'compareTo', 'compare', 'bitCount', 'indexOf', 'lastIndexOf', 'intValue', 'nextInt',
  'binarySearch', 'parseInt']);
const voidResults = new Set(['clear', 'setCharAt', 'close', 'sort', 'swap', 'fill', 'addFirst', 'addLast', 'reverse']);
const constructorTypes = {
  ArrayList: '|int|List', LinkedList: '|List', Stack: '', ArrayDeque: '|int|List',
  HashMap: '', TreeMap: '', HashSet: '|List', TreeSet: '|List', PriorityQueue: '|Comparator|int',
  StringBuilder: '|String|int', Scanner: 'String|SystemIn', String: '|String',
};

export function libraryCallType(owner, method, types, generic = [], isStatic = false) {
  let table;
  if (isStatic) table = Object.hasOwn(staticMethods, owner) ? staticMethods[owner] : null;
  else if (Object.hasOwn(interfaceMethods, owner)) table = interfaceMethods[owner];
  else if (Object.hasOwn(instanceMethods, owner)) table = instanceMethods[owner];
  else if (owner === 'Scanner') table = scannerMethods;
  else if ([...BOX.values()].includes(owner)) {
    table = { equals: 'Object', compareTo: owner, toString: '', ...(
      owner === 'Character' || owner === 'Boolean' ? {} : numericInstance) };
  }
  if (table && !Object.hasOwn(table, method)) throw new JavaTypeError('Unsupported ' + owner + ' method: ' + method);
  if (!table && owner === 'Object' && method !== 'equals' && method !== 'toString') {
    throw new JavaTypeError('Unsupported Object method: ' + method);
  }
  if (!table && !['String', 'Math', 'Character'].includes(owner)) return undefined;
  if (table && types.every(Boolean)) libraryParams(table, owner, method, types);
  if (owner === 'Math') {
    const arity = ['min', 'max', 'pow'].includes(method) ? 2 : 1;
    if (types.length !== arity) throw new JavaTypeError('Invalid Math arguments');
    if (['min', 'max', 'abs'].includes(method)) {
      const numeric = types.map(t => [...BOX].find(([, boxed]) => boxed === t)?.[0] || t);
      if (!numeric.every(isNumericType)) return undefined;
      return numericPromotion({ type: numeric[0] }, { type: numeric.at(-1) });
    }
    if (method === 'round') return types[0] === 'double' ? 'long' : 'int';
    return 'double';
  }
  if (owner === 'Character' && ['toUpperCase', 'toLowerCase'].includes(method)) return types[0] === 'char' ? 'char' : 'int';
  if (method === 'valueOf' && owner !== 'String') return owner;
  if (method === 'reverse' && owner === 'StringBuilder' || ['append', 'deleteCharAt', 'insert'].includes(method)) return 'StringBuilder';
  if (['firstKey', 'lastKey'].includes(method)) return generic[0] || 'Object';
  if (method === 'remove' && ['List', 'ArrayList', 'LinkedList', 'Stack'].includes(owner) &&
      types.length && ['byte', 'short', 'char', 'int'].includes(types[0])) return generic[0] || 'Object';
  if (method === 'remove' && /Map$/.test(owner)) return generic[1] || 'Object';
  if (method === 'remove' && types.length) return 'boolean';
  if (method === 'add') return types.length === 2 ? 'void' : 'boolean';
  if (method === 'push' && owner !== 'Stack') return 'void';
  if (method === 'charAt') return 'char';
  if (method === 'split') return 'String[]';
  if (method === 'toCharArray') return 'char[]';
  if (method === 'toArray') return 'Object[]';
  if (['copyOf', 'copyOfRange'].includes(method)) return types[0];
  if (['emptyList', 'asList'].includes(method)) return 'List';
  if (method === 'reverseOrder') return 'Comparator';
  if (method === 'keySet') return 'Set';
  if (method === 'values') return 'Collection';
  if (method.startsWith('hasNext') || booleanResults.has(method)) return 'boolean';
  if (intResults.has(method)) return 'int';
  if (stringResults.has(method)) return 'String';
  if (voidResults.has(method)) return 'void';
  if (method === 'nextByte') return 'byte';
  if (method === 'nextShort') return 'short';
  if (method === 'nextFloat') return 'float';
  if (['parseLong', 'nextLong', 'longValue'].includes(method)) return 'long';
  if (['parseDouble', 'nextDouble', 'doubleValue'].includes(method)) return 'double';
  return /Map$/.test(owner) ? generic[1] : generic[0];
}

export function callStringMethod(strObj, method, args, { budget, nextObjId, tick, node, fail }) {
  args = libraryArguments(stringMethods, 'String', method, args);
  if (method !== 'equals' && method !== 'equalsIgnoreCase' && args.some(v => v.type === 'null')) fail('NullPointerException', node);
  const s = strObj.value;
  switch (method) {
    case 'toString': return strObj;
    case 'length':
      return intVal(s.length);
    case 'isEmpty':
      return boolVal(s.length === 0);
    case 'isBlank':
      return boolVal([...s].every(javaWhitespace));
    case 'charAt': {
      const idx = args[0]?.value;
      if (idx < 0 || idx >= s.length) fail(`StringIndexOutOfBoundsException: index ${idx}`, node);
      return charVal(s.charCodeAt(idx));
    }
    case 'substring': {
      const start = args[0]?.value;
      const end = args.length > 1 ? args[1]?.value : s.length;
      if (start < 0 || end > s.length || start > end) {
        fail(`StringIndexOutOfBoundsException: [${start}, ${end})`, node);
      }
      return strVal(s.slice(start, end), budget);
    }
    case 'indexOf': {
      tick(node);
      const needle = args[0].type === 'int' ? (args[0].value >= 0 && args[0].value <= 0x10ffff ? String.fromCodePoint(args[0].value) : null) : args[0].value;
      const from = args.length > 1 ? args[1]?.value : 0;
      return intVal(needle === null ? -1 : s.indexOf(needle, from));
    }
    case 'lastIndexOf': {
      tick(node);
      const needle = args[0].type === 'int' ? (args[0].value >= 0 && args[0].value <= 0x10ffff ? String.fromCodePoint(args[0].value) : null) : args[0].value;
      if (needle === null || args[1]?.value < 0) return intVal(-1);
      return intVal(args.length > 1 ? s.lastIndexOf(needle, args[1].value) : s.lastIndexOf(needle));
    }
    case 'contains':
      tick(node);
      return boolVal(s.includes(args[0]?.value ?? ''));
    case 'startsWith':
      return boolVal(!(args[1]?.value < 0 || args[1]?.value > s.length) && s.startsWith(args[0].value, args[1]?.value ?? 0));
    case 'endsWith':
      return boolVal(s.endsWith(args[0]?.value ?? ''));
    case 'equals':
      return boolVal(args[0]?.type === 'String' && s === args[0].value);
    case 'equalsIgnoreCase':
      return boolVal(args[0]?.type === 'String' && s.toLowerCase() === args[0].value.toLowerCase());
    case 'compareTo': {
      if (args[0]?.type !== 'String') fail('NullPointerException or invalid compareTo argument', node);
      const other = args[0].value;
      const len = Math.min(s.length, other.length);
      for (let i = 0; i < len; i++) {
        if (s.charCodeAt(i) !== other.charCodeAt(i)) {
          return intVal(s.charCodeAt(i) - other.charCodeAt(i));
        }
      }
      return intVal(s.length - other.length);
    }
    case 'toLowerCase':
      return strVal(s.toLowerCase(), budget);
    case 'toUpperCase':
      return strVal(s.toUpperCase(), budget);
    case 'trim': {
      let start = 0;
      let end = s.length;
      while (start < end && s.charCodeAt(start) <= 32) start++;
      while (end > start && s.charCodeAt(end - 1) <= 32) end--;
      return start === 0 && end === s.length ? strObj : strVal(s.slice(start, end), budget);
    }
    case 'replace': {
      const target = args[0]?.type === 'char' ? String.fromCharCode(args[0].value) : args[0]?.value;
      const rep = args[1]?.type === 'char' ? String.fromCharCode(args[1].value) : args[1]?.value;
      const matches = target === '' ? s.length + 1 : s.split(target).length - 1;
      if (s.length + matches * (rep.length - target.length) > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
        throw new JavaResourceError('Java string length limit exceeded');
      }
      return strVal(s.replaceAll(target, () => rep), budget);
    }
    case 'repeat': {
      const count = args[0]?.value ?? 0;
      if (count < 0) fail('IllegalArgumentException: negative repeat count', node);
      if (s.length * count > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
        fail('Java string length limit exceeded', node);
      }
      return strVal(s.repeat(count), budget);
    }
    case 'toCharArray': {
      const arr = new JavaArray('char', s.length, budget);
      for (let i = 0; i < s.length; i++) {
        tick(node);
        arr.set(i, charVal(s.charCodeAt(i)));
      }
      return { type: 'Array', elementType: 'char', dimensions: 1, __objId: nextObjId(), array: arr };
    }
    case 'split': {
      const sep = args[0]?.value ?? '';
      if (/[.*+?^${}()|[\]\\]/.test(sep)) fail('Unsupported regex in String.split', node);
      const parts = s === '' ? [''] : s.split(sep);
      while (s && parts.length && parts[parts.length - 1] === '') parts.pop();
      const arr = new JavaReferenceArray('String', 1, parts.length, budget);
      for (let i = 0; i < parts.length; i++) {
        tick(node);
        arr.set(i, strVal(parts[i], budget));
      }
      return { type: 'Array', elementType: 'String', dimensions: 1, __objId: nextObjId(), array: arr };
    }
    default:
      fail(`Unsupported String method: ${method}`, node);
  }
}

export function callStdLibInstanceMethod(obj, method, args, ctx) {
  const { budget, nextObjId, tick, node, fail } = ctx;
  const cn = obj.className;

  if (Object.hasOwn(instanceMethods, cn)) args = libraryArguments(instanceMethods[cn], cn, method, args, ctx.argTypes);
  if (['ArrayDeque', 'PriorityQueue'].includes(cn) && ['offer', 'push', 'add', 'addFirst', 'addLast', 'offerFirst', 'offerLast'].includes(method) &&
      args[0]?.type === 'null') fail('NullPointerException', node);
  if (obj.internal?.mapView) {
    const { mapView, keys } = obj.internal;
    const { map } = mapView.internal;
    libraryArguments(collectionMethods, cn, method, args);
    switch (method) {
      case 'toString':
        return strVal(formatJavaValue(obj, budget), budget);
      case 'size': return intVal(map.size);
      case 'isEmpty': return boolVal(map.size === 0);
      case 'clear': map.clear(); return voidVal();
      case 'add': fail('UnsupportedOperationException', node); break;
      case 'contains':
      case 'remove':
        for (const [key, entry] of map) {
          tick(node);
          if (javaValuesEqual(keys ? entry.key : entry.value, args[0])) {
            if (method === 'remove') map.delete(key);
            return boolVal(true);
          }
        }
        return boolVal(false);
      case 'toArray': {
        const items = collectionItems(obj, ctx);
        const array = new JavaReferenceArray('Object', 1, items.length, budget);
        items.forEach((value, i) => array.set(i, value));
        return { type: 'Array', elementType: 'Object', dimensions: 1, array, __objId: nextObjId() };
      }
    }
  }
  if (obj.boxedValue !== undefined) {
    const methods = { equals: 'Object', compareTo: cn, toString: '' };
    if (isNumericType(obj.boxedValue.type) && cn !== 'Character') Object.assign(methods, { intValue: '', longValue: '', doubleValue: '' });
    args = libraryArguments(methods, cn, method, args);
    if (method === 'intValue') return castPrimitive(obj.boxedValue, 'int');
    if (method === 'longValue') return castPrimitive(obj.boxedValue, 'long');
    if (method === 'doubleValue') return createPrimitive('double', Number(obj.boxedValue.value));
    if (method === 'equals') return boolVal(javaValuesEqual(obj, args[0]));
    if (method === 'compareTo') return intVal(javaCompareValues(obj, args[0]));
    if (method === 'toString') return strVal(formatJavaValue(obj, budget), budget);
  }

  if (cn === 'StringBuilder') {
    const internal = obj.internal;
    switch (method) {
      case 'append': {
        const text = formatJavaValue(args[0], budget);
        if (internal.buffer.length + text.length > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
          fail('Java string length limit exceeded', node);
        }
        budget.reserve(text.length * 2);
        internal.buffer += text;
        return obj;
      }
      case 'insert': {
        const offset = args[0]?.value;
        if (offset < 0 || offset > internal.buffer.length) fail(`StringIndexOutOfBoundsException: ${offset}`, node);
        const text = formatJavaValue(args[1], budget);
        if (internal.buffer.length + text.length > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH) {
          fail('Java string length limit exceeded', node);
        }
        budget.reserve(text.length * 2);
        internal.buffer = internal.buffer.slice(0, offset) + text + internal.buffer.slice(offset);
        return obj;
      }
      case 'toString':
        return strVal(internal.buffer, budget);
      case 'length':
        return intVal(internal.buffer.length);
      case 'charAt': {
        const idx = args[0]?.value;
        if (idx < 0 || idx >= internal.buffer.length) fail(`StringIndexOutOfBoundsException: ${idx}`, node);
        return charVal(internal.buffer.charCodeAt(idx));
      }
      case 'setCharAt': {
        budget.reserveString(internal.buffer.length);
        const idx = args[0]?.value;
        if (idx < 0 || idx >= internal.buffer.length) fail(`StringIndexOutOfBoundsException: ${idx}`, node);
        const ch = String.fromCharCode(args[1]?.value ?? 0);
        internal.buffer = internal.buffer.slice(0, idx) + ch + internal.buffer.slice(idx + 1);
        return voidVal();
      }
      case 'deleteCharAt': {
        budget.reserveString(internal.buffer.length);
        const idx = args[0]?.value;
        if (idx < 0 || idx >= internal.buffer.length) fail(`StringIndexOutOfBoundsException: ${idx}`, node);
        internal.buffer = internal.buffer.slice(0, idx) + internal.buffer.slice(idx + 1);
        return obj;
      }
      case 'reverse':
        budget.reserveString(internal.buffer.length);
        tick(node);
        internal.buffer = [...internal.buffer].reverse().join('');
        return obj;
      case 'substring': {
        const start = args[0]?.value;
        const end = args.length > 1 ? args[1]?.value : internal.buffer.length;
        if (start < 0 || end > internal.buffer.length || start > end) {
          fail(`StringIndexOutOfBoundsException: [${start}, ${end})`, node);
        }
        return strVal(internal.buffer.slice(start, end), budget);
      }
      default:
        fail(`Unsupported StringBuilder method: ${method}`, node);
    }
  }

  if (cn === 'Scanner') {
    const sc = obj.internal;
    if (args.length) fail('Unsupported Scanner arguments', node);
    if (sc.closed && method !== 'close') fail('IllegalStateException: Scanner closed', node);
    const peekToken = () => {
      let p = sc.pos;
      while (p < sc.text.length && javaWhitespace(sc.text[p])) p++;
      if (p >= sc.text.length) return null;
      let end = p;
      while (end < sc.text.length && !javaWhitespace(sc.text[end])) end++;
      return { token: sc.text.slice(p, end), start: p, end };
    };
    switch (method) {
      case 'hasNext':
        return boolVal(peekToken() !== null);
      case 'hasNextByte':
      case 'hasNextShort':
      case 'hasNextInt':
      case 'hasNextLong':
      case 'hasNextFloat':
      case 'hasNextDouble':
      case 'nextByte':
      case 'nextShort':
      case 'nextInt':
      case 'nextLong':
      case 'nextFloat':
      case 'nextDouble': {
        const t = peekToken();
        const isFloat = method.endsWith('Float');
        const isDouble = method.endsWith('Double');
        const isLong = method.endsWith('Long');
        const isShort = method.endsWith('Short');
        const isByte = method.endsWith('Byte');
        let token = t && normalizeDigits(t.token);
        if (token && /^[+-]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(token)) token = token.replaceAll(',', '');
        const bits = isByte ? 8 : isShort ? 16 : isLong ? 64 : 32;
        const n = t && ((isDouble || isFloat) ? parseDecimal(token, false) : parseSigned(token, bits));
        if (method.startsWith('hasNext')) return boolVal(n !== null);
        if (!t) fail('NoSuchElementException: Scanner input exhausted', node);
        if (n === null) {
          sc.pos = t.start;
          fail('InputMismatchException: invalid token ' + t.token, node);
        }
        sc.pos = t.end;
        if (isLong) return longVal(n);
        if (isDouble) return doubleVal(n);
        if (isFloat) return createPrimitive('float', Math.fround(n));
        if (isShort) return createPrimitive('short', Number(n));
        if (isByte) return createPrimitive('byte', Number(n));
        return intVal(Number(n));
      }
      case 'hasNextLine':
        return boolVal(sc.pos < sc.text.length);
      case 'next': {
        const t = peekToken();
        if (!t) fail('NoSuchElementException: Scanner input exhausted', node);
        sc.pos = t.end;
        return strVal(t.token, budget);
      }
      case 'nextLine': {
        if (sc.pos >= sc.text.length) fail('NoSuchElementException: No line found', node);
        let end = sc.pos;
        while (end < sc.text.length && !/[\n\r\u0085\u2028\u2029]/.test(sc.text[end])) end++;
        const line = sc.text.slice(sc.pos, end);
        if (sc.text[end] === '\r' && sc.text[end + 1] === '\n') end += 2;
        else if (end < sc.text.length) end += 1;
        sc.pos = end;
        return strVal(line, budget);
      }
      case 'close':
        sc.closed = true;
        return voidVal();
      default:
        fail(`Unsupported Scanner method: ${method}`, node);
    }
  }

  if (['ArrayList', 'LinkedList', 'Stack', 'ArrayDeque'].includes(cn)) {
    const items = obj.internal.items;
    if (obj.internal.fixed && ['add', 'clear', 'remove'].includes(method) && !(method === 'clear' && !items.length)) {
      fail('UnsupportedOperationException', node);
    }
    switch (method) {
      case 'toString':
        return strVal(formatJavaValue(obj, budget), budget);
      case 'size':
        return intVal(items.length);
      case 'isEmpty':
      case 'empty':
        return boolVal(items.length === 0);
      case 'clear':
        items.length = 0;
        return voidVal();
      case 'add':
      case 'offer':
      case 'addLast':
      case 'offerLast': {
        budget.reserve(32);
        if (method === 'add' && args.length === 2) {
          const idx = args[0]?.value;
          if (idx < 0 || idx > items.length) fail(`IndexOutOfBoundsException: ${idx}`, node);
          items.splice(idx, 0, boxPrimitiveIfNeeded(args[1], budget));
          return voidVal();
        }
        items.push(boxPrimitiveIfNeeded(args[0], budget));
        return method === 'addLast' ? voidVal() : boolVal(true);
      }
      case 'addFirst':
      case 'offerFirst':
        budget.reserve(32);
        items.unshift(boxPrimitiveIfNeeded(args[0], budget));
        return method === 'offerFirst' ? boolVal(true) : voidVal();
      case 'push':
        budget.reserve(32);
        if (cn !== 'Stack') {
          items.unshift(boxPrimitiveIfNeeded(args[0], budget));
          return voidVal();
        }
        items.push(boxPrimitiveIfNeeded(args[0], budget));
        return args[0];
      case 'pop': {
        if (!items.length) fail(cn === 'Stack' ? 'EmptyStackException' : 'NoSuchElementException', node);
        return cn === 'Stack' ? items.pop() : items.shift();
      }
      case 'peek':
      case 'peekFirst':
        if (!items.length) return cn === 'Stack' ? fail('EmptyStackException', node) : nullVal();
        return cn === 'Stack' ? items[items.length - 1] : items[0];
      case 'peekLast':
        return items.length ? items[items.length - 1] : nullVal();
      case 'poll':
      case 'pollFirst':
        return items.length ? items.shift() : nullVal();
      case 'pollLast':
        return items.length ? items.pop() : nullVal();
      case 'get': {
        const idx = args[0]?.value;
        if (idx < 0 || idx >= items.length) fail(`IndexOutOfBoundsException: ${idx}`, node);
        return items[idx];
      }
      case 'getFirst':
        if (!items.length) fail('NoSuchElementException', node);
        return items[0];
      case 'getLast':
        if (!items.length) fail('NoSuchElementException', node);
        return items[items.length - 1];
      case 'set': {
        const idx = args[0]?.value;
        if (idx < 0 || idx >= items.length) fail(`IndexOutOfBoundsException: ${idx}`, node);
        const prev = items[idx];
        items[idx] = boxPrimitiveIfNeeded(args[1], budget);
        return prev;
      }
      case 'remove': {
        if (args.length === 0) {
          if (!items.length) fail('NoSuchElementException', node);
          return items.shift();
        }
        if (args[0]?.type === 'int' && (cn === 'ArrayList' || cn === 'LinkedList' || cn === 'Stack')) {
          const idx = args[0].value;
          if (idx < 0 || idx >= items.length) fail(`IndexOutOfBoundsException: ${idx}`, node);
          return items.splice(idx, 1)[0];
        }
        for (let i = 0; i < items.length; i++) {
          tick(node);
          if (javaValuesEqual(items[i], args[0])) {
            items.splice(i, 1);
            return boolVal(true);
          }
        }
        return boolVal(false);
      }
      case 'removeFirst':
        if (!items.length) fail('NoSuchElementException', node);
        return items.shift();
      case 'removeLast':
        if (!items.length) fail('NoSuchElementException', node);
        return items.pop();
      case 'contains':
        for (let i = 0; i < items.length; i++) {
          tick(node);
          if (javaValuesEqual(items[i], args[0])) return boolVal(true);
        }
        return boolVal(false);
      case 'indexOf':
        for (let i = 0; i < items.length; i++) {
          tick(node);
          if (javaValuesEqual(items[i], args[0])) return intVal(i);
        }
        return intVal(-1);
      case 'toArray': {
        const arr = new JavaReferenceArray('Object', 1, items.length, budget);
        for (let i = 0; i < items.length; i++) {
          tick(node);
          arr.set(i, items[i]);
        }
        return { type: 'Array', elementType: 'Object', dimensions: 1, __objId: nextObjId(), array: arr };
      }
      default:
        fail(`Unsupported ${cn} method: ${method}`, node);
    }
  }

  if (cn === 'PriorityQueue') {
    const { heap, reverse } = obj.internal;
    switch (method) {
      case 'add':
      case 'offer':
        budget.reserve(32);
        heapPush(heap, boxPrimitiveIfNeeded(args[0], budget), reverse, tick, node);
        return boolVal(true);
      case 'poll':
        return heapPop(heap, reverse, tick, node);
      case 'peek':
        return heap.length ? heap[0] : nullVal();
      case 'size':
        return intVal(heap.length);
      case 'isEmpty':
        return boolVal(heap.length === 0);
      case 'clear':
        heap.length = 0;
        return voidVal();
      case 'contains':
        for (let i = 0; i < heap.length; i++) {
          tick(node);
          if (javaValuesEqual(heap[i], args[0])) return boolVal(true);
        }
        return boolVal(false);
      default:
        fail(`Unsupported PriorityQueue method: ${method}`, node);
    }
  }

  if (cn === 'HashMap' || cn === 'TreeMap') {
    const { map } = obj.internal;
    switch (method) {
      case 'toString':
        return strVal(formatJavaValue(obj, budget), budget);
      case 'put': {
        const key = boxPrimitiveIfNeeded(args[0], budget);
        const val = boxPrimitiveIfNeeded(args[1], budget);
        const k = javaValueKey(key);
        const prev = map.has(k) ? map.get(k).value : nullVal();
        if (!map.has(k)) budget.reserve(48);
        map.set(k, { key, value: val });
        return prev;
      }
      case 'putIfAbsent': {
        const k = javaValueKey(args[0]);
        if (map.has(k) && map.get(k).value.type !== 'null') return map.get(k).value;
        budget.reserve(48);
        map.set(k, { key: boxPrimitiveIfNeeded(args[0], budget), value: boxPrimitiveIfNeeded(args[1], budget) });
        return nullVal();
      }
      case 'get': {
        const k = javaValueKey(args[0]);
        return map.has(k) ? map.get(k).value : nullVal();
      }
      case 'getOrDefault': {
        const k = javaValueKey(args[0]);
        return map.has(k) ? map.get(k).value : args[1];
      }
      case 'containsKey':
        return boolVal(map.has(javaValueKey(args[0])));
      case 'containsValue':
        for (const entry of map.values()) {
          tick(node);
          if (javaValuesEqual(entry.value, args[0])) return boolVal(true);
        }
        return boolVal(false);
      case 'remove': {
        const k = javaValueKey(args[0]);
        if (!map.has(k)) return nullVal();
        const prev = map.get(k).value;
        map.delete(k);
        return prev;
      }
      case 'size':
        return intVal(map.size);
      case 'isEmpty':
        return boolVal(map.size === 0);
      case 'clear':
        map.clear();
        return voidVal();
      case 'firstKey':
      case 'lastKey': {
        if (cn !== 'TreeMap') fail(`Unsupported ${cn} method: ${method}`, node);
        if (map.size === 0) fail('NoSuchElementException: TreeMap is empty', node);
        const keys = [...map.values()].map(e => e.key).sort((a, b) => { tick(node); return javaCompareValues(a, b); });
        return method === 'firstKey' ? keys[0] : keys[keys.length - 1];
      }
      case 'keySet':
      case 'values': {
        budget.reserve(64);
        return {
          type: 'Object', className: method === 'keySet' ? 'Set' : 'Collection', __objId: nextObjId(),
          internal: { mapView: obj, keys: method === 'keySet' },
        };
      }
      default:
        fail(`Unsupported ${cn} method: ${method}`, node);
    }
  }

  if (cn === 'HashSet' || cn === 'TreeSet') {
    const { map, ordered } = obj.internal;
    const sortedItems = () => {
      const vals = [...map.values()];
      if (!ordered) return vals;
      return vals.sort((a, b) => {
        tick(node);
        return javaCompareValues(a, b);
      });
    };
    switch (method) {
      case 'add': {
        const key = boxPrimitiveIfNeeded(args[0], budget);
        const k = javaValueKey(key);
        if (map.has(k)) return boolVal(false);
        budget.reserve(32);
        map.set(k, key);
        return boolVal(true);
      }
      case 'contains':
        return boolVal(map.has(javaValueKey(args[0])));
      case 'remove':
        return boolVal(map.delete(javaValueKey(args[0])));
      case 'size':
        return intVal(map.size);
      case 'isEmpty':
        return boolVal(map.size === 0);
      case 'clear':
        map.clear();
        return voidVal();
      case 'firstKey':
      case 'lastKey': {
        if (cn !== 'TreeMap') fail(`Unsupported ${cn} method: ${method}`, node);
        if (map.size === 0) fail('NoSuchElementException: TreeMap is empty', node);
        const keys = [...map.values()].map(e => e.key).sort((a, b) => { tick(node); return javaCompareValues(a, b); });
        return method === 'firstKey' ? keys[0] : keys[keys.length - 1];
      }
      case 'first': {
        const items = sortedItems();
        if (!items.length) fail('NoSuchElementException', node);
        return items[0];
      }
      case 'last': {
        const items = sortedItems();
        if (!items.length) fail('NoSuchElementException', node);
        return items[items.length - 1];
      }
      default:
        fail(`Unsupported ${cn} method: ${method}`, node);
    }
  }

  fail(`Unsupported method "${method}" on ${cn}`, node);
}

export function callStdLibStaticMethod(className, method, args, ctx) {
  const { budget, nextObjId, tick, node, fail } = ctx;

  if (Object.hasOwn(staticMethods, className)) args = libraryArguments(staticMethods[className], className, method, args, ctx.argTypes);
  if (className === 'Math') {
    args = args.map(unboxNumericOrValue);
    const arity = ['max', 'min', 'pow'].includes(method) ? 2 : 1;
    if (args.length !== arity || !args.every(v => isNumericType(v?.type))) fail('Invalid Math arguments', node);
    const n0 = Number(args[0].value);
    const n1 = Number(args[1]?.value);
    switch (method) {
      case 'abs': {
        const type = numericPromotion(args[0], args[0]);
        const n = widenPrimitive(args[0], type).value;
        return createPrimitive(type, type === 'long' ? (n < 0n ? -n : n) : Math.abs(n));
      }
      case 'max':
      case 'min': {
        const type = numericPromotion(args[0], args[1]);
        const a = widenPrimitive(args[0], type).value;
        const b = widenPrimitive(args[1], type).value;
        if (type === 'long') return longVal((method === 'max' ? a > b : a < b) ? a : b);
        return createPrimitive(type, method === 'max' ? Math.max(a, b) : Math.min(a, b));
      }
      case 'pow':
        return doubleVal(Math.pow(n0, n1));
      case 'sqrt':
        return doubleVal(Math.sqrt(n0));
      case 'cbrt':
        return doubleVal(Math.cbrt(n0));
      case 'floor':
        return doubleVal(Math.floor(n0));
      case 'ceil':
        return doubleVal(Math.ceil(n0));
      case 'round':
        return args[0].type === 'double' ? castPrimitive(doubleVal(Math.round(n0)), 'long') :
          castPrimitive(doubleVal(Math.round(Math.fround(n0))), 'int');
      case 'log':
        return doubleVal(Math.log(n0));
      case 'log10':
        return doubleVal(Math.log10(n0));
      case 'exp':
        return doubleVal(Math.exp(n0));
      case 'sin':
        return doubleVal(Math.sin(n0));
      case 'cos':
        return doubleVal(Math.cos(n0));
      case 'tan':
        return doubleVal(Math.tan(n0));
      default:
        fail(`Unsupported Math method: ${method}`, node);
    }
  }

  if (className === 'Arrays') {
    if (method === 'asList' && (args.length !== 1 || args[0]?.type !== 'Array')) {
      if (args.length === 1 && args[0]?.type === 'null') fail('NullPointerException: null array passed to Arrays.asList', node);
      const items = args.map((v) => {
        tick(node);
        budget.reserve(32);
        return boxPrimitiveIfNeeded(v, budget);
      });
      return {
        type: 'Object',
        className: 'ArrayList',
        __objId: nextObjId(),
        internal: { items, fixed: true },
      };
    }
    const arrObj = args[0];
    if (method === 'equals' && (arrObj.type === 'null' || args[1].type === 'null')) return boolVal(arrObj.type === args[1].type);
    if (method === 'toString' && arrObj.type === 'null') return strVal('null', budget);
    if (!arrObj || arrObj.type !== 'Array') fail('NullPointerException or invalid array argument', node);
    const arr = arrObj.array;
    switch (method) {
      case 'sort': {
        const from = args.length === 3 ? args[1].value : 0;
        const to = args.length === 3 ? args[2].value : arr.length;
        if (from > to) fail('IllegalArgumentException: reversed range', node);
        if (from < 0 || to > arr.length) fail('ArrayIndexOutOfBoundsException', node);
        budget.reserveArray(to - from);
        const slice = [];
        for (let i = from; i < to; i++) {
          tick(node);
          slice.push(arr.get(i));
        }
        slice.sort((a, b) => {
          tick(node);
          return javaCompareValues(a, b);
        });
        for (let i = 0; i < slice.length; i++) {
          arr.set(from + i, slice[i]);
        }
        return voidVal();
      }
      case 'fill': {
        const hasRange = args.length === 4;
        const from = hasRange ? args[1].value : 0;
        const to = hasRange ? args[2].value : arr.length;
        const val = hasRange ? args[3] : args[1];
        if (from > to) fail('IllegalArgumentException: reversed range', node);
        if (from < 0 || to > arr.length) fail('ArrayIndexOutOfBoundsException', node);
        for (let i = from; i < to; i++) {
          tick(node);
          arr.set(i, ctx.convertElement ? ctx.convertElement(arrObj, val) : val);
        }
        return voidVal();
      }
      case 'copyOf': {
        const newLen = args[1].value;
        if (newLen < 0) fail('NegativeArraySizeException', node);
        const copy = arr instanceof JavaReferenceArray
          ? new JavaReferenceArray(arrObj.elementType, arrObj.dimensions, newLen, budget)
          : new JavaArray(arrObj.elementType, newLen, budget);
        const limit = Math.min(arr.length, newLen);
        for (let i = 0; i < limit; i++) {
          tick(node);
          copy.set(i, arr.get(i));
        }
        return { type: 'Array', elementType: arrObj.elementType, dimensions: arrObj.dimensions, __objId: nextObjId(), array: copy };
      }
      case 'copyOfRange': {
        const from = args[1].value;
        const to = args[2].value;
        if (to < from) fail('IllegalArgumentException: reversed range', node);
        if (from < 0 || from > arr.length) fail('ArrayIndexOutOfBoundsException', node);
        const newLen = to - from;
        const copy = arr instanceof JavaReferenceArray
          ? new JavaReferenceArray(arrObj.elementType, arrObj.dimensions, newLen, budget)
          : new JavaArray(arrObj.elementType, newLen, budget);
        const limit = Math.min(arr.length - from, newLen);
        for (let i = 0; i < limit; i++) {
          tick(node);
          copy.set(i, arr.get(from + i));
        }
        return { type: 'Array', elementType: arrObj.elementType, dimensions: arrObj.dimensions, __objId: nextObjId(), array: copy };
      }
      case 'binarySearch': {
        const key = args[1];
        let lo = 0;
        let hi = arr.length - 1;
        while (lo <= hi) {
          tick(node);
          const mid = (lo + hi) >>> 1;
          const cmp = javaCompareValues(arr.get(mid), key);
          if (cmp < 0) lo = mid + 1;
          else if (cmp > 0) hi = mid - 1;
          else return intVal(mid);
        }
        return intVal(-(lo + 1));
      }
      case 'equals': {
        const bObj = args[1];
        if (!bObj || bObj.type !== 'Array') return boolVal(false);
        if (arr.length !== bObj.array.length) return boolVal(false);
        for (let i = 0; i < arr.length; i++) {
          tick(node);
          if (!javaValuesEqual(arr.get(i), bObj.array.get(i))) return boolVal(false);
        }
        return boolVal(true);
      }
      case 'toString': {
        function* elements() {
          for (let i = 0; i < arr.length; i++) { tick(node); yield arr.get(i); }
        }
        return strVal(joinBounded(elements(), ', ', '[', ']', v => formatJavaValue(v, budget), budget), budget);
      }
      case 'asList': {
        if (arr instanceof JavaArray) {
          budget.reserveArray(1);
          return { type: 'Object', className: 'ArrayList', __objId: nextObjId(), internal: { items: [arrObj], fixed: true } };
        }
        const items = [];
        for (let i = 0; i < arr.length; i++) {
          tick(node);
          budget.reserve(32);
          Object.defineProperty(items, i, {
            enumerable: true,
            get: () => arr.get(i),
            set: v => { arr.set(i, ctx.convertElement(arrObj, v)); },
          });
        }
        return {
          type: 'Object',
          className: 'ArrayList',
          __objId: nextObjId(),
          internal: { items, fixed: true },
        };
      }
      default:
        fail(`Unsupported Arrays method: ${method}`, node);
    }
  }

  if (className === 'Collections') {
    switch (method) {
      case 'reverseOrder':
        return { type: 'Comparator', reverse: true };
      case 'sort': {
        const list = args[0];
        if (!list?.internal?.items) fail('Invalid list for Collections.sort', node);
        const reverse = args[1]?.type === 'Comparator' && args[1].reverse;
        list.internal.items.sort((a, b) => {
          tick(node);
          const cmp = javaCompareValues(a, b);
          return reverse ? -cmp : cmp;
        });
        return voidVal();
      }
      case 'reverse': {
        const list = args[0];
        if (!list?.internal?.items) fail('Invalid list for Collections.reverse', node);
        tick(node);
        list.internal.items.reverse();
        return voidVal();
      }
      case 'swap': {
        const list = args[0];
        const i = args[1]?.value;
        const j = args[2]?.value;
        const items = list?.internal?.items;
        if (!items || i < 0 || j < 0 || i >= items.length || j >= items.length) {
          fail('IndexOutOfBoundsException', node);
        }
        [items[i], items[j]] = [items[j], items[i]];
        return voidVal();
      }
      case 'min':
      case 'max': {
        const items = collectionItems(args[0], ctx);
        if (!items || !items.length) fail('NoSuchElementException', node);
        let best = items[0];
        for (let i = 1; i < items.length; i++) {
          tick(node);
          const cmp = javaCompareValues(items[i], best);
          if (method === 'min' ? cmp < 0 : cmp > 0) best = items[i];
        }
        return best;
      }
      case 'emptyList':
        return { type: 'Object', className: 'ArrayList', __objId: nextObjId(), internal: { items: [], fixed: true } };
      default:
        fail(`Unsupported Collections method: ${method}`, node);
    }
  }

  if (className === 'Integer') {
    switch (method) {
      case 'parseInt': {
        const n = parseSigned(args[0]?.value, 32, args[1]?.value ?? 10);
        if (n === null) fail('NumberFormatException: invalid integer', node);
        return intVal(Number(n));
      }
      case 'toString':
        return strVal(args[0].value.toString(args[1]?.value >= 2 && args[1]?.value <= 36 ? args[1].value : 10), budget);
      case 'valueOf':
        return boxPrimitiveIfNeeded(
          args[0]?.type === 'String' ? callStdLibStaticMethod('Integer', 'parseInt', args, ctx) : intVal(args[0].value),
          budget
        );
      case 'compare':
        return intVal(args[0].value < args[1].value ? -1 : args[0].value > args[1].value ? 1 : 0);
      case 'bitCount': {
        let n = args[0].value >>> 0;
        let count = 0;
        while (n) {
          count += n & 1;
          n >>>= 1;
        }
        return intVal(count);
      }
      default:
        fail(`Unsupported Integer method: ${method}`, node);
    }
  }

  if (className === 'Long') {
    switch (method) {
      case 'parseLong': {
        const n = parseSigned(args[0]?.value, 64, args[1]?.value ?? 10);
        if (n === null) fail('NumberFormatException: invalid long', node);
        return longVal(n);
      }
      case 'toString':
        return strVal(args[0].value.toString(args[1]?.value >= 2 && args[1]?.value <= 36 ? args[1].value : 10), budget);
      case 'valueOf':
        return boxPrimitiveIfNeeded(
          args[0]?.type === 'String' ? callStdLibStaticMethod('Long', 'parseLong', args, ctx) : longVal(args[0].value),
          budget
        );
      default:
        fail(`Unsupported Long method: ${method}`, node);
    }
  }

  if (className === 'Double') {
    switch (method) {
      case 'parseDouble': {
        const s = args[0]?.value;
        const n = typeof s === 'string' ? parseDecimal(s.trim()) : null;
        if (n === null) {
          fail(`NumberFormatException: For input string "${s}"`, node);
        }
        return doubleVal(n);
      }
      case 'isNaN':
        return boolVal(Number.isNaN(Number(args[0]?.value)));
      case 'isInfinite':
        return boolVal(!Number.isFinite(Number(args[0]?.value)) && !Number.isNaN(Number(args[0]?.value)));
      case 'toString':
        return strVal(formatJavaFloat(Number(args[0]?.value)), budget);
      default:
        fail(`Unsupported Double method: ${method}`, node);
    }
  }

  if (className === 'Character') {
    if (args.length !== 1 || !['byte', 'short', 'char', 'int'].includes(args[0].type)) fail('Invalid Character argument', node);
    const point = args[0].value;
    const ch = point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    const letterCase = upper => {
      const mapped = upper ? ch.toUpperCase() : ch.toLowerCase();
      const converted = [...mapped].length === 1 ? mapped.codePointAt(0) : point;
      return args[0].type === 'char' ? charVal(converted) : intVal(converted);
    };
    switch (method) {
      case 'isDigit':
        return boolVal(/^\p{Nd}$/u.test(ch));
      case 'isLetter':
        return boolVal(/^\p{L}$/u.test(ch));
      case 'isLetterOrDigit':
        return boolVal(/^[\p{L}\p{Nd}]$/u.test(ch));
      case 'isWhitespace':
        return boolVal(javaWhitespace(ch));
      case 'toLowerCase':
        return letterCase(false);
      case 'toUpperCase':
        return letterCase(true);
      default:
        fail(`Unsupported Character method: ${method}`, node);
    }
  }

  if (className === 'String') {
    switch (method) {
      case 'valueOf':
        return strVal(formatJavaValue(args[0], budget), budget);
      case 'join': {
        if (args[0]?.type !== 'String') fail('Invalid String.join delimiter', node);
        const delim = args[0].value;
        const parts = [];
        for (let i = 1; i < args.length; i++) {
          tick(node);
          parts.push(formatJavaValue(args[i], budget));
        }
        return strVal(joinBounded(parts, delim, '', '', part => part, budget), budget);
      }
      default:
        fail(`Unsupported String static method: ${method}`, node);
    }
  }

  if (className === 'Objects') {
    switch (method) {
      case 'equals':
        return boolVal(javaValuesEqual(args[0], args[1]));
      case 'isNull':
        return boolVal(!args[0] || args[0].type === 'null');
      case 'nonNull':
        return boolVal(Boolean(args[0] && args[0].type !== 'null'));
      default:
        fail(`Unsupported Objects method: ${method}`, node);
    }
  }

  fail(`Unsupported static method: ${className}.${method}`, node);
}
