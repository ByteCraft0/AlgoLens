import {
  JAVA_PRIMITIVE_TYPES,
  JavaTypeError,
  defaultPrimitiveValue,
  widenPrimitive,
} from './javaTypeSystem.js';

import {
  JavaResourceBudget,
  JAVA_RESOURCE_LIMITS,
} from './javaResourceBudget.js';

const PRIMITIVES = new Set(JAVA_PRIMITIVE_TYPES);

export class JavaArrayError extends Error {
  constructor(message) {
    super(message);
    this.name = 'JavaArrayError';
  }
}

export class JavaArray {
  #elements;
  #elementType;

  constructor(elementType, length, budget) {
    if (!PRIMITIVES.has(elementType)) {
      throw new JavaTypeError(
        `Unsupported array element type: ${elementType}`
      );
    }

    if (!(budget instanceof JavaResourceBudget)) {
      throw new JavaArrayError(
        'Java array requires a resource budget'
      );
    }

    budget.reserveArray(length);

    this.#elementType = elementType;

    this.#elements = new Array(length).fill(
      defaultPrimitiveValue(elementType)
    );

    Object.freeze(this);
  }

  get length() {
    return this.#elements.length;
  }

  get elementType() {
    return this.#elementType;
  }

  #validateIndex(index) {
    if (
      !Number.isSafeInteger(index) ||
      index < 0 ||
      index >= this.#elements.length
    ) {
      throw new JavaArrayError(
        `ArrayIndexOutOfBoundsException: index ${index}, length ${this.length}`
      );
    }
  }

  get(index) {
    this.#validateIndex(index);
    return this.#elements[index];
  }

  set(index, value) {
    this.#validateIndex(index);

    const converted = widenPrimitive(
      value,
      this.#elementType
    );

    this.#elements[index] = converted;

    return converted;
  }

  snapshot(maxElements = 256) {
    if (
      !Number.isSafeInteger(maxElements) ||
      maxElements < 0 ||
      maxElements > 256
    ) {
      throw new JavaArrayError(
        'Invalid snapshot limit'
      );
    }

    return Object.freeze({
      elementType: this.#elementType,
      length: this.length,
      truncated: this.length > maxElements,
      values: Object.freeze(
        this.#elements
          .slice(0, maxElements)
          .map(item =>
            item.type === 'long'
              ? item.value.toString()
              : item.value
          )
      ),
    });
  }
}

export function createJavaArrayFromValues(
  elementType,
  values,
  budget
) {
  if (!Array.isArray(values)) {
    throw new JavaArrayError(
      'Invalid Java array initializer'
    );
  }

  if (
    values.length >
    JAVA_RESOURCE_LIMITS.MAX_ARRAY_ELEMENTS
  ) {
    throw new JavaArrayError(
      'Java array element limit exceeded'
    );
  }

  const array = new JavaArray(
    elementType,
    values.length,
    budget
  );

  for (let i = 0; i < values.length; i++) {
    array.set(i, values[i]);
  }

  return array;
}

export class JavaReferenceArray {
  #elements;
  #elementType;
  #dimensions;

  constructor(elementType, dimensions, length, budget) {
    if (typeof elementType !== 'string' || !elementType.length) {
      throw new JavaTypeError('Invalid reference array element type');
    }
    if (!Number.isSafeInteger(dimensions) || dimensions < 1 || dimensions > JAVA_RESOURCE_LIMITS.MAX_ARRAY_DIMENSIONS) {
      throw new JavaTypeError('Invalid array dimensions');
    }
    if (!(budget instanceof JavaResourceBudget)) {
      throw new JavaArrayError('Java array requires a resource budget');
    }

    budget.reserveArray(length);
    this.#elementType = elementType;
    this.#dimensions = dimensions;
    this.#elements = new Array(length).fill(Object.freeze({ type: 'null', value: null }));
    Object.freeze(this);
  }

  get length() {
    return this.#elements.length;
  }

  get elementType() {
    return this.#elementType;
  }

  get dimensions() {
    return this.#dimensions;
  }

  #validateIndex(index) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= this.#elements.length) {
      throw new JavaArrayError(
        `ArrayIndexOutOfBoundsException: index ${index}, length ${this.length}`
      );
    }
  }

  get(index) {
    this.#validateIndex(index);
    return this.#elements[index];
  }

  set(index, value) {
    this.#validateIndex(index);
    this.#elements[index] = value;
    return value;
  }
}