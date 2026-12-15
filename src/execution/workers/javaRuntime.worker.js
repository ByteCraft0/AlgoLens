/**
 * @file javaRuntime.worker.js
 * Isolated Web Worker for browser-native Java compilation & WasmGC execution
 * using verified @live-codes/java-wasm (OpenJDK javac + TeaVM AOT).
 *
 * Security:
 * - Serves only SHA-256 verified assets supplied by RuntimeManager via fetch lockdown.
 * - No IndexedDB file persistence between runs (clean in-memory VFS per execution).
 * - Independently terminable for timeout and cancellation.
 */

const VERIFIED_JAVA_BASE = 'https://algolens-verified.invalid/java-teavm/';
import {
  createSafeTeaVMFunction1,
  validateJavaModuleImportPolicy,
  validateJavaSourcePolicy,
} from '../runtimes/javaImportPolicy.js';

let compilerInstance = null;
let teavmRuntimeMod = null;
let verifiedAssetMap = null;

function extractFetchUrl(input) {
  if (typeof input === 'string') return input;
  if (typeof URL !== 'undefined' && input instanceof URL) return input.href;
  return input?.url || '';
}

function installFetchLockdown(assetMap) {
  verifiedAssetMap = assetMap;
  self.fetch = async (input) => {
    const rawUrl = extractFetchUrl(input);
    const filename = rawUrl.split('/').pop()?.split('?')[0] || '';
    const isAllowedOrigin =
      rawUrl.startsWith(VERIFIED_JAVA_BASE) || (!rawUrl.includes('://') && verifiedAssetMap?.has(filename));
    if (isAllowedOrigin && verifiedAssetMap && verifiedAssetMap.has(filename)) {
      const bytes = verifiedAssetMap.get(filename);
      const contentType = filename.endsWith('.wasm')
        ? 'application/wasm'
        : filename.endsWith('.js')
          ? 'application/javascript'
          : 'application/octet-stream';
      return new Response(bytes, {
        status: 200,
        headers: { 'Content-Type': contentType },
      });
    }
    throw new Error(`Blocked unverified network request inside Java runtime worker: ${rawUrl}`);
  };
  try {
    self.XMLHttpRequest = function () {
      throw new Error('XMLHttpRequest is disabled in AlgoLens Java runtime worker.');
    };
    self.WebSocket = function () {
      throw new Error('WebSocket is disabled in AlgoLens Java runtime worker.');
    };
  } catch {
    // Ignore non-configurable globals
  }
}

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

  const runtimeJsBytes = assetMap.get('compiler.wasm-runtime.js');
  if (!runtimeJsBytes) {
    throw new Error('Missing verified compiler.wasm-runtime.js asset.');
  }

  const blobUrl = URL.createObjectURL(new Blob([runtimeJsBytes], { type: 'application/javascript' }));
  try {
    teavmRuntimeMod = await import(/* @vite-ignore */ blobUrl);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }

  const compilerWasm = assetMap.get('compiler.wasm');
  const compileSdk = assetMap.get('compile-classlib-teavm.bin');
  const runtimeSdk = assetMap.get('runtime-classlib-teavm.bin');
  if (!compilerWasm || !compileSdk || !runtimeSdk) {
    throw new Error('Missing verified Java compiler/classlib assets.');
  }

  const loaded = await teavmRuntimeMod.load(compilerWasm, {
    nodejs: false,
  });
  compilerInstance = loaded.exports.createCompiler();
  compilerInstance.setSdk(new Int8Array(compileSdk.buffer, compileSdk.byteOffset, compileSdk.byteLength));
  compilerInstance.setTeaVMClasslib(
    new Int8Array(runtimeSdk.buffer, runtimeSdk.byteOffset, runtimeSdk.byteLength)
  );
  compilerInstance.onDiagnostic((diag) => {
    const read = (prop) => {
      try {
        const val = diag[prop];
        return typeof val === 'string' || typeof val === 'number' ? val : val == null ? null : String(val);
      } catch {
        return null;
      }
    };
    if (diagnosticsBuffer.length < 100) diagnosticsBuffer.push({
      severity: read('severity') === 'warning' ? 'warning' : 'error',
      file: String(read('fileName') || 'Main.java').slice(0, 128),
      line: Number(read('lineNumber')) || 1,
      column: 1,
      message: String(read('message') || 'Java compilation diagnostic').slice(0, 2000),
    });
  });

  return { compiler: compilerInstance, runtime: teavmRuntimeMod };
}

self.onmessage = async (event) => {
  const {
    type,
    requestId,
    source = '',
    sourceFiles = [],
    entryFile = 'Main.java',
    mainClass = 'Main',
    stdin = '',
    maxOutputChars = 16384,
    execTimeoutMs = 5000,
    assets,
  } = event.data || {};
  if (type !== 'run' || typeof requestId !== 'string' || !/^[-\w]{1,128}$/.test(requestId)) return;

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
          file.content.length > 16000) throw new Error('Invalid Java source file.');
      return sum + new TextEncoder().encode(file.content).byteLength;
    }, 0);
    if (totalSourceBytes > 64000) throw new Error('Java project exceeds the 64000 byte source limit.');

    const sourceList = [...(Array.isArray(sourceFiles) ? sourceFiles : []), { name: entryFile, content: source }];
    validateJavaSourcePolicy(sourceList);

    const { compiler, runtime } = await ensureJavaCompiler(assets);

    compiler.clearSourceFiles();
    const addedNames = new Set();
    if (Array.isArray(sourceFiles) && sourceFiles.length > 0) {
      for (const file of sourceFiles) {
        const name = String(file?.name || '').trim();
        if (!name || name.includes('..') || name.includes('/') || name.includes('\\')) continue;
        if (name.toLowerCase().endsWith('.java')) {
          compiler.addSourceFile(name, String(file?.content ?? ''));
          addedNames.add(name);
        }
      }
    }
    if (!addedNames.has(entryFile)) {
      compiler.addSourceFile(entryFile, String(source));
    }
    diagnosticsBuffer = [];

    const compileOk = compiler.compile();
    const compileMs = Math.round(performance.now() - tCompileStart);

    if (!compileOk) {
      const errLines = diagnosticsBuffer
        .filter((d) => d.severity === 'error')
        .map((d) => `${d.file}:${d.line}: ${d.message}`);
      self.postMessage({
        type: 'java-result',
        requestId,
        ok: false,
        stage: 'compile',
        stdout: '',
        stderr: errLines.join('\n') || 'Java compilation failed.',
        diagnostics: [...diagnosticsBuffer],
        compileDurationMs: compileMs,
        executionDurationMs: 0,
        exitCode: 1,
        error: errLines[0] || 'Java compilation failed.',
      });
      return;
    }

    const tGenStart = performance.now();
    const genOk = compiler.generateWebAssembly({
      outputName: 'app',
      mainClass,
      optimizationLevel: 'SIMPLE',
    });
    const genMs = Math.round(performance.now() - tGenStart);
    const totalCompileMs = compileMs + genMs;

    if (!genOk) {
      const errLines = diagnosticsBuffer
        .filter((d) => d.severity === 'error')
        .map((d) => `${d.file}:${d.line}: ${d.message}`);
      self.postMessage({
        type: 'java-result',
        requestId,
        ok: false,
        stage: 'compile',
        stdout: '',
        stderr: errLines.join('\n') || 'WebAssembly generation failed.',
        diagnostics: [...diagnosticsBuffer],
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
        type: 'java-result',
        requestId,
        ok: false,
        stage: 'compile',
        stdout: '',
        stderr: 'Compiler produced no WebAssembly output.',
        diagnostics: [...diagnosticsBuffer],
        compileDurationMs: totalCompileMs,
        executionDurationMs: 0,
        exitCode: 1,
        error: 'Compiler produced no WebAssembly output.',
      });
      return;
    }

    // Inspect the actual generated module before TeaVM can instantiate or execute it.
    const compiledModule = await WebAssembly.compile(generatedWasm, { builtins: ['js-string'] });
    validateJavaModuleImportPolicy(WebAssembly.Module.imports(compiledModule));

    const stdinBytes = new TextEncoder().encode(String(stdin || ''));
    let stdinOffset = 0;
    let stdoutText = '';
    let stderrText = '';

    const appendLimited = (current, ch) => {
      if (current.length >= maxOutputChars) return current;
      return current + ch;
    };

    const program = await runtime.load(generatedWasm, {
      nodejs: false,
      noAutoImports: true,
      memory: { maxSize: 64 * 1024 * 1024 },
      stackDeobfuscator: {
        enabled: true,
        infoLocation: 'embedded',
        path: `${VERIFIED_JAVA_BASE}compiler.wasm-deobfuscator.wasm`,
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
        consoleObj.putcharStdout = (ch) => {
          stdoutText = appendLimited(stdoutText, String.fromCharCode(ch & 0xffff));
        };
        consoleObj.putcharStderr = (ch) => {
          stderrText = appendLimited(stderrText, String.fromCharCode(ch & 0xffff));
        };
      },
    });

    if (typeof program.exports?.main !== 'function') {
      throw new Error(`Entry point main(String[] args) not found in class ${mainClass}.`);
    }

    const tRunStart = performance.now();
    let done = false;
    let runtimeErr = null;
    const isStopped = () =>
      typeof program.instance?.exports?.teavm_stopped === 'function'
        ? Boolean(program.instance.exports.teavm_stopped())
        : false;

    try {
      for (program.exports.main([], () => { done = true; }); !done && !isStopped(); ) {
        if (performance.now() - tRunStart > execTimeoutMs) {
          throw new Error(`Java execution timed out after ${execTimeoutMs} ms.`);
        }
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch (err) {
      runtimeErr = err instanceof Error ? err.message : String(err);
    }

    const runMs = Math.round(performance.now() - tRunStart);
    const fullStderr = runtimeErr
      ? `${stderrText}${stderrText ? '\n' : ''}${runtimeErr}`
      : stderrText;

    self.postMessage({
      type: 'java-result',
      requestId,
      ok: runtimeErr === null,
      stage: runtimeErr === null ? 'completed' : 'runtime',
      stdout: stdoutText,
      stderr: fullStderr,
      diagnostics: [...diagnosticsBuffer],
      compileDurationMs: totalCompileMs,
      executionDurationMs: runMs,
      exitCode: runtimeErr === null ? 0 : 1,
      error: runtimeErr,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Java runtime error.';
    self.postMessage({
      type: 'java-result',
      requestId,
      ok: false,
      stage: 'runtime',
      stdout: '',
      stderr: msg,
      diagnostics: [...diagnosticsBuffer],
      compileDurationMs: Math.round(performance.now() - tCompileStart),
      executionDurationMs: 0,
      exitCode: 1,
      error: msg,
    });
  }
};
