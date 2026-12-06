#!/usr/bin/env node
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

async function runBenchmark() {
  const wasmJsPath = path.join(ROOT, 'public', 'wasm', 'algolens_wasm.js');
  if (!fs.existsSync(wasmJsPath)) {
    const msg = '[benchmark-wasm] Compiled WASM artifact (public/wasm/algolens_wasm.js) is unavailable on this host.';
    if (process.env.ALGOLENS_REQUIRE_WASM === '1') {
      console.error(`${msg} Failing because ALGOLENS_REQUIRE_WASM=1.`);
      process.exit(1);
    }
    console.log(`${msg} Skipping native WASM timing.`);
    process.exit(0);
  }

  const wasmBinPath = path.join(ROOT, 'public', 'wasm', 'algolens_wasm.wasm');
  const tInit0 = performance.now();
  const modFactory = (await import(pathToFileURL(wasmJsPath).href)).default;
  const wasmBinary = fs.existsSync(wasmBinPath) ? new Uint8Array(fs.readFileSync(wasmBinPath)) : undefined;
  const wasm = await modFactory({
    ...(wasmBinary ? { wasmBinary } : {}),
    locateFile(file) {
      if (file.endsWith('.wasm')) return wasmBinPath;
      return file;
    },
  });
  const coldInitMs = performance.now() - tInit0;

  const n = 2000;
  const sample = Array.from({ length: n }, (_, i) => ((i * 7919) % 10000) - 5000);
  const iterations = 15;
  const copyInTimings = [];
  const nativeTimings = [];
  const copyOutTimings = [];
  const e2eTimings = [];
  const jsTimings = [];

  for (let iter = -3; iter < iterations; iter += 1) {
    const tJs0 = performance.now();
    const jsCopy = [...sample].sort((a, b) => a - b);
    const tJs1 = performance.now();

    const tAll0 = performance.now();
    const ptr = wasm._algolens_wasm_alloc(n * 4);
    try {
      const tIn0 = performance.now();
      wasm.HEAP32.set(sample, ptr >> 2);
      const tIn1 = performance.now();

      const tNative0 = performance.now();
      const status = wasm._algolens_wasm_merge_sort(ptr, n);
      const tNative1 = performance.now();
      if (status !== 0) throw new Error(`WASM merge_sort failed with status ${status}`);

      const tOut0 = performance.now();
      const out = Array.from(wasm.HEAP32.subarray(ptr >> 2, (ptr >> 2) + n));
      const tOut1 = performance.now();
      const tAll1 = performance.now();

      if (out[0] !== jsCopy[0] || out[n - 1] !== jsCopy[n - 1]) {
        throw new Error('WASM vs JS parity mismatch during benchmark.');
      }
      if (iter >= 0) {
        copyInTimings.push(tIn1 - tIn0);
        nativeTimings.push(tNative1 - tNative0);
        copyOutTimings.push(tOut1 - tOut0);
        e2eTimings.push(tAll1 - tAll0);
        jsTimings.push(tJs1 - tJs0);
      }
    } finally {
      wasm._algolens_wasm_free(ptr);
    }
  }

  console.log(
    JSON.stringify(
      {
        benchmark: 'merge-sort-n2000',
        iterations,
        coldInitMs: Number(coldInitMs.toFixed(3)),
        medianCopyInMs: Number(median(copyInTimings).toFixed(4)),
        medianNativeMs: Number(median(nativeTimings).toFixed(4)),
        medianCopyOutMs: Number(median(copyOutTimings).toFixed(4)),
        medianEndToEndMs: Number(median(e2eTimings).toFixed(4)),
        medianJsMs: Number(median(jsTimings).toFixed(4)),
      },
      null,
      2
    )
  );
}

runBenchmark().catch((err) => {
  console.error('[benchmark-wasm] Error:', err);
  process.exit(1);
});
