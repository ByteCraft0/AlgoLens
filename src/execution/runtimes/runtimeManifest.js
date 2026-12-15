/**
 * @file runtimeManifest.js
 * Pinned, versioned runtime manifest for AlgoLens P07.6 Browser-Native Execution.
 * All external compiler/runtime assets are pinned by exact version, byte size, and SHA-256 hash.
 * C99 and C++17 share the same LLVM/Clang toolchain package (`clang-wasi`) to prevent duplicate downloads.
 */

export const RUNTIME_MANIFEST_VERSION = '1.0.0';

export const YOWASP_CLANG_VERSION = '22.0.0-git20695-13';
export const YOWASP_CLANG_CDN_BASE = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${YOWASP_CLANG_VERSION}/gen/`;

// Public builds stay closed until an owner-approved change to this release policy.
const localJavaEnabled = import.meta.env?.DEV === true &&
  ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname);

export const JAVA_WASM_VERSION = '0.1.0';
export const JAVA_WASM_CDN_BASE = `https://cdn.jsdelivr.net/npm/@live-codes/java-wasm@${JAVA_WASM_VERSION}/dist/`;

export const PYODIDE_VERSION = '0.27.4';
export const PYODIDE_CDN_BASE = `https://cdn.jsdelivr.net/npm/pyodide@${PYODIDE_VERSION}/`;

/**
 * Optional self-hosted runtime base URL override (e.g., GitHub Release assets or local /runtimes/).
 * Defaults to pinned jsDelivr npm CDN URLs when unset.
 * Normalizes trailing slashes, Vite BASE_URL subpaths, and rejects unsafe schemes.
 */
export function resolveRuntimeAssetUrl(runtimeAssetBase, relativePath, options = {}) {
  const rawCustomBase =
    options.customBase !== undefined
      ? options.customBase
      : typeof import.meta !== 'undefined' && import.meta.env?.VITE_RUNTIME_ASSETS_BASE_URL
        ? import.meta.env.VITE_RUNTIME_ASSETS_BASE_URL
        : '';
  const customBase = String(rawCustomBase || '').trim().replace(/\/+$/, '');
  const cleanRel = String(relativePath || '').replace(/^\/+/, '');
  if (!cleanRel) {
    throw new Error('Runtime asset relativePath is required.');
  }

  let base = customBase ? `${customBase}/` : String(runtimeAssetBase || '').trim();
  if (!base) {
    throw new Error('Runtime asset base URL is missing.');
  }
  if (!base.endsWith('/')) {
    base = `${base}/`;
  }

  // Handle relative custom base URLs (e.g. "./runtimes" or "/AlgoLens/runtimes")
  if (customBase && !/^https?:\/\//i.test(base)) {
    if (/^(javascript|data|blob|vbscript):/i.test(base)) {
      throw new Error(`Unsafe runtime asset base URL scheme: ${base}`);
    }
    const viteBase =
      options.baseUrl !== undefined
        ? String(options.baseUrl || '/')
        : typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
          ? String(import.meta.env.BASE_URL)
          : '/';
    const normalizedViteBase = viteBase === './' ? '/' : viteBase.endsWith('/') ? viteBase : `${viteBase}/`;
    const joinedPath = base.startsWith('/')
      ? base
      : `${normalizedViteBase}${base.replace(/^\.\//, '')}`;
    const origin =
      options.origin ||
      (typeof globalThis !== 'undefined' &&
      globalThis.location?.origin &&
      globalThis.location.origin !== 'null'
        ? globalThis.location.origin
        : '');
    return origin ? new URL(`${joinedPath}${cleanRel}`, origin).href : `${joinedPath}${cleanRel}`;
  }

  const resolved = new URL(cleanRel, base);
  if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') {
    throw new Error(`Unsupported runtime asset URL protocol: ${resolved.protocol}`);
  }
  return resolved.href;
}

export const RUNTIME_MANIFEST = Object.freeze({
  'js-ast': Object.freeze({
    id: 'js-ast',
    languageIds: ['js-subset'],
    name: 'AlgoLens AST Interpreter',
    compilerVersion: 'AlgoLens AST 1.0',
    runtimeVersion: '1.0.0 (Isolated Web Worker)',
    standard: 'Educational JavaScript Subset',
    license: 'MIT',
    repository: 'https://github.com/ByteCraft0/AlgoLens',
    bundled: true,
    sharedToolchainId: null,
    totalBytes: 0,
    requiredFeatures: ['webWorker'],
    assets: [],
    limitations: [
      'Educational JavaScript subset with deterministic step tracing; not full ECMAScript.',
    ],
  }),

  'python-pyodide': Object.freeze({
    id: 'python-pyodide',
    languageIds: ['python'],
    name: 'Pyodide WebAssembly Sandbox',
    compilerVersion: `CPython 3.12 (Pyodide ${PYODIDE_VERSION})`,
    runtimeVersion: `Pyodide ${PYODIDE_VERSION}`,
    standard: 'Python 3.12 (stdlib subset)',
    license: 'MPL-2.0 (Pyodide) & PSF-2.0 (CPython)',
    repository: 'https://github.com/pyodide/pyodide',
    bundled: false,
    executionEnabled: true,
    disabledReason: null,
    sharedToolchainId: null,
    cdnBase: PYODIDE_CDN_BASE,
    totalBytes: 13_824_751,
    requiredFeatures: ['webAssembly', 'webWorker', 'indexedDB', 'webCrypto', 'sandboxedIframe'],
    assets: Object.freeze([
      Object.freeze({
        key: 'pyodide/pyodide.asm.js',
        filename: 'pyodide.asm.js',
        relativePath: 'pyodide.asm.js',
        bytes: 1253794,
        sha256: '5a84ad4ad314c2c6d0a165baa6c03339999c87f26cfb74c4de0aaa6f1214f390',
        contentType: 'application/javascript',
      }),
      Object.freeze({
        key: 'pyodide/pyodide.asm.wasm',
        filename: 'pyodide.asm.wasm',
        relativePath: 'pyodide.asm.wasm',
        bytes: 10103262,
        sha256: 'c9d86821130648df7cfda3c463047f44c08cfbeaed5272dc968b8b1db8fd399e',
        contentType: 'application/wasm',
      }),
      Object.freeze({
        key: 'pyodide/python_stdlib.zip',
        filename: 'python_stdlib.zip',
        relativePath: 'python_stdlib.zip',
        bytes: 2358893,
        sha256: 'c09fdf66a95f7bdc52dcbb09d73c599e57ec45eecc24b37e6e407312d9a9ddb1',
        contentType: 'application/zip',
      }),
      Object.freeze({
        key: 'pyodide/pyodide-lock.json',
        filename: 'pyodide-lock.json',
        relativePath: 'pyodide-lock.json',
        bytes: 108802,
        sha256: 'faf73d755b064c490d23b8f15f16dbd4dfdc3c5d1d2b7a8628443bd1b60b05e7',
        contentType: 'application/json',
      }),
    ]),
    limitations: [
      'Includes Python 3.12 standard library only; dynamic PyPI/micropip and loadPackage downloads are disabled.',
      'WASM linear memory is bounded at 128 MiB (2,048 pages, 20 MiB initial); JS-side/browser-process memory outside WASM linear memory has no hard JS ceiling.',
      'Runs inside an opaque-origin sandbox="allow-scripts" iframe with CSP connect-src none and a disposable Blob Worker.',
      'Enforces 5,000 ms execution timeout, 12,000 byte source limit, 64,000 byte project limit, and 16,384 char output limit.',
    ],
  }),

  'clang-wasi': Object.freeze({
    id: 'clang-wasi',
    languageIds: ['c', 'cpp'],
    name: 'YoWASP LLVM/Clang + WASI Toolchain',
    compilerVersion: `Clang/LLVM ${YOWASP_CLANG_VERSION}`,
    runtimeVersion: 'WASI preview1 (Browser WASI Host)',
    standard: 'ISO C99 (-std=c99 -pedantic) & ISO C++17 (-std=c++17 -fno-exceptions)',
    license: 'ISC (YoWASP wrapper) & Apache-2.0 WITH LLVM-exception (LLVM/Clang/libc++) & MIT/BSD (wasi-libc)',
    repository: 'https://github.com/YoWASP/clang',
    bundled: false,
    executionEnabled: true,
    disabledReason: null,
    sharedToolchainId: 'clang-wasi',
    cdnBase: YOWASP_CLANG_CDN_BASE,
    totalBytes: 104_399_981,
    requiredFeatures: ['webAssembly', 'webWorker', 'indexedDB', 'webCrypto'],
    assets: Object.freeze([
      Object.freeze({
        key: 'clang/bundle.js',
        filename: 'bundle.js',
        relativePath: 'bundle.js',
        bytes: 253926,
        sha256: 'd0af4569bff0c5b50fa51916ebec3d8ec1f7e8721adadbcbb43207434e4305eb',
        transformedSha256: '2dea9e6233726c5f2cb62f95c3f0846183f15b79c7ed3deb4cf3a848112e99e9',
        contentType: 'application/javascript',
      }),
      Object.freeze({
        key: 'clang/llvm-resources.tar',
        filename: 'llvm-resources.tar',
        relativePath: 'llvm-resources.tar',
        bytes: 29634560,
        sha256: '3687836b08a7412da059c8ca041610a62fd74ec7b7e04f789f95a7f7ac2a4915',
        contentType: 'application/x-tar',
      }),
      Object.freeze({
        key: 'clang/llvm.core.wasm',
        filename: 'llvm.core.wasm',
        relativePath: 'llvm.core.wasm',
        bytes: 74467624,
        sha256: '543493113384141ee3a5a0007ed1064b9bce7e2db9636d0286c601d7d2c6af60',
        contentType: 'application/wasm',
      }),
      Object.freeze({
        key: 'clang/llvm.core2.wasm',
        filename: 'llvm.core2.wasm',
        relativePath: 'llvm.core2.wasm',
        bytes: 37626,
        sha256: '960c326eb9b5db7aedbc169540421587a2d3f3ff987e93d6ad5b4da43430ffd4',
        contentType: 'application/wasm',
      }),
      Object.freeze({
        key: 'clang/llvm.core3.wasm',
        filename: 'llvm.core3.wasm',
        relativePath: 'llvm.core3.wasm',
        bytes: 5458,
        sha256: '63680c043192abac4700bbda6a78e4c19b139fa086b1e872d1c6915d37a428a8',
        contentType: 'application/wasm',
      }),
      Object.freeze({
        key: 'clang/llvm.core4.wasm',
        filename: 'llvm.core4.wasm',
        relativePath: 'llvm.core4.wasm',
        bytes: 787,
        sha256: 'f544dc9cc46f88a0f22d1b839a4fb0853dce2d6e231d880bd19754c59a5a234d',
        contentType: 'application/wasm',
      }),
    ]),
    limitations: [
      'C++17 compiles with -fno-exceptions because wasi-libc/libc++ targets WASI without C++ exception unwinding.',
      'The 64 MiB limit applies to the aggregate maximum of compiled program linear memories. The compiler worker and browser process have no corresponding hard memory ceiling.',
      'bits/stdc++.h is not part of ISO C++17 / libc++ and is unsupported; include standard headers such as <iostream>, <vector>, <algorithm>.',
      'Single-file compilation only; multi-file linking is not enabled.',
    ],
  }),

  'educational-java': Object.freeze({
    id: 'educational-java',
    languageIds: ['java'],
    name: 'AlgoLens Educational Java Runtime',
    compilerVersion: 'AlgoLens Java AST Interpreter 1.0',
    runtimeVersion: '1.0.0 (Educational Subset)',
    standard: 'Educational Java Subset (Java 17 syntax)',
    license: 'MIT (AlgoLens Built-in Educational Interpreter)',
    repository: 'https://github.com/ByteCraft0/AlgoLens',
    bundled: true,
    executionEnabled: true,
    disabledReason: null,
    sharedToolchainId: null,
    cdnBase: null,
    totalBytes: 0,
    requiredFeatures: ['webWorker'],
    assets: Object.freeze([]),
    limitations: [
      'This is an educational Java interpreter, not a complete JVM or OpenJDK environment.',
      'Only the implemented Java syntax, primitive types, classes, arrays, and allowlisted java.util/java.lang APIs are supported.',
      'External packages, Maven/Gradle dependencies, networking, filesystem access, JNI, reflection, dynamic class loading, and multithreading are unavailable.',
      'Limits apply: 12,000 B/file, 64,000 B project, 500,000 operations, 32 MiB logical allocation budget, 65,536 array elements, 16,384 string/output chars, 256 recursion depth, 5 s timeout.',
      'Logical memory accounting is not a physical browser-process RAM guarantee; some standard Java programs require a conventional local JDK.',
    ],
  }),

  'java-teavm': Object.freeze({
    id: 'java-teavm',
    languageIds: ['java'],
    name: 'OpenJDK javac + TeaVM WasmGC Runtime',
    compilerVersion: `OpenJDK javac (TeaVM WasmGC ${JAVA_WASM_VERSION})`,
    runtimeVersion: `TeaVM WasmGC ${JAVA_WASM_VERSION} (Java 17 compatibility target)`,
    standard: 'Java 17 compatible (--release 17 / TeaVM classlib subset)',
    license: 'Apache-2.0 (TeaVM/wrapper) & GPL-2.0-with-classpath-exception (OpenJDK javac & classlib)',
    repository: 'https://github.com/live-codes/java',
    bundled: false,
    executionEnabled: localJavaEnabled,
    disabledReason: localJavaEnabled ? null : 'Java execution is restricted to local development pending managed-heap risk approval.',
    sharedToolchainId: null,
    cdnBase: JAVA_WASM_CDN_BASE,
    totalBytes: 8_106_424,
    requiredFeatures: ['webAssembly', 'wasmGC', 'webWorker', 'indexedDB', 'webCrypto', 'sandboxedIframe'],
    assets: Object.freeze([
      Object.freeze({
        key: 'java/compiler.wasm',
        filename: 'compiler.wasm',
        relativePath: 'teavm/compiler.wasm',
        bytes: 5459727,
        sha256: 'bad2b9856e263d185d09bb377daa85f25a09598da8b2854111e3db5358dc3dc8',
        contentType: 'application/wasm',
      }),
      Object.freeze({
        key: 'java/compiler.wasm-deobfuscator.wasm',
        filename: 'compiler.wasm-deobfuscator.wasm',
        relativePath: 'teavm/compiler.wasm-deobfuscator.wasm',
        bytes: 40499,
        sha256: 'aaa8c0b6fec394dbbf8a5f900a66824e554c7157cc9e8a402f37a4a7df144c73',
        contentType: 'application/wasm',
      }),
      Object.freeze({
        key: 'java/compiler.wasm-runtime.js',
        filename: 'compiler.wasm-runtime.js',
        relativePath: 'teavm/compiler.wasm-runtime.js',
        bytes: 16781,
        sha256: '4709a64b0b979090bb14999720576d614f13127932109ea3c9638154c04887cc',
        transformedSha256: '69b7d52c5949a6cd7f77536c9f88023c561a902d613a5dba7a7a8692801464df',
        contentType: 'application/javascript',
      }),
      Object.freeze({
        key: 'java/compile-classlib-teavm.bin',
        filename: 'compile-classlib-teavm.bin',
        relativePath: 'teavm/compile-classlib-teavm.bin',
        bytes: 221666,
        sha256: '2148f03d1ff554c8114d434cb826d4c4abad9d898df82f9115daa6ac1be16dba',
        contentType: 'application/octet-stream',
      }),
      Object.freeze({
        key: 'java/runtime-classlib-teavm.bin',
        filename: 'runtime-classlib-teavm.bin',
        relativePath: 'teavm/runtime-classlib-teavm.bin',
        bytes: 2367751,
        sha256: 'f677a5f6a2e9daa94a1438982737e7778777cf23ec93eca303e49aa9dee45a16',
        contentType: 'application/octet-stream',
      }),
    ]),
    limitations: [
      'Requires browser WasmGC & js-string builtins support (Chrome 119+, Edge 119+, Firefox 120+, Safari 18.2+).',
      'The TeaVM memory option bounds linear memory only; it does not bound the WasmGC-managed object heap or browser-process memory.',
      'Uses TeaVM AOT compilation and TeaVM class library subset rather than a full HotSpot JVM (JNI and dynamic classloading are unsupported).',
      'NullPointerException and ArrayIndexOutOfBoundsException trap at the WasmGC boundary rather than unwinding Java try/catch.',
      'Single-file execution requires public class Main in Main.java (or matching entry class).',
    ],
  }),
});

export const LANGUAGE_TO_RUNTIME_ID = Object.freeze({
  'js-subset': 'js-ast',
  python: 'python-pyodide',
  c: 'clang-wasi',
  cpp: 'clang-wasi',
  java: 'educational-java',
});

export function getRuntimeManifestById(runtimeId) {
  return RUNTIME_MANIFEST[runtimeId] || null;
}

export function getRuntimeManifestForLanguage(languageId) {
  const runtimeId = LANGUAGE_TO_RUNTIME_ID[languageId];
  return runtimeId ? RUNTIME_MANIFEST[runtimeId] : null;
}

export function validateRuntimeManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, reason: 'Manifest entry is missing.' };
  }
  if (!manifest.id || !manifest.compilerVersion || !manifest.runtimeVersion) {
    return { valid: false, reason: `Manifest "${manifest.id || 'unknown'}" is missing required metadata.` };
  }
  if (!Array.isArray(manifest.assets)) {
    return { valid: false, reason: `Manifest "${manifest.id}" assets must be an array.` };
  }
  if (manifest.transformedAssetSha256 !== undefined && !/^[a-f0-9]{64}$/.test(String(manifest.transformedAssetSha256 || ''))) {
    return { valid: false, reason: `Manifest "${manifest.id}" has an invalid transformed-asset SHA-256 digest.` };
  }
  for (const asset of manifest.assets) {
    if (!asset.key || !asset.relativePath || typeof asset.bytes !== 'number' || asset.bytes <= 0) {
      return { valid: false, reason: `Asset "${asset?.key || 'unknown'}" has invalid size metadata.` };
    }
    if (!/^[a-f0-9]{64}$/.test(String(asset.sha256 || ''))) {
      return { valid: false, reason: `Asset "${asset.key}" is missing a valid SHA-256 digest.` };
    }
  }
  return { valid: true };
}
