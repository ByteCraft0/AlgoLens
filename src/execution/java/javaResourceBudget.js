export const JAVA_RESOURCE_LIMITS = Object.freeze({
  MAX_ALLOCATION_BYTES: 32 * 1024 * 1024,
  MAX_ARRAY_ELEMENTS: 65536,
  MAX_STRING_LENGTH: 16384,
  MAX_RECURSION_DEPTH: 256,
  MAX_ARRAY_DIMENSIONS: 8,
});

export class JavaResourceError extends Error {
  constructor(message) {
    super(message);
    this.name = 'JavaResourceError';
  }
}

export class JavaResourceBudget {
  #allocatedBytes = 0;
  #peakAllocatedBytes = 0;
  #callDepth = 0;
  #peakCallDepth = 0;

  reserve(bytes) {
    if (
      !Number.isSafeInteger(bytes) ||
      bytes < 0
    ) {
      throw new JavaResourceError(
        'Invalid Java allocation size'
      );
    }

    if (
      bytes >
      JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES -
        this.#allocatedBytes
    ) {
      throw new JavaResourceError(
        'Java logical allocation budget exceeded'
      );
    }

    this.#allocatedBytes += bytes;

    this.#peakAllocatedBytes = Math.max(
      this.#peakAllocatedBytes,
      this.#allocatedBytes
    );
  }

  reserveArray(length, elementBytes = 32) {
    if (!Number.isSafeInteger(length)) {
      throw new JavaResourceError(
        'Array length must be an integer'
      );
    }

    if (length < 0) {
      throw new JavaResourceError(
        'NegativeArraySizeException'
      );
    }

    if (
      length >
      JAVA_RESOURCE_LIMITS.MAX_ARRAY_ELEMENTS
    ) {
      throw new JavaResourceError(
        'Java array element limit exceeded'
      );
    }

    if (
      !Number.isSafeInteger(elementBytes) ||
      elementBytes < 1 ||
      elementBytes > 256
    ) {
      throw new JavaResourceError(
        'Invalid array element accounting size'
      );
    }

    this.reserve(64 + length * elementBytes);
  }

  reserveString(length) {
    if (
      !Number.isSafeInteger(length) ||
      length < 0 ||
      length > JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH
    ) {
      throw new JavaResourceError(
        'Java string length limit exceeded'
      );
    }

    this.reserve(64 + length * 2);
  }

  enterCall() {
    if (
      this.#callDepth >=
      JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH
    ) {
      throw new JavaResourceError(
        'Java recursion depth limit exceeded'
      );
    }

    this.#callDepth++;

    this.#peakCallDepth = Math.max(
      this.#peakCallDepth,
      this.#callDepth
    );
  }

  leaveCall() {
    if (this.#callDepth <= 0) {
      throw new JavaResourceError(
        'Invalid Java call-stack state'
      );
    }

    this.#callDepth--;
  }

  snapshot() {
    return Object.freeze({
      allocatedBytes: this.#allocatedBytes,
      peakAllocatedBytes: this.#peakAllocatedBytes,
      allocationLimitBytes:
        JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES,
      callDepth: this.#callDepth,
      peakCallDepth: this.#peakCallDepth,
    });
  }
}