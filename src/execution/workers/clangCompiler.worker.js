/**
 * @file clangCompiler.worker.js
 * Isolated Web Worker for browser-native C99 and C++17 compilation via YoWASP Clang/LLVM.
 * Loads only SHA-256 verified runtime assets supplied by RuntimeManager; blocks all other network calls.
 */

import { RUNTIME_MANIFEST } from '../runtimes/runtimeManifest.js';
import { transformVerifiedYoWaspBundle } from '../runtimes/yowaspBundleTransform.js';
import { validateWasiMemoryLimits, WASI_MEMORY_PAGE_BYTES } from '../sandbox/wasiHost.js';

const VERIFIED_CLANG_BASE = 'https://algolens-verified.invalid/clang-wasi/';
const COMPILER_MAX_MEMORY_BYTES = 1024 * 1024 * 1024; // 1 GiB aggregate compiler linear-memory cap

let clangModule = null;
let verifiedAssetMap = null;
let memoryGuardInstalled = false;

function installCompilerMemoryGuard() {
  if (memoryGuardInstalled || typeof WebAssembly === 'undefined') return;
  memoryGuardInstalled = true;

  const OriginalMemory = WebAssembly.Memory;
  const origInstantiate = WebAssembly.instantiate.bind(WebAssembly);
  const origInstantiateStreaming = WebAssembly.instantiateStreaming?.bind(WebAssembly);
  let aggregatePages = 0;
  const maxPages = Math.floor(COMPILER_MAX_MEMORY_BYTES / WASI_MEMORY_PAGE_BYTES);

  WebAssembly.Memory = function GuardedMemory(descriptor, ...rest) {
    const initial = Number(descriptor?.initial ?? 0);
    const maximum = descriptor?.maximum !== undefined ? Number(descriptor.maximum) : maxPages;
    if (!Number.isSafeInteger(initial) || initial < 0 || maximum > maxPages || aggregatePages + maximum > maxPages) {
      throw new Error(`Compiler WebAssembly.Memory exceeds ${COMPILER_MAX_MEMORY_BYTES} byte containment cap.`);
    }
    aggregatePages += initial;
    return new OriginalMemory(descriptor, ...rest);
  };
  WebAssembly.Memory.prototype = OriginalMemory.prototype;

  WebAssembly.instantiate = async (bufferSource, importObject) => {
    if (bufferSource instanceof ArrayBuffer || ArrayBuffer.isView(bufferSource)) {
      const check = validateWasiMemoryLimits(
        bufferSource instanceof Uint8Array ? bufferSource : new Uint8Array(bufferSource.buffer || bufferSource),
        COMPILER_MAX_MEMORY_BYTES
      );
      if (!check.valid) {
        throw new Error(`Compiler WASM memory validation failed: ${check.reason}`);
      }
    }
    return origInstantiate(bufferSource, importObject);
  };

  if (origInstantiateStreaming) {
    WebAssembly.instantiateStreaming = async (responsePromise, importObject) => {
      const response = await responsePromise;
      const bytes = new Uint8Array(await response.arrayBuffer());
      const check = validateWasiMemoryLimits(bytes, COMPILER_MAX_MEMORY_BYTES);
      if (!check.valid) {
        throw new Error(`Compiler WASM memory validation failed: ${check.reason}`);
      }
      return origInstantiate(bytes, importObject);
    };
  }
}

function extractFetchUrl(input) {
  if (typeof input === 'string') return input;
  if (typeof URL !== 'undefined' && input instanceof URL) return input.href;
  return input?.url || '';
}

function installFetchLockdown(assetMap) {
  verifiedAssetMap = assetMap;
  self.fetch = async (input) => {
    const rawUrl = extractFetchUrl(input);
    if (rawUrl.startsWith(VERIFIED_CLANG_BASE)) {
      const filename = rawUrl.slice(VERIFIED_CLANG_BASE.length).split('?')[0];
      if (verifiedAssetMap && verifiedAssetMap.has(filename)) {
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
    }
    throw new Error(`Blocked unverified network request inside Clang compiler worker: ${rawUrl}`);
  };
  try {
    self.XMLHttpRequest = function () {
      throw new Error('XMLHttpRequest is disabled in AlgoLens Clang compiler worker.');
    };
    self.WebSocket = function () {
      throw new Error('WebSocket is disabled in AlgoLens Clang compiler worker.');
    };
  } catch {
    // Ignore non-configurable globals
  }
}

async function ensureClangInitialized(assets) {
  if (clangModule) return clangModule;
  installCompilerMemoryGuard();
  const assetMap = new Map();
  for (const [relativePath, bytes] of Object.entries(assets || {})) {
    const filename = relativePath.split('/').pop();
    assetMap.set(filename, bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  }
  installFetchLockdown(assetMap);

  const bundleBytes = assetMap.get('bundle.js');
  if (!bundleBytes) {
    throw new Error('Missing verified Clang bundle.js asset.');
  }
  // YoWASP bundle.js resolves internal resources with `new URL("./...", import.meta.url)`.
  // Inside a browser blob: module, `import.meta.url` is an opaque blob: URL which throws
  // `TypeError: Failed to construct 'URL': Invalid URL`. Rewrite `import.meta.url` on the
  // already SHA-256 verified bundle to our synthetic verified base so `installFetchLockdown`
  // serves the verified in-memory assets without any network access.
  const bundleAsset = RUNTIME_MANIFEST['clang-wasi'].assets.find((asset) => asset.key === 'clang/bundle.js');
  const transformed = await transformVerifiedYoWaspBundle(bundleBytes, bundleAsset, VERIFIED_CLANG_BASE);
  const blobUrl = URL.createObjectURL(new Blob([transformed.bytes], { type: 'application/javascript' }));
  try {
    clangModule = await import(/* @vite-ignore */ blobUrl);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
  return clangModule;
}

export function parseClangDiagnostics(stderrText, entryFile = 'main.c') {
  const lines = String(stderrText || '').split(/\r?\n/);
  const diagnostics = [];
  const regex = /^(.+?):(\d+):(\d+):\s+(fatal error|error|warning|note):\s+(.+)$/;
  for (const line of lines) {
    if (diagnostics.length >= 100) break;
    const m = line.match(regex);
    if (m) {
      diagnostics.push({
        file: m[1] || entryFile,
        line: Number(m[2]) || 1,
        column: Number(m[3]) || 1,
        severity: m[4] === 'warning' ? 'warning' : m[4] === 'note' ? 'info' : 'error',
        message: m[5],
        raw: line,
      });
    }
  }
  return diagnostics;
}

self.onmessage = async (event) => {
  const { type, requestId, languageId, source, sourceFiles, entryFile, assets } = event.data || {};
  if (type !== 'compile' || typeof requestId !== 'string' || !/^[-\w]{1,128}$/.test(requestId)) return;

  const t0 = performance.now();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let stderrText = '';

  try {
    if (!['c', 'cpp'].includes(languageId) || typeof source !== 'string' || typeof entryFile !== 'string' ||
        !Array.isArray(sourceFiles) || sourceFiles.length > 10) {
      throw new Error('Invalid compiler worker request.');
    }
    const totalSourceBytes = sourceFiles.reduce((sum, file) => {
      if (!file || typeof file.name !== 'string' || typeof file.content !== 'string') {
        throw new Error('Invalid source file in compiler worker request.');
      }
      if (!/^[A-Za-z0-9._-]{1,64}$/.test(file.name) || file.name.startsWith('.') || file.name.startsWith('-') || file.name.includes('..')) {
        throw new Error('Invalid source filename in compiler worker request.');
      }
      const fileBytes = new TextEncoder().encode(file.content).byteLength;
      if (fileBytes > 16000) throw new Error(`Source file "${file.name}" exceeds the size limit.`);
      return sum + fileBytes;
    }, 0);
    if (totalSourceBytes > 64000) throw new Error('Project exceeds the 64000 byte source limit.');

    const mod = await ensureClangInitialized(assets);
    const isCpp = languageId === 'cpp';
    const cmd = isCpp ? mod.commands['clang++'] : mod.commands.clang;

    const vfsFiles = {};
    const compileInputs = [];
    const allowedSourceExts = isCpp ? ['.cpp', '.cc', '.cxx'] : ['.c'];
    const allowedHeaderExts = isCpp ? ['.h', '.hpp', '.hh', '.hxx'] : ['.h'];

    if (Array.isArray(sourceFiles) && sourceFiles.length > 0) {
      for (const file of sourceFiles) {
        const name = String(file?.name || '').trim();
        if (!name || name.includes('..') || name.includes('/') || name.includes('\\')) throw new Error('Invalid source filename.');
        const lower = name.toLowerCase();
        const isSrc = allowedSourceExts.some((ext) => lower.endsWith(ext));
        const isHdr = allowedHeaderExts.some((ext) => lower.endsWith(ext));
        if (isSrc || isHdr) {
          vfsFiles[name] = String(file?.content ?? '');
          if (isSrc) compileInputs.push(name);
        }
      }
    }

    if (!vfsFiles[entryFile]) {
      vfsFiles[entryFile] = String(source || '');
      if (!compileInputs.includes(entryFile)) {
        compileInputs.unshift(entryFile);
      }
    }
    if (compileInputs.length === 0) {
      compileInputs.push(entryFile);
    }

    const args = isCpp
      ? ['-std=c++17', '-fno-exceptions', '-Wall', '-Wextra', '-I.', ...compileInputs, '-Wl,--max-memory=67108864', '-o', 'program.wasm']
      : ['-std=c99', '-pedantic', '-Wall', '-Wextra', '-I.', ...compileInputs, '-Wl,--max-memory=67108864', '-o', 'program.wasm'];

    const outFiles = await cmd(
      args,
      vfsFiles,
      {
        stderr: (bytes) => {
            if (bytes && stderrText.length < 16384) {
              stderrText += decoder.decode(bytes, { stream: true }).slice(0, 16384 - stderrText.length);
            }
        },
      }
    );

    const wasmBytes = outFiles?.['program.wasm'];
    if (!wasmBytes) {
      self.postMessage({
        type: 'compile-result',
        requestId,
        ok: false,
        wasmBytes: null,
        stderr: stderrText || 'Compiler produced no WebAssembly output.',
        diagnostics: parseClangDiagnostics(stderrText, entryFile),
        compileDurationMs: Math.round(performance.now() - t0),
      });
      return;
    }

    const transferable = wasmBytes instanceof Uint8Array ? wasmBytes : new Uint8Array(wasmBytes);
    if (transferable.byteLength > 16 * 1024 * 1024) {
      throw new Error('Compiled WebAssembly output exceeds the 16 MiB limit.');
    }
    self.postMessage(
      {
        type: 'compile-result',
        requestId,
        ok: true,
        wasmBytes: transferable,
        stderr: stderrText,
        diagnostics: parseClangDiagnostics(stderrText, entryFile),
        compileDurationMs: Math.round(performance.now() - t0),
      },
      [transferable.buffer]
    );
  } catch (err) {
    stderrText = stderrText || (err instanceof Error ? err.message : 'Compilation failed.');
    self.postMessage({
      type: 'compile-result',
      requestId,
      ok: false,
      wasmBytes: null,
      stderr: stderrText,
      diagnostics: parseClangDiagnostics(stderrText, entryFile),
      compileDurationMs: Math.round(performance.now() - t0),
    });
  }
};
