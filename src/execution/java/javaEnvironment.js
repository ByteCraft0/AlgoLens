import {
  JAVA_PRIMITIVE_TYPES,
  JavaTypeError,
  widenPrimitive,
} from './javaTypeSystem.js';

export const JAVA_ENVIRONMENT_LIMITS = Object.freeze({
  MAX_VARIABLES_PER_SCOPE: 256,
  MAX_SCOPE_DEPTH: 128,
});

export class JavaEnvironment {
  #bindings = new Map();

  constructor(parent = null) {
    if (
      parent !== null &&
      !(parent instanceof JavaEnvironment)
    ) {
      throw new JavaTypeError('Invalid parent scope');
    }

    this.parent = parent;
    this.depth = parent ? parent.depth + 1 : 0;

    if (
      this.depth >
      JAVA_ENVIRONMENT_LIMITS.MAX_SCOPE_DEPTH
    ) {
      throw new JavaTypeError('Scope depth limit exceeded');
    }

    Object.freeze(this);
  }

  #resolve(name) {
    let scope = this;

    while (scope) {
      if (scope.#bindings.has(name)) {
        return scope.#bindings.get(name);
      }

      scope = scope.parent;
    }

    return null;
  }

  declare(name, type, initialValue, options = {}) {
    if (
      typeof name !== 'string' ||
      !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) ||
      name === '_'
    ) {
      throw new JavaTypeError('Invalid variable name');
    }

    if (!JAVA_PRIMITIVE_TYPES.includes(type)) {
      throw new JavaTypeError(
        `Unsupported variable type: ${type}`
      );
    }

    if (this.#resolve(name)) {
      throw new JavaTypeError(
        `Variable "${name}" is already declared`
      );
    }

    if (
      this.#bindings.size >=
      JAVA_ENVIRONMENT_LIMITS.MAX_VARIABLES_PER_SCOPE
    ) {
      throw new JavaTypeError(
        'Variable count limit exceeded'
      );
    }

    const initialized = initialValue !== undefined;

    const value = initialized
      ? widenPrimitive(initialValue, type)
      : undefined;

    this.#bindings.set(name, {
      type,
      value,
      initialized,
      isFinal: options.isFinal === true,
    });
  }

  read(name) {
    const binding = this.#resolve(name);

    if (!binding) {
      throw new JavaTypeError(
        `Unknown variable "${name}"`
      );
    }

    if (!binding.initialized) {
      throw new JavaTypeError(
        `Variable "${name}" is not initialized`
      );
    }

    return binding.value;
  }

  assign(name, value) {
    const binding = this.#resolve(name);

    if (!binding) {
      throw new JavaTypeError(
        `Unknown variable "${name}"`
      );
    }

    if (binding.isFinal && binding.initialized) {
      throw new JavaTypeError(
        `Cannot reassign final variable "${name}"`
      );
    }

    const converted = widenPrimitive(
      value, binding.type
    );

    binding.value = converted;
    binding.initialized = true;

    return converted;
  }

  createChild() {
    return new JavaEnvironment(this);
  }

  snapshot() {
    const values = Object.create(null);

    for (const [name, binding] of this.#bindings) {
      values[name] = Object.freeze({
        type: binding.type,
        initialized: binding.initialized,
        isFinal: binding.isFinal,
        value: binding.initialized
          ? binding.type === 'long'
            ? binding.value.value.toString()
            : binding.value.value
          : null,
      });
    }

    return Object.freeze(values);
  }
}