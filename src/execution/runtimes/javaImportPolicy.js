/**
 * Exact TeaVM WasmGC host import allowlist backed by reviewed local I/O handlers
 * and TeaVM's minimal runtime bootstrap surface.
 * Rejects teavmFile, teavmAsync, teavmJso.global/apply/setProperty, and arbitrary
 * dynamic Function creation.
 */
export const JAVA_ALLOWED_IMPORTS = Object.freeze({
  env: Object.freeze({
    memory: 'memory',
  }),
  teavmConsole: Object.freeze({
    readStdin: 'function',
    putcharStdout: 'function',
    putcharStderr: 'function',
  }),
  teavmMemory: Object.freeze({
    notifyHeapResized: 'function',
    heapOffset: 'global',
    maxSize: 'global',
  }),
  teavm: Object.freeze({
    takeStackTrace: 'function',
    decorateException: 'function',
    createWeakRef: 'function',
    deref: 'function',
    createStringWeakRef: 'function',
    stringDeref: 'function',
  }),
  teavmDate: Object.freeze({
    currentTimeMillis: 'function',
    dateToString: 'function',
    getYear: 'function',
    setYear: 'function',
    getMonth: 'function',
    setMonth: 'function',
    getDate: 'function',
    setDate: 'function',
    create: 'function',
    createFromUTC: 'function',
  }),
  teavmJso: Object.freeze({
    createFunction1: 'function',
    callFunction1: 'function',
    createClass: 'function',
    getProperty: 'function',
    defineFunction: 'function',
    defineStaticMethod: 'function',
    unwrapInt: 'function',
    wrapInt: 'function',
    isPrimitive: 'function',
    wrapObject: 'function',
    javaObjectToJS: 'function',
    unwrapJavaObject: 'function',
    isUndefined: 'function',
    stringBuiltinsSupported: 'function',
  }),
});

/** Safe replacement for teavmJso.createFunction1 that avoids dynamic Function evaluation. */
export function createSafeTeaVMFunction1(paramName, body) {
  if (paramName === 'str' && body === 'return str;') {
    return (str) => str;
  }
  if (paramName === 'callback' && body === "{if(typeof callback==='function'){callback();}}") {
    return (callback) => {
      if (typeof callback === 'function') {
        callback();
      }
    };
  }
  throw new Error('Blocked unapproved teavmJso.createFunction1 body.');
}

/** Rejects Java source files that attempt to use TeaVM JS interop (org.teavm.jso). */
export function validateJavaSourcePolicy(sourceFiles = []) {
  for (const file of sourceFiles) {
    const content = String(file?.content || '');
    if (/\borg\.teavm\.jso\b/.test(content) || /@(?:JSBody|JSMethod|JSProperty|JSFunctor|JSIndexer)\b/.test(content)) {
      throw new Error(`Disallowed TeaVM JS interop (org.teavm.jso) in ${file?.name || 'Java source'}.`);
    }
  }
  return true;
}

/** Reject host imports outside the narrowly reviewed TeaVM built-in surface. */
export function validateJavaModuleImportPolicy(descriptors, importsObject) {
  if (!Array.isArray(descriptors)) throw new Error('Java module import descriptors are unavailable.');
  for (const descriptor of descriptors) {
    const allowedModule = JAVA_ALLOWED_IMPORTS[descriptor.module];
    const expectedKind = allowedModule?.[descriptor.name];
    if (!expectedKind || descriptor.kind !== expectedKind) {
      throw new Error(`Java module import is not allowed: ${descriptor.module}.${descriptor.name} (${descriptor.kind}).`);
    }
    if (importsObject) {
      const provided = importsObject[descriptor.module]?.[descriptor.name];
      if (expectedKind === 'function' && typeof provided !== 'function') {
        throw new Error(`Java runtime did not provide approved import ${descriptor.module}.${descriptor.name}.`);
      }
      if (expectedKind === 'memory' && !(provided instanceof WebAssembly.Memory)) {
        throw new Error(`Java runtime did not provide approved memory ${descriptor.module}.${descriptor.name}.`);
      }
      if (expectedKind === 'global' && typeof provided === 'undefined') {
        throw new Error(`Java runtime did not provide approved global ${descriptor.module}.${descriptor.name}.`);
      }
    }
  }
  return true;
}
