import { canWiden, JAVA_PRIMITIVE_TYPES, JavaTypeError } from './javaTypeSystem.js';

export const BOX = new Map(Object.entries({
  byte: 'Byte', short: 'Short', char: 'Character', int: 'Integer', long: 'Long',
  float: 'Float', double: 'Double', boolean: 'Boolean',
}));
const UNBOX = new Map([...BOX].map(([primitive, wrapper]) => [wrapper, primitive]));
const parents = new Map(Object.entries({
  ArrayList: ['List'], Stack: ['List'], LinkedList: ['List', 'Deque'],
  ArrayDeque: ['Deque'], PriorityQueue: ['Queue'], Deque: ['Queue'],
  List: ['Collection'], Queue: ['Collection'], Set: ['Collection'], Collection: ['Iterable'],
  HashMap: ['Map'], TreeMap: ['Map'], HashSet: ['Set'], TreeSet: ['Set'],
  String: ['Comparable', 'CharSequence'], StringBuilder: ['CharSequence'],
  Exception: ['Throwable'], RuntimeException: ['Exception'],
  IllegalArgumentException: ['RuntimeException'], NumberFormatException: ['IllegalArgumentException'],
  IllegalStateException: ['RuntimeException'], NullPointerException: ['RuntimeException'],
  IndexOutOfBoundsException: ['RuntimeException'], ArrayIndexOutOfBoundsException: ['IndexOutOfBoundsException'],
  StringIndexOutOfBoundsException: ['IndexOutOfBoundsException'], ArrayStoreException: ['RuntimeException'],
  ClassCastException: ['RuntimeException'], ArithmeticException: ['RuntimeException'],
  NegativeArraySizeException: ['RuntimeException'], EmptyStackException: ['RuntimeException'],
  InputMismatchException: ['NoSuchElementException'], NoSuchElementException: ['RuntimeException'],
  UnsupportedOperationException: ['RuntimeException'],
}));
for (const [primitive, wrapper] of BOX) {
  parents.set(wrapper, ['boolean', 'char'].includes(primitive) ? ['Comparable'] : ['Number', 'Comparable']);
}

export function typeName(desc) {
  return desc.name + '[]'.repeat(desc.dimensions || 0);
}

export function valueType(value) {
  if (value.type === 'Array') return value.elementType + '[]'.repeat(value.dimensions);
  return value.className || value.type;
}

export function assignable(source, target, classes) {
  if (source === target) return true;
  if (source === 'void' || target === 'void') return false;
  if (JAVA_PRIMITIVE_TYPES.includes(source) || JAVA_PRIMITIVE_TYPES.includes(target)) {
    return canWiden(source, target);
  }
  if (source === 'null' || target === 'Object') return true;
  if (source.endsWith('[]')) {
    if (!target.endsWith('[]')) return ['Cloneable', 'Serializable'].includes(target);
    const a = source.slice(0, -2);
    const b = target.slice(0, -2);
    return a === b || (!BOX.has(a) && !BOX.has(b) && assignable(a, b, classes));
  }
  for (let name = source; name; name = classes.get(name)?.superClass) {
    if (name === target || parents.get(name)?.some(base => assignable(base, target, classes))) return true;
  }
  return false;
}

export function invocationCompatible(source, target, classes, loose) {
  if (assignable(source, target, classes)) return true;
  if (!loose) return false;
  const converted = BOX.has(source) ? BOX.get(source) : UNBOX.get(source);
  return converted !== undefined && assignable(converted, target, classes);
}

export function selectOverload(candidates, types, classes, label) {
  for (const loose of [false, true]) {
    const applicable = candidates.filter(({ method }) => method.params.length === types.length &&
      method.params.every((p, i) => invocationCompatible(types[i], typeName(p.declaredType), classes, loose)));
    if (!applicable.length) continue;
    const best = applicable.filter(a => applicable.every(b => a === b || a.method.params.every((p, i) =>
      assignable(typeName(p.declaredType), typeName(b.method.params[i].declaredType), classes))));
    if (best.length === 1) return best[0];
    throw new JavaTypeError('Ambiguous overload for ' + label);
  }
  return null;
}
