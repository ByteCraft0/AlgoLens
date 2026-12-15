export const JAVA_PRIMITIVE_TYPES = Object.freeze([
  'byte', 'short', 'int', 'long',
  'float', 'double', 'boolean', 'char',
]);

const NUMERIC = new Set([
  'byte', 'short', 'int', 'long',
  'float', 'double', 'char',
]);

const WIDENING = Object.freeze({
  byte: ['short', 'int', 'long', 'float', 'double'],
  short: ['int', 'long', 'float', 'double'],
  char: ['int', 'long', 'float', 'double'],
  int: ['long', 'float', 'double'],
  long: ['float', 'double'],
  float: ['double'],
  double: [],
  boolean: [],
});

export class JavaTypeError extends Error {
  constructor(message) {
    super(message);
    this.name = 'JavaTypeError';
  }
}

export class JavaArithmeticError extends Error {
  constructor(message) {
    super(message);
    this.name = 'JavaArithmeticError';
  }
}

function typed(type, value) {
  return Object.freeze({ type, value });
}

export function isNumericType(type) {
  return NUMERIC.has(type);
}

export function createPrimitive(type, value) {
  if (!JAVA_PRIMITIVE_TYPES.includes(type)) {
    throw new JavaTypeError(
      `Unsupported primitive type: ${type}`
    );
  }

  if (type === 'boolean') {
    if (typeof value !== 'boolean') {
      throw new JavaTypeError('Expected boolean value');
    }

    return typed(type, value);
  }

  if (type === 'long') {
    if (typeof value !== 'bigint') {
      throw new JavaTypeError(
        'Long values require BigInt representation'
      );
    }

    return typed(type, BigInt.asIntN(64, value));
  }

  if (typeof value !== 'number') {
    throw new JavaTypeError(
      `Expected numeric value for ${type}`
    );
  }

  if (type === 'double') {
    return typed(type, value);
  }

  if (type === 'float') {
    return typed(type, Math.fround(value));
  }

  if (!Number.isSafeInteger(value)) {
    throw new JavaTypeError(
      `Expected an integral value for ${type}`
    );
  }

  switch (type) {
    case 'byte':
      return typed(type, (value << 24) >> 24);

    case 'short':
      return typed(type, (value << 16) >> 16);

    case 'char':
      return typed(type, value & 0xffff);

    case 'int':
      return typed(type, value | 0);

    default:
      throw new JavaTypeError(`Unknown type: ${type}`);
  }
}

export function defaultPrimitiveValue(type) {
  if (type === 'boolean') {
    return createPrimitive(type, false);
  }

  if (type === 'long') {
    return createPrimitive(type, 0n);
  }

  return createPrimitive(type, 0);
}

export function parseNumericLiteral(raw, { negative = false } = {}) {
  if (typeof raw !== 'string' || !raw.length) {
    throw new JavaTypeError('Invalid numeric literal');
  }

  const normalized = raw.replace(/_/g, '');

  const radixLiteral =
    /^(?:0[xX][0-9a-fA-F]+|0[bB][01]+)[lL]?$/
      .test(normalized);

  if (radixLiteral) {
    const isLong = /[lL]$/.test(normalized);
    const digits = isLong ? normalized.slice(0, -1) : normalized;
    const value = BigInt(digits);
    const bits = isLong ? 64 : 32;

    if (value >= (1n << BigInt(bits))) {
      throw new JavaTypeError(
        'Integer literal exceeds its bit width'
      );
    }

    const signed = BigInt.asIntN(bits, negative ? -value : value);

    return isLong
      ? createPrimitive('long', signed)
      : createPrimitive('int', Number(signed));
  }

  const integerPattern = /^(?:0|[1-9][0-9]*)[lL]?$/;

  if (integerPattern.test(normalized)) {
    const isLong = /[lL]$/.test(normalized);
    const digits = isLong ? normalized.slice(0, -1) : normalized;
    const value = BigInt(digits);

    const maximum = isLong
      ? (negative ? 9223372036854775808n : 9223372036854775807n)
      : (negative ? 2147483648n : 2147483647n);

    if (value > maximum) {
      throw new JavaTypeError(
        'Decimal integer literal is out of range'
      );
    }

    const signed = negative ? -value : value;

    return isLong
      ? createPrimitive('long', signed)
      : createPrimitive('int', Number(signed));
  }

  const floatingPattern =
    /^(?:(?:[0-9]+\.[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?|[0-9]+[eE][+-]?[0-9]+)[fFdD]?$|^[0-9]+[fFdD]$/;

  if (!floatingPattern.test(normalized)) {
    throw new JavaTypeError(
      `Unsupported numeric literal: ${raw}`
    );
  }

  const type = /[fF]$/.test(normalized) ? 'float' : 'double';
  const rawNum = Number(normalized.replace(/[fFdD]$/, ''));
  const value = negative ? -rawNum : rawNum;

  if (!Number.isFinite(value)) {
    throw new JavaTypeError(
      'Floating-point literal is out of range'
    );
  }

  const result = createPrimitive(type, value);

  if (!Number.isFinite(result.value)) {
    throw new JavaTypeError(
      'Floating-point literal is out of range'
    );
  }

  const mantissa = normalized
    .replace(/[fFdD]$/, '')
    .split(/[eE]/)[0];

  if (result.value === 0 && /[1-9]/.test(mantissa)) {
    throw new JavaTypeError(
      'Floating-point literal underflows its type'
    );
  }

  return result;
}

export function literalToValue(node) {
  switch (node.literalType) {
    case 'NUMBER':
      return parseNumericLiteral(node.value);

    case 'BOOLEAN':
      if (!['true', 'false'].includes(node.value)) {
        throw new JavaTypeError('Invalid boolean literal');
      }

      return createPrimitive(
        'boolean', node.value === 'true'
      );

    case 'CHAR':
      if (
        typeof node.value !== 'string' ||
        node.value.length !== 1
      ) {
        throw new JavaTypeError(
          'Invalid character literal'
        );
      }

      return createPrimitive(
        'char', node.value.charCodeAt(0)
      );

    case 'STRING':
      return typed('String', node.value);

    case 'NULL':
      return typed('null', null);

    default:
      throw new JavaTypeError(
        'Unsupported Java literal type'
      );
  }
}

export function canWiden(source, target) {
  return source === target || (Object.hasOwn(WIDENING, source) && WIDENING[source].includes(target));
}

export function widenPrimitive(value, targetType) {
  if (!JAVA_PRIMITIVE_TYPES.includes(targetType)) {
    throw new JavaTypeError(
      `Unsupported target type: ${targetType}`
    );
  }

  if (value.type === targetType) {
    return value;
  }

  if (
    !Object.hasOwn(WIDENING, value.type) ||
    !WIDENING[value.type].includes(targetType)
  ) {
    throw new JavaTypeError(
      `Cannot implicitly convert ${value.type} to ${targetType}`
    );
  }

  if (targetType === 'long') {
    return createPrimitive(
      targetType, BigInt(value.value)
    );
  }

  return createPrimitive(
    targetType, Number(value.value)
  );
}

export function numericPromotion(left, right) {
  if (
    !isNumericType(left.type) ||
    !isNumericType(right.type)
  ) {
    throw new JavaTypeError(
      'Numeric operands are required'
    );
  }

  for (const type of ['double', 'float', 'long']) {
    if (left.type === type || right.type === type) {
      return type;
    }
  }

  return 'int';
}

export function requireBoolean(value) {
  if (value?.type !== 'boolean') {
    throw new JavaTypeError(
      'Java conditions require a boolean expression'
    );
  }

  return value.value;
}

export function numericBinary(operator, left, right) {
  const type = numericPromotion(left, right);
  const a = widenPrimitive(left, type).value;
  const b = widenPrimitive(right, type).value;

  switch (operator) {
    case '==':
      return typed('boolean', a === b);
    case '!=':
      return typed('boolean', a !== b);
    case '<':
      return typed('boolean', a < b);
    case '<=':
      return typed('boolean', a <= b);
    case '>':
      return typed('boolean', a > b);
    case '>=':
      return typed('boolean', a >= b);
  }

  const integral = type === 'int' || type === 'long';

  if (
    integral &&
    ['/', '%'].includes(operator) &&
    (b === 0 || b === 0n)
  ) {
    throw new JavaArithmeticError(
      'ArithmeticException: / by zero'
    );
  }

  let result;

  switch (operator) {
    case '+':
      result = a + b;
      break;

    case '-':
      result = a - b;
      break;

    case '*':
      result = type === 'int'
        ? Math.imul(a, b)
        : a * b;
      break;

    case '/':
      result = a / b;

      if (type === 'int') {
        result = Math.trunc(result);
      }
      break;

    case '%':
      result = a % b;
      break;

    default:
      throw new JavaTypeError(
        `Unsupported numeric operator: ${operator}`
      );
  }

  return createPrimitive(type, result);
}

export function canConstantNarrow(value, targetType) {
  if (!value || value.type !== 'int') return false;
  const v = value.value;
  switch (targetType) {
    case 'byte':
      return v >= -128 && v <= 127;
    case 'short':
      return v >= -32768 && v <= 32767;
    case 'char':
      return v >= 0 && v <= 65535;
    default:
      return false;
  }
}

export function castPrimitive(value, targetType) {
  if (!JAVA_PRIMITIVE_TYPES.includes(targetType)) {
    throw new JavaTypeError(`Unsupported cast target type: ${targetType}`);
  }
  if (value.type === targetType) return value;
  if (value.type === 'boolean' || targetType === 'boolean') {
    throw new JavaTypeError(`Cannot cast ${value.type} to ${targetType}`);
  }
  if (!isNumericType(value.type)) {
    throw new JavaTypeError(`Cannot cast ${value.type} to ${targetType}`);
  }

  if (targetType === 'long') {
    if (value.type === 'float' || value.type === 'double') {
      const v = value.value;
      if (Number.isNaN(v)) return createPrimitive('long', 0n);
      if (v >= 9223372036854775808) return createPrimitive('long', 9223372036854775807n);
      if (v <= -9223372036854775808) return createPrimitive('long', -9223372036854775808n);
      return createPrimitive('long', BigInt(Math.trunc(v)));
    }
    return createPrimitive('long', BigInt(value.value));
  }

  if (targetType === 'float' || targetType === 'double') {
    return createPrimitive(targetType, Number(value.value));
  }

  // Narrowing/widening to byte, short, char, or int
  let intVal;
  if (value.type === 'long') {
    intVal = Number(BigInt.asIntN(32, value.value));
  } else if (value.type === 'float' || value.type === 'double') {
    const v = value.value;
    if (Number.isNaN(v)) intVal = 0;
    else if (v >= 2147483647) intVal = 2147483647;
    else if (v <= -2147483648) intVal = -2147483648;
    else intVal = Math.trunc(v) | 0;
  } else {
    intVal = value.value | 0;
  }

  return createPrimitive(targetType, intVal);
}

export function bitwiseBinary(operator, left, right) {
  if (
    left.type === 'boolean' &&
    right.type === 'boolean' &&
    (operator === '&' || operator === '|' || operator === '^')
  ) {
    if (operator === '&') return typed('boolean', left.value && right.value);
    if (operator === '|') return typed('boolean', left.value || right.value);
    return typed('boolean', left.value !== right.value);
  }

  const integralTypes = new Set(['byte', 'short', 'char', 'int', 'long']);
  if (!integralTypes.has(left.type) || !integralTypes.has(right.type)) {
    throw new JavaTypeError(`Bitwise operator "${operator}" requires integral or boolean operands`);
  }

  if (operator === '<<' || operator === '>>' || operator === '>>>') {
    const leftType = left.type === 'long' ? 'long' : 'int';
    if (leftType === 'long') {
      const a = widenPrimitive(left, 'long').value;
      const shiftAmt = BigInt(Number(BigInt.asUintN(6, BigInt(right.value))));
      if (operator === '<<') return createPrimitive('long', BigInt.asIntN(64, a << shiftAmt));
      if (operator === '>>') return createPrimitive('long', BigInt.asIntN(64, a >> shiftAmt));
      return createPrimitive('long', BigInt.asIntN(64, BigInt.asUintN(64, a) >> shiftAmt));
    }
    const a = widenPrimitive(left, 'int').value;
    const shiftAmt = Number(BigInt.asIntN(32, BigInt(right.value))) & 0x1f;
    if (operator === '<<') return createPrimitive('int', a << shiftAmt);
    if (operator === '>>') return createPrimitive('int', a >> shiftAmt);
    return createPrimitive('int', (a >>> shiftAmt) | 0);
  }

  const type = left.type === 'long' || right.type === 'long' ? 'long' : 'int';
  const a = widenPrimitive(left, type).value;
  const b = widenPrimitive(right, type).value;

  if (operator === '&') return createPrimitive(type, a & b);
  if (operator === '|') return createPrimitive(type, a | b);
  if (operator === '^') return createPrimitive(type, a ^ b);

  throw new JavaTypeError(`Unsupported bitwise operator: ${operator}`);
}

export function formatJavaFloat(value, type = 'double') {
  if (type === 'float' && Number.isFinite(value) && value !== 0) {
    for (let digits = 2; digits <= 9; digits++) {
      const decimal = Number(value.toPrecision(digits));
      if (Math.fround(decimal) === value) { value = decimal; break; }
    }
  }
  if (Number.isNaN(value)) return 'NaN';
  if (value === Infinity) return 'Infinity';
  if (value === -Infinity) return '-Infinity';
  if (Object.is(value, -0)) return '-0.0';
  if (value === 0) return '0.0';

  const abs = Math.abs(value);
  if (abs >= 1e-3 && abs < 1e7) {
    if (Number.isInteger(value)) return `${value}.0`;
    return String(value);
  }

  const expStr = value.toExponential();
  const [mantissa, exp] = expStr.split('e');
  const normalizedMantissa = mantissa.includes('.') ? mantissa : `${mantissa}.0`;
  const cleanExp = exp.startsWith('+') ? exp.slice(1) : exp;
  return `${normalizedMantissa}E${cleanExp}`;
}