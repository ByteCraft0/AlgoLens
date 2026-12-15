/**
 * @file javaSandboxHost.js
 * Opaque-origin sandboxed iframe + disposable module Blob Worker host for
 * @live-codes/java-wasm (OpenJDK javac + TeaVM WasmGC).
 *
 * Isolates TeaVM's compiler/runtime (which uses `new Function` during bootstrap
 * and allocates WasmGC objects on the browser's GC heap) inside a
 * `sandbox="allow-scripts"` iframe with `connect-src 'none'` CSP so it has
 * zero access to the application origin, cookies, storage, or network.
 */

import { JAVA_ALLOWED_IMPORTS } from './javaImportPolicy.js';
import { RUNTIME_MANIFEST } from './runtimeManifest.js';
import { computeSha256Hex, verifyAssetIntegrity } from './runtimeIntegrity.js';

const JAVA_RUNTIME_ASSET = RUNTIME_MANIFEST['java-teavm']?.assets?.find(
  (asset) => asset.key === 'java/compiler.wasm-runtime.js'
);
const JAVA_TRANSFORMED_RUNTIME_SHA256 = JAVA_RUNTIME_ASSET?.transformedSha256 || '';

/**
 * Verifies original TeaVM runtime bytes, transforms the single ESM export line to a classic
 * global assignment, and pins the transformed bytes against the independently verified SHA-256.
 */
export async function transformVerifiedTeaVMRuntime(bytes, asset = JAVA_RUNTIME_ASSET) {
  if (!/^[a-f0-9]{64}$/.test(String(asset?.transformedSha256 || ''))) {
    throw new Error('No independent transformed TeaVM runtime SHA-256 digest is pinned.');
  }
  const source = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const originalCheck = await verifyAssetIntegrity(source, asset.sha256, asset.bytes);
  if (!originalCheck.ok) {
    throw new Error(`Refusing to transform unverified TeaVM runtime: ${originalCheck.reason}`);
  }
  const runtimeText = new TextDecoder('utf-8', { fatal: true }).decode(source);
  const classicRuntimeText = runtimeText.replace(
    /export\{x as defaults,t as load,e as wrapImport\};\s*$/,
    'globalThis.__algolensTeaVMRuntime={defaults:x,load:t,wrapImport:e};'
  );
  if (classicRuntimeText === runtimeText) {
    throw new Error('Unexpected compiler.wasm-runtime.js export signature.');
  }
  const transformedBytes = new TextEncoder().encode(classicRuntimeText);
  const transformedSha256 = await computeSha256Hex(transformedBytes);
  if (transformedSha256 !== asset.transformedSha256) {
    throw new Error('Transformed TeaVM runtime failed its independently pinned SHA-256 check.');
  }
  return {
    originalSha256: originalCheck.actualSha256,
    transformedSha256,
    bytes: transformedBytes,
  };
}

function createChannelId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `java-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function buildJavaWorkerSource(channelId) {
  if (!/^[a-f0-9]{64}$/.test(JAVA_TRANSFORMED_RUNTIME_SHA256)) {
    throw new Error('Missing pinned transformed TeaVM runtime SHA-256 digest.');
  }
  return `
'use strict';
const CHANNEL_ID = ${JSON.stringify(channelId)};
const VERIFIED_JAVA_BASE = 'https://algolens-verified.invalid/java-teavm/';
const EXPECTED_TRANSFORMED_RUNTIME_SHA256 = ${JSON.stringify(JAVA_TRANSFORMED_RUNTIME_SHA256)};
const JAVA_ALLOWED_IMPORTS = ${JSON.stringify(JAVA_ALLOWED_IMPORTS)};

function createSafeTeaVMFunction1(paramName, body) {
  if (paramName === 'str' && body === 'return str;') {
    return (str) => str;
  }
  if (paramName === 'callback' && body === "{if(typeof callback==='function'){callback();}}") {
    return (callback) => {
      if (typeof callback === 'function') callback();
    };
  }
  throw new Error('Blocked unapproved teavmJso.createFunction1 body.');
}

function validateJavaSourcePolicy(sourceFiles) {
  for (const file of sourceFiles || []) {
    const content = String((file && file.content) || '');
    if (/\\borg\\.teavm\\.jso\\b/.test(content) || /@(?:JSBody|JSMethod|JSProperty|JSFunctor|JSIndexer)\\b/.test(content)) {
      throw new Error('Disallowed TeaVM JS interop (org.teavm.jso) in ' + ((file && file.name) || 'Java source') + '.');
    }
  }
}

function validateJavaModuleImportPolicy(descriptors, importsObject) {
  if (!Array.isArray(descriptors)) throw new Error('Java module import descriptors are unavailable.');
  for (const descriptor of descriptors) {
    const allowedModule = JAVA_ALLOWED_IMPORTS[descriptor.module];
    const expectedKind = allowedModule && allowedModule[descriptor.name];
    if (!expectedKind || descriptor.kind !== expectedKind) {
      throw new Error('Java module import is not allowed: ' + descriptor.module + '.' + descriptor.name + ' (' + descriptor.kind + ').');
    }
    if (importsObject) {
      const provided = importsObject[descriptor.module] && importsObject[descriptor.module][descriptor.name];
      if (expectedKind === 'function' && typeof provided !== 'function') {
        throw new Error('Java runtime did not provide approved import ' + descriptor.module + '.' + descriptor.name + '.');
      }
      if (expectedKind === 'memory' && !(provided instanceof WebAssembly.Memory)) {
        throw new Error('Java runtime did not provide approved memory ' + descriptor.module + '.' + descriptor.name + '.');
      }
      if (expectedKind === 'global' && typeof provided === 'undefined') {
        throw new Error('Java runtime did not provide approved global ' + descriptor.module + '.' + descriptor.name + '.');
      }
    }
  }
}

function extractFetchUrl(input) {
  if (typeof input === 'string') return input;
  if (typeof URL !== 'undefined' && input instanceof URL) return input.href;
  return (input && input.url) || '';
}

let verifiedAssetMap = null;
function installFetchLockdown(assetMap) {
  verifiedAssetMap = assetMap;
  self.fetch = async (input) => {
    const rawUrl = extractFetchUrl(input);
    const filename = (rawUrl.split('/').pop() || '').split('?')[0];
    const isAllowedOrigin = rawUrl.startsWith(VERIFIED_JAVA_BASE) || (!rawUrl.includes('://') && verifiedAssetMap && verifiedAssetMap.has(filename));
    if (isAllowedOrigin && verifiedAssetMap && verifiedAssetMap.has(filename)) {
      const bytes = verifiedAssetMap.get(filename);
      const contentType = filename.endsWith('.wasm')
        ? 'application/wasm'
        : filename.endsWith('.js')
          ? 'application/javascript'
          : 'application/octet-stream';
      return new Response(bytes, { status: 200, headers: { 'Content-Type': contentType } });
    }
    throw new Error('Blocked unverified network request inside Java sandbox: ' + rawUrl);
  };
  try {
    self.XMLHttpRequest = function () { throw new Error('XMLHttpRequest is disabled in Java sandbox.'); };
    self.WebSocket = function () { throw new Error('WebSocket is disabled in Java sandbox.'); };
    self.EventSource = function () { throw new Error('EventSource is disabled in Java sandbox.'); };
  } catch (_) {}
}

let compilerInstance = null;
let teavmRuntimeMod = null;
let diagnosticsBuffer = [];

async function ensureJavaCompiler(assets) {
  if (compilerInstance && teavmRuntimeMod) {
    return { compiler: compilerInstance, runtime: teavmRuntimeMod };
  }
  const assetMap = new Map();
  for (const [relativePath, bytes] of Object.entries(assets || {})) {
    const filename = relativePath.split('/').pop();
    assetMap.set(filename, bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  }
  installFetchLockdown(assetMap);

  let transformedBytes = assetMap.get('compiler.wasm-runtime.classic.js') || null;
  if (!transformedBytes) {
    const runtimeJsBytes = assetMap.get('compiler.wasm-runtime.js');
    if (!runtimeJsBytes) throw new Error('Missing verified compiler.wasm-runtime.js asset.');

    const runtimeText = new TextDecoder('utf-8', { fatal: true }).decode(runtimeJsBytes);
    const classicRuntimeText = runtimeText.replace(
      /export\\{x as defaults,t as load,e as wrapImport\\};\\s*$/,
      'globalThis.__algolensTeaVMRuntime={defaults:x,load:t,wrapImport:e};'
    );
    if (classicRuntimeText === runtimeText) {
      throw new Error('Unexpected compiler.wasm-runtime.js export signature.');
    }
    transformedBytes = new TextEncoder().encode(classicRuntimeText);
  }
  if (globalThis.crypto && globalThis.crypto.subtle && typeof globalThis.crypto.subtle.digest === 'function') {
    const digestBuf = await globalThis.crypto.subtle.digest('SHA-256', transformedBytes);
    const actualTransformedSha256 = Array.from(new Uint8Array(digestBuf), (b) => b.toString(16).padStart(2, '0')).join('');
    if (actualTransformedSha256 !== EXPECTED_TRANSFORMED_RUNTIME_SHA256) {
      throw new Error('Transformed TeaVM runtime failed its independently pinned SHA-256 check.');
    }
  }
  const blobUrl = URL.createObjectURL(new Blob([transformedBytes], { type: 'application/javascript' }));
  try {
    self.importScripts(blobUrl);
    teavmRuntimeMod = globalThis.__algolensTeaVMRuntime;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
  if (!teavmRuntimeMod || typeof teavmRuntimeMod.load !== 'function') {
    throw new Error('Failed to initialize TeaVM runtime module.');
  }

  const compilerWasm = assetMap.get('compiler.wasm');
  const compileSdk = assetMap.get('compile-classlib-teavm.bin');
  const runtimeSdk = assetMap.get('runtime-classlib-teavm.bin');
  if (!compilerWasm || !compileSdk || !runtimeSdk) {
    throw new Error('Missing verified Java compiler/classlib assets.');
  }

  const loaded = await teavmRuntimeMod.load(compilerWasm, { nodejs: false });
  compilerInstance = loaded.exports.createCompiler();
  compilerInstance.setSdk(new Int8Array(compileSdk.buffer, compileSdk.byteOffset, compileSdk.byteLength));
  compilerInstance.setTeaVMClasslib(new Int8Array(runtimeSdk.buffer, runtimeSdk.byteOffset, runtimeSdk.byteLength));
  compilerInstance.onDiagnostic((diag) => {
    const read = (prop) => {
      try {
        const val = diag[prop];
        return typeof val === 'string' || typeof val === 'number' ? val : val == null ? null : String(val);
      } catch (_) {
        return null;
      }
    };
    if (diagnosticsBuffer.length < 100) {
      diagnosticsBuffer.push({
        severity: read('severity') === 'warning' ? 'warning' : 'error',
        file: String(read('fileName') || 'Main.java').slice(0, 128),
        line: Number(read('lineNumber')) || 1,
        column: 1,
        message: String(read('message') || 'Java compilation diagnostic').slice(0, 2000),
      });
    }
  });

  return { compiler: compilerInstance, runtime: teavmRuntimeMod };
}

self.onmessage = async (event) => {
  const payload = event.data || {};
  if (payload.channelId !== CHANNEL_ID || payload.type !== 'run') return;
  const {
    requestId,
    source = '',
    sourceFiles = [],
    entryFile = 'Main.java',
    mainClass = 'Main',
    stdin = '',
    maxOutputChars = 16384,
    execTimeoutMs = 5000,
    assets,
  } = payload;
  if (typeof requestId !== 'string' || !/^[-\\w]{1,128}$/.test(requestId)) return;

  const tCompileStart = performance.now();
  try {
    if (typeof source !== 'string' || typeof entryFile !== 'string' || typeof stdin !== 'string' ||
        !Array.isArray(sourceFiles) || sourceFiles.length > 10 || source.length > 16000 || stdin.length > 4096 ||
        !Number.isSafeInteger(maxOutputChars) || maxOutputChars < 1 || maxOutputChars > 16384 ||
        !Number.isSafeInteger(execTimeoutMs) || execTimeoutMs < 1 || execTimeoutMs > 5000) {
      throw new Error('Invalid or oversized Java runtime request.');
    }
    const totalSourceBytes = sourceFiles.reduce((sum, file) => {
      if (!file || typeof file.name !== 'string' || typeof file.content !== 'string' ||
          !/^[A-Za-z0-9._-]{1,64}$/.test(file.name) || file.name.startsWith('.') || file.name.includes('..') ||
          file.content.length > 16000) {
        throw new Error('Invalid Java source file.');
      }
      return sum + new TextEncoder().encode(file.content).byteLength;
    }, 0);
    if (totalSourceBytes > 64000) throw new Error('Java project exceeds the 64000 byte source limit.');

    const sourceList = sourceFiles.concat([{ name: entryFile, content: source }]);
    validateJavaSourcePolicy(sourceList);

    const { compiler, runtime } = await ensureJavaCompiler(assets);
    compiler.clearSourceFiles();
    const addedNames = new Set();
    for (const file of sourceFiles) {
      const name = String((file && file.name) || '').trim();
      if (!name || name.includes('..') || name.includes('/') || name.includes('\\\\')) continue;
      if (name.toLowerCase().endsWith('.java')) {
        compiler.addSourceFile(name, String((file && file.content) || ''));
        addedNames.add(name);
      }
    }
    if (!addedNames.has(entryFile)) {
      compiler.addSourceFile(entryFile, String(source));
    }
    diagnosticsBuffer = [];

    const compileOk = compiler.compile();
    const compileMs = Math.round(performance.now() - tCompileStart);
    if (!compileOk) {
      const errLines = diagnosticsBuffer.filter((d) => d.severity === 'error').map((d) => d.file + ':' + d.line + ': ' + d.message);
      self.postMessage({
        __algolensJava: true,
        channelId: CHANNEL_ID,
        type: 'java-result',
        requestId,
        ok: false,
        stage: 'compile',
        stdout: '',
        stderr: errLines.join('\\n') || 'Java compilation failed.',
        diagnostics: diagnosticsBuffer.slice(),
        compileDurationMs: compileMs,
        executionDurationMs: 0,
        exitCode: 1,
        error: errLines[0] || 'Java compilation failed.',
      });
      return;
    }

    const tGenStart = performance.now();
    const genOk = compiler.generateWebAssembly({ outputName: 'app', mainClass, optimizationLevel: 'SIMPLE' });
    const genMs = Math.round(performance.now() - tGenStart);
    const totalCompileMs = compileMs + genMs;

    if (!genOk) {
      const errLines = diagnosticsBuffer.filter((d) => d.severity === 'error').map((d) => d.file + ':' + d.line + ': ' + d.message);
      self.postMessage({
        __algolensJava: true,
        channelId: CHANNEL_ID,
        type: 'java-result',
        requestId,
        ok: false,
        stage: 'compile',
        stdout: '',
        stderr: errLines.join('\\n') || 'WebAssembly generation failed.',
        diagnostics: diagnosticsBuffer.slice(),
        compileDurationMs: totalCompileMs,
        executionDurationMs: 0,
        exitCode: 1,
        error: errLines[0] || 'WebAssembly generation failed.',
      });
      return;
    }

    const generatedWasm = compiler.getWebAssemblyOutputFile('app.wasm');
    if (!generatedWasm) {
      self.postMessage({
        __algolensJava: true,
        channelId: CHANNEL_ID,
        type: 'java-result',
        requestId,
        ok: false,
        stage: 'compile',
        stdout: '',
        stderr: 'Compiler produced no WebAssembly output.',
        diagnostics: diagnosticsBuffer.slice(),
        compileDurationMs: totalCompileMs,
        executionDurationMs: 0,
        exitCode: 1,
        error: 'Compiler produced no WebAssembly output.',
      });
      return;
    }

    const compiledModule = await WebAssembly.compile(generatedWasm, { builtins: ['js-string'] });
    validateJavaModuleImportPolicy(WebAssembly.Module.imports(compiledModule));

    const stdinBytes = new TextEncoder().encode(String(stdin || ''));
    let stdinOffset = 0;
    let stdoutText = '';
    let stderrText = '';
    const appendLimited = (current, ch) => (current.length >= maxOutputChars ? current : current + ch);

    const program = await runtime.load(generatedWasm, {
      nodejs: false,
      noAutoImports: true,
      memory: { maxSize: 64 * 1024 * 1024 },
      stackDeobfuscator: {
        enabled: true,
        infoLocation: 'embedded',
        path: VERIFIED_JAVA_BASE + 'compiler.wasm-deobfuscator.wasm',
      },
      installImports(importsObj) {
        if (importsObj.teavmJso) {
          importsObj.teavmJso.createFunction1 = createSafeTeaVMFunction1;
          delete importsObj.teavmJso.global;
          delete importsObj.teavmJso.apply;
          delete importsObj.teavmJso.setProperty;
          delete importsObj.teavmJso.setPropertyPure;
        }
        validateJavaModuleImportPolicy(WebAssembly.Module.imports(compiledModule), importsObj);
        const consoleObj = (importsObj.teavmConsole = importsObj.teavmConsole || {});
        consoleObj.readStdin = () => (stdinOffset < stdinBytes.length ? stdinBytes[stdinOffset++] : -1);
        consoleObj.putcharStdout = (ch) => { stdoutText = appendLimited(stdoutText, String.fromCharCode(ch & 0xffff)); };
        consoleObj.putcharStderr = (ch) => { stderrText = appendLimited(stderrText, String.fromCharCode(ch & 0xffff)); };
      },
    });

    if (!program.exports || typeof program.exports.main !== 'function') {
      throw new Error('Entry point main(String[] args) not found in class ' + mainClass + '.');
    }

    const tRunStart = performance.now();
    let done = false;
    let runtimeErr = null;
    const isStopped = () =>
      typeof (program.instance && program.instance.exports && program.instance.exports.teavm_stopped) === 'function'
        ? Boolean(program.instance.exports.teavm_stopped())
        : false;

    try {
      for (program.exports.main([], () => { done = true; }); !done && !isStopped(); ) {
        if (performance.now() - tRunStart > execTimeoutMs) {
          throw new Error('Java execution timed out after ' + execTimeoutMs + ' ms.');
        }
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch (err) {
      runtimeErr = err instanceof Error ? err.message : String(err);
    }

    const runMs = Math.round(performance.now() - tRunStart);
    const fullStderr = runtimeErr ? (stderrText ? stderrText + '\\n' + runtimeErr : runtimeErr) : stderrText;

    self.postMessage({
      __algolensJava: true,
      channelId: CHANNEL_ID,
      type: 'java-result',
      requestId,
      ok: runtimeErr === null,
      stage: runtimeErr === null ? 'completed' : 'runtime',
      stdout: stdoutText,
      stderr: fullStderr,
      diagnostics: diagnosticsBuffer.slice(),
      compileDurationMs: totalCompileMs,
      executionDurationMs: runMs,
      exitCode: runtimeErr === null ? 0 : 1,
      error: runtimeErr,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Java runtime error.';
    self.postMessage({
      __algolensJava: true,
      channelId: CHANNEL_ID,
      type: 'java-result',
      requestId,
      ok: false,
      stage: 'runtime',
      stdout: '',
      stderr: msg,
      diagnostics: diagnosticsBuffer.slice(),
      compileDurationMs: Math.round(performance.now() - tCompileStart),
      executionDurationMs: 0,
      exitCode: 1,
      error: msg,
    });
  }
};
`;
}

export function buildJavaSandboxSrcdoc(channelId) {
  const workerSource = buildJavaWorkerSource(channelId);
  const csp = [
    "default-src 'none'",
    "script-src 'unsafe-inline' blob: 'wasm-unsafe-eval' 'unsafe-eval'",
    'worker-src blob:',
    "connect-src 'none'",
    "style-src 'none'",
    "img-src 'none'",
    "font-src 'none'",
    "object-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');

  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"></head><body><script>
'use strict';
(function() {
  var CHANNEL_ID = ${JSON.stringify(channelId)};
  var WORKER_CODE = ${JSON.stringify(workerSource)};
  var worker = null;

  function sendParent(msg) {
    window.parent.postMessage(Object.assign({ __algolensJava: true, channelId: CHANNEL_ID }, msg), '*');
  }

  window.addEventListener('message', function(event) {
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.__algolensJava !== true || data.channelId !== CHANNEL_ID) return;
    if (data.type === 'terminate') {
      if (worker) {
        try { worker.terminate(); } catch (_) {}
        worker = null;
      }
      return;
    }
    if (data.type === 'run') {
      if (!worker) {
        var blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
        var url = URL.createObjectURL(blob);
        var urlRevoked = false;
        function revokeWorkerUrl() {
          if (!urlRevoked) {
            urlRevoked = true;
            try { URL.revokeObjectURL(url); } catch (_) {}
          }
        }
        worker = new Worker(url);
        worker.onmessage = function(wev) {
          revokeWorkerUrl();
          sendParent(wev.data);
        };
        worker.onerror = function(werr) {
          revokeWorkerUrl();
          sendParent({ type: 'java-error', error: (werr && werr.message) || 'Java worker crashed.' });
        };
      }
      worker.postMessage(data);
    }
  });

  window.addEventListener('pagehide', function() {
    if (worker) {
      try { worker.terminate(); } catch (_) {}
      worker = null;
    }
  });

  sendParent({ type: 'iframe-booted' });
})();
</script></body></html>`;
}

function shouldUseIsolatedJavaDocument() {
  return (
    typeof window !== 'undefined' &&
    /^https?:$/i.test(window.location?.protocol || '') &&
    typeof navigator !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '')
  );
}

function resolveJavaSandboxUrl(channelId) {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? String(import.meta.env.BASE_URL)
      : '/';
  const normalizedBase = rawBase === './' ? '/' : rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}sandboxes/java-sandbox.html#${encodeURIComponent(channelId)}`;
}

/**
 * Creates a Worker-compatible handle backed by an opaque-origin `sandbox="allow-scripts"`
 * iframe and disposable module Blob Worker.
 */
export function createJavaSandboxWorker() {
  const manifest = RUNTIME_MANIFEST['java-teavm'];
  if (!manifest.executionEnabled) throw new Error(manifest.disabledReason);
  const channelId = createChannelId();
  const listeners = { message: new Set(), error: new Set() };
  let booted = false;
  let pendingMessages = [];
  let terminated = false;
  const useExternalSandboxDoc = shouldUseIsolatedJavaDocument();
  let workerCodeSent = !useExternalSandboxDoc;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('data-testid', 'java-sandbox-iframe');
  iframe.setAttribute('sandbox', 'allow-scripts');
  iframe.style.display = 'none';
  iframe.setAttribute('aria-hidden', 'true');
  if (useExternalSandboxDoc) {
    iframe.src = resolveJavaSandboxUrl(channelId);
  } else {
    iframe.srcdoc = buildJavaSandboxSrcdoc(channelId);
  }

  const onWindowMessage = (event) => {
    if (terminated || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (!data || data.__algolensJava !== true || data.channelId !== channelId) return;

    if (data.type === 'iframe-booted') {
      booted = true;
      const queued = pendingMessages;
      pendingMessages = [];
      for (const msg of queued) {
        iframe.contentWindow?.postMessage(msg, '*');
      }
      return;
    }

    if (data.type === 'java-error') {
      for (const fn of listeners.error) fn({ message: data.error });
      return;
    }

    if (data.type === 'java-result') {
      for (const fn of listeners.message) fn({ data });
    }
  };

  window.addEventListener('message', onWindowMessage);
  document.body.appendChild(iframe);

  return {
    postMessage(msg) {
      if (terminated) return;
      const envelope = { ...msg, __algolensJava: true, channelId };
      if (!workerCodeSent && msg?.type === 'run') {
        envelope.workerCode = buildJavaWorkerSource(channelId);
        workerCodeSent = true;
      }
      if (!booted || !iframe.contentWindow) {
        pendingMessages.push(envelope);
      } else {
        iframe.contentWindow.postMessage(envelope, '*');
      }
    },
    addEventListener(type, fn) {
      listeners[type]?.add(fn);
    },
    removeEventListener(type, fn) {
      listeners[type]?.delete(fn);
    },
    terminate() {
      if (terminated) return;
      terminated = true;
      pendingMessages = [];
      window.removeEventListener('message', onWindowMessage);
      try {
        iframe.contentWindow?.postMessage({ __algolensJava: true, channelId, type: 'terminate' }, '*');
      } catch {
        // Ignore postMessage errors during teardown
      }
      try {
        iframe.remove();
      } catch {
        // Ignore DOM removal errors
      }
    },
  };
}
