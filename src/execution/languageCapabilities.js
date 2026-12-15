/**
 * @file languageCapabilities.js
 * Browser-native runtime capability registry for P07.6.
 * Reflects actual local installation, browser support, and readiness for all 5 languages.
 */

import { RUNTIME_MANIFEST } from './runtimes/runtimeManifest.js';
import { JAVA_INTERPRETER_LIMITS } from './java/javaInterpreter.js';
import { JAVA_RESOURCE_LIMITS } from './java/javaResourceBudget.js';
import { SUPPORTED_STDLIB_CLASSES } from './java/javaStdLib.js';
import {
  hasKnownLanguageExtension,
  inferLanguageFromFilename,
  isHeaderFilename,
} from '../codestudio/projectStorage.js';

export const JAVA_EDUCATIONAL_CAPABILITIES = Object.freeze({
  runtimeName: 'AlgoLens Educational Java Runtime',
  description:
    'An educational Java interpreter designed for learning, data structures and algorithm practice. Programs execute locally in your browser using a controlled Java subset.',
  supportedFeatures: Object.freeze([
    'All 8 primitive types (byte, short, int, long, float, double, boolean, char) with Java overflow, widening, narrowing casts, shifts, and bitwise operators',
    'Control flow: if/else, while, do-while, for, enhanced for-each, switch, break, continue, return, try/catch/finally, throw',
    'User-defined classes, fields, static fields, constructors, inheritance (extends/super), method overloading, recursion, and nested static classes',
    'Fixed-length & multidimensional arrays, array initializers, and String concatenation/methods',
    `Allowlisted DSA APIs: ${SUPPORTED_STDLIB_CLASSES.join(', ')}`,
  ]),
  limitations: Object.freeze([
    'This is not a complete JVM or OpenJDK environment; some standard Java programs require a conventional local JDK.',
    'Only the implemented Java syntax and allowlisted java.util/java.lang APIs are supported.',
    'External packages and Maven/Gradle dependencies are unavailable.',
    'Networking, filesystem access, JNI, reflection, dynamic class loading, and multithreading are unavailable.',
    'Unsupported language constructs (such as lambdas, streams, or arbitrary imports) produce explicit compile-time diagnostics.',
    'Source, execution, output, and logical memory limits apply; logical memory accounting is not a physical browser-process RAM guarantee.',
  ]),
  resourceLimits: Object.freeze({
    maxSourceBytes: JAVA_INTERPRETER_LIMITS.MAX_FILE_BYTES,
    maxProjectBytes: JAVA_INTERPRETER_LIMITS.MAX_PROJECT_BYTES,
    maxOutputChars: JAVA_INTERPRETER_LIMITS.MAX_OUTPUT_CHARS,
    maxStdinChars: 4096,
    maxOperations: JAVA_INTERPRETER_LIMITS.MAX_INSTRUCTIONS,
    maxAllocationBytes: JAVA_RESOURCE_LIMITS.MAX_ALLOCATION_BYTES,
    maxArrayElements: JAVA_RESOURCE_LIMITS.MAX_ARRAY_ELEMENTS,
    maxStringLength: JAVA_RESOURCE_LIMITS.MAX_STRING_LENGTH,
    maxRecursionDepth: JAVA_RESOURCE_LIMITS.MAX_RECURSION_DEPTH,
    timeoutMs: JAVA_INTERPRETER_LIMITS.TIMEOUT_MS,
    maxConcurrentPerController: 1,
  }),
});

export function getLanguageCapabilities(overrides = {}) {
  const pythonState = overrides.runtimeStates?.['python-pyodide'] || null;
  const pythonStatus =
    pythonState?.status && (!overrides.pythonStatus || overrides.pythonStatus === 'unavailable')
      ? pythonState.status
      : overrides.pythonStatus || pythonState?.status || 'unavailable';
  const pythonReady =
    RUNTIME_MANIFEST['python-pyodide'].executionEnabled !== false &&
    (pythonStatus === 'ready' || pythonStatus === 'idle' || pythonStatus === 'running');
  const pythonUnavailable =
    RUNTIME_MANIFEST['python-pyodide'].executionEnabled === false ||
    pythonStatus === 'unavailable';
  const pythonRequiresInstall =
    RUNTIME_MANIFEST['python-pyodide'].executionEnabled !== false &&
    !pythonReady &&
    !pythonUnavailable;
  const runtimeStates = overrides.runtimeStates || {};

  const clangState = runtimeStates['clang-wasi'] || null;
  const javaManifest = RUNTIME_MANIFEST['educational-java'];
  const javaWorkerAvailable = typeof Worker !== 'undefined' || overrides.javaWorkerAvailable === true;
  const javaReady = javaManifest.executionEnabled !== false && (overrides.javaReady !== undefined ? overrides.javaReady : true);
  const javaUnavailable = javaManifest.executionEnabled === false;

  const clangReady = clangState?.status === 'ready' && RUNTIME_MANIFEST['clang-wasi'].executionEnabled !== false;
  const clangUnavailable = clangState?.status === 'unavailable';

  const clangManifest = RUNTIME_MANIFEST['clang-wasi'];
  const pythonManifest = RUNTIME_MANIFEST['python-pyodide'];

  return {
    'js-subset': {
      id: 'js-subset',
      monacoId: 'javascript',
      name: 'Educational JavaScript',
      standard: 'AST Subset',
      shortLabel: 'Educational JavaScript — Local execution',
      label: 'Educational JavaScript — Local execution',
      editingAvailable: true,
      executable: true,
      executionLocation: 'local',
      runtimeId: 'js-ast',
      runtimeStatus: 'ready',
      runtimeName: 'AlgoLens AST Interpreter',
      runtimeVersion: '1.0 (Isolated Worker)',
      supportsStdin: true,
      supportsMultiFile: false,
      multiFileNote: 'Single-file execution: runs the active file only.',
      supportsSubmission: true,
      supportsDebugger: true,
      supportsTimeTravel: true,
      requiresPrivacyDisclosure: false,
      note: 'Runs locally in an isolated Web Worker AST interpreter with full time-travel debugging.',
      unavailableReason: null,
    },
    python: {
      id: 'python',
      monacoId: 'python',
      name: 'Python',
      standard: 'Python 3.12 (Pyodide 0.27.4)',
      shortLabel: pythonReady
        ? 'Python — Local WebAssembly sandbox'
        : pythonUnavailable
          ? 'Python — Unsupported browser'
          : 'Python — Local execution (install required)',
      label: pythonReady
        ? 'Python — Local WebAssembly sandbox'
        : pythonUnavailable
          ? 'Python — Unsupported browser'
          : 'Python — Local WebAssembly (install runtime in Runtime Manager)',
      editingAvailable: true,
      executable: pythonReady,
      requiresInstall: pythonRequiresInstall,
      executionLocation: 'local',
      runtimeId: 'python-pyodide',
      runtimeStatus: pythonUnavailable ? 'unavailable' : pythonStatus,
      runtimeName: 'Pyodide WebAssembly Sandbox',
      runtimeVersion: overrides.pythonVersion || '3.12 (Pyodide 0.27.4)',
      supportsStdin: true,
      supportsMultiFile: true,
      multiFileNote: 'Multi-file modules: project .py files are mounted in the isolated sandbox working directory.',
      supportsSubmission: pythonReady,
      supportsDebugger: false,
      supportsTimeTravel: false,
      requiresPrivacyDisclosure: false,
      note: pythonReady
        ? 'Runs locally inside an opaque-origin sandboxed iframe (Pyodide WASM) with 128 MiB linear memory cap and network lockdown.'
        : pythonUnavailable
          ? pythonState?.error || pythonManifest.disabledReason || 'Browser lacks required WebAssembly/IndexedDB/sandboxed iframe features.'
          : 'Install the verified Python Pyodide runtime (~13.2 MB, cached offline) to run locally.',
      unavailableReason: pythonReady
        ? null
        : pythonState?.error || pythonManifest.disabledReason || 'Python Pyodide runtime is not installed yet.',
    },
    c: {
      id: 'c',
      monacoId: 'c',
      name: 'C99',
      standard: 'ISO C99',
      shortLabel: clangReady
        ? 'C99 — Local WebAssembly execution'
        : clangUnavailable
          ? 'C99 — Unsupported browser'
          : 'C99 — Local execution (install required)',
      label: clangReady
        ? 'C99 — Local WebAssembly execution'
        : clangUnavailable
          ? 'C99 — Unsupported browser'
          : 'C99 — Local WebAssembly (install compiler in Runtime Manager)',
      editingAvailable: true,
      executable: clangReady,
      requiresInstall: !clangReady && !clangUnavailable,
      executionLocation: 'local',
      runtimeId: 'clang-wasi',
      runtimeStatus: clangState?.status || 'not-installed',
      runtimeName: clangManifest.name,
      runtimeVersion: clangManifest.compilerVersion,
      supportsStdin: true,
      supportsMultiFile: true,
      multiFileNote: 'Multi-file C99 compilation: compiles and links project .c and .h files in the Clang virtual filesystem.',
      supportsSubmission: clangReady,
      supportsDebugger: false,
      supportsTimeTravel: false,
      requiresPrivacyDisclosure: false,
      note: clangReady
        ? 'Compiled locally to WebAssembly via YoWASP Clang (-std=c99 -pedantic-errors) and executed in a restricted WASI host.'
        : clangUnavailable
          ? clangState?.error || 'Browser lacks required WebAssembly/IndexedDB features.'
          : clangManifest.executionEnabled === false
            ? clangManifest.disabledReason
          : 'Install the shared C/C++ Clang WebAssembly toolchain (~100 MB, cached offline) to compile and run locally.',
      unavailableReason: clangReady
        ? null
        : clangState?.error || clangManifest.disabledReason || 'C/C++ WebAssembly compiler is not installed yet.',
    },
    cpp: {
      id: 'cpp',
      monacoId: 'cpp',
      name: 'C++17',
      standard: 'ISO C++17',
      shortLabel: clangReady
        ? 'C++17 — Local WebAssembly execution'
        : clangUnavailable
          ? 'C++17 — Unsupported browser'
          : 'C++17 — Local execution (install required)',
      label: clangReady
        ? 'C++17 — Local WebAssembly execution'
        : clangUnavailable
          ? 'C++17 — Unsupported browser'
          : 'C++17 — Local WebAssembly (install compiler in Runtime Manager)',
      editingAvailable: true,
      executable: clangReady,
      requiresInstall: !clangReady && !clangUnavailable,
      executionLocation: 'local',
      runtimeId: 'clang-wasi',
      runtimeStatus: clangState?.status || 'not-installed',
      runtimeName: clangManifest.name,
      runtimeVersion: clangManifest.compilerVersion,
      supportsStdin: true,
      supportsMultiFile: true,
      multiFileNote: 'Multi-file C++17 compilation: compiles and links project .cpp/.hpp/.h files (with -fno-exceptions).',
      supportsSubmission: clangReady,
      supportsDebugger: false,
      supportsTimeTravel: false,
      requiresPrivacyDisclosure: false,
      note: clangReady
        ? 'Compiled locally to WebAssembly via YoWASP Clang++ (-std=c++17 -fno-exceptions) and executed in a restricted WASI host.'
        : clangUnavailable
          ? clangState?.error || 'Browser lacks required WebAssembly/IndexedDB features.'
          : clangManifest.executionEnabled === false
            ? clangManifest.disabledReason
          : 'Install the shared C/C++ Clang WebAssembly toolchain (~100 MB, cached offline) to compile and run locally.',
      unavailableReason: clangReady
        ? null
        : clangState?.error || clangManifest.disabledReason || 'C/C++ WebAssembly compiler is not installed yet.',
    },
    java: {
      id: 'java',
      monacoId: 'java',
      name: 'Java (Educational)',
      standard: javaManifest.standard,
      shortLabel: javaReady
        ? 'Java — Educational interpreter'
        : 'Java — Editing only',
      label: javaReady
        ? 'Java — AlgoLens Educational Java Runtime (Local)'
        : javaManifest.disabledReason || 'Java — Editing only',
      editingAvailable: true,
      executable: javaReady,
      requiresInstall: false,
      executionLocation: 'local',
      runtimeId: 'educational-java',
      runtimeStatus: javaUnavailable ? 'unavailable' : 'ready',
      runtimeName: javaManifest.name,
      runtimeVersion: javaManifest.runtimeVersion,
      supportsStdin: true,
      supportsMultiFile: true,
      multiFileNote: 'Multi-file educational Java: parses project .java files together with the selected entrypoint class.',
      supportsSubmission: javaReady,
      supportsDebugger: false,
      supportsTimeTravel: false,
      requiresPrivacyDisclosure: false,
      note: 'Runs locally in an isolated Web Worker using the bounded AlgoLens Educational Java interpreter (no external download required).',
      unavailableReason: javaReady ? null : (javaManifest.disabledReason || 'Educational Java runtime unavailable.'),
      workerRequired: javaWorkerAvailable,
    },
  };
}

export function getLanguageCapability(languageId, overrides = {}) {
  const caps = getLanguageCapabilities(overrides);
  return caps[languageId] || caps['js-subset'];
}

/**
 * Inspects Java source for common filename/class mismatch issues to provide helpful diagnostics.
 */
export function diagnoseJavaClassMismatch(source, filename = 'Main.java') {
  const text = String(source || '');
  const expectedClass = String(filename || 'Main.java').replace(/\.java$/i, '');
  const match = text.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
  if (match && match[1] !== expectedClass) {
    return {
      severity: 'warning',
      line: 1,
      column: 1,
      message: `Public class "${match[1]}" should match filename "${filename}" (expected "public class ${expectedClass}" or rename file to "${match[1]}.java").`,
      source: 'algolens-java-diag',
      suggestedFilename: `${match[1]}.java`,
    };
  }
  if (!/public\s+static\s+void\s+main\s*\(/.test(text)) {
    return {
      severity: 'info',
      line: 1,
      column: 1,
      message: 'Java execution requires an entry point: public static void main(String[] args).',
      source: 'algolens-java-diag',
    };
  }
  return null;
}

const LANGUAGE_DISPLAY_NAMES = {
  'js-subset': 'Educational JavaScript',
  python: 'Python',
  c: 'C99',
  cpp: 'C++17',
  java: 'Java 17',
};

/**
 * Checks whether a file's extension is incompatible with standalone execution
 * or conflicts with the currently selected execution language.
 */
export function diagnoseFileLanguageMismatch(filename, selectedLanguageId) {
  if (!filename) return null;
  if (isHeaderFilename(filename)) {
    return {
      severity: 'error',
      line: 1,
      column: 1,
      kind: 'header-file',
      message: `Header file "${filename}" cannot be executed as a standalone program. Select or create a .c or .cpp source file.`,
      source: 'algolens-file-sync',
    };
  }
  if (hasKnownLanguageExtension(filename)) {
    const inferred = inferLanguageFromFilename(filename);
    if (inferred !== selectedLanguageId) {
      const expectedName = LANGUAGE_DISPLAY_NAMES[inferred] || inferred;
      const selectedName = LANGUAGE_DISPLAY_NAMES[selectedLanguageId] || selectedLanguageId;
      return {
        severity: 'error',
        line: 1,
        column: 1,
        kind: 'extension-mismatch',
        expectedLanguageId: inferred,
        message: `File "${filename}" expects ${expectedName}, but ${selectedName} is currently selected. Switch language to ${expectedName} or rename the file.`,
        source: 'algolens-file-sync',
      };
    }
  }
  return null;
}
