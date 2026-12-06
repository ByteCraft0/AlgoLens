#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const requireEmcc = args.includes('--require-emcc');
const modeArg = args.find((a) => a.startsWith('--mode='))?.split('=')[1] || 'release';
const mode = modeArg === 'debug' ? 'debug' : 'release';

const OUT_DIR = path.join(ROOT, 'public', 'wasm');
const OUT_JS = path.join(OUT_DIR, 'algolens_wasm.js');
const OUT_WASM = path.join(OUT_DIR, 'algolens_wasm.wasm');
const OUT_MANIFEST = path.join(OUT_DIR, 'manifest.json');
const OUT_CHECKSUMS = path.join(OUT_DIR, 'checksums.sha256');

export const WASM_EXPORTED_FUNCTIONS = [
  '_algolens_wasm_api_version',
  '_algolens_wasm_alloc',
  '_algolens_wasm_free',
  '_algolens_wasm_bubble_sort',
  '_algolens_wasm_merge_sort',
  '_algolens_wasm_linear_search',
  '_algolens_wasm_binary_search_iterative',
  '_algolens_wasm_move_zeroes',
  '_algolens_wasm_pair_with_target_sum',
  '_algolens_wasm_maximum_sum_subarray_k',
  '_algolens_wasm_sliding_window_maximum',
  '_algolens_wasm_knuth_morris_pratt',
  '_algolens_wasm_manachers_algorithm',
  '_malloc',
  '_free',
];

export const WASM_SOURCE_FILES = [
  'libraries/wasm/src/algolens_wasm.c',
  'libraries/c/src/common.c',
  'libraries/c/src/sorting/bubble_sort.c',
  'libraries/c/src/sorting/merge_sort.c',
  'libraries/c/src/searching/linear_search.c',
  'libraries/c/src/searching/binary_search_iterative.c',
  'libraries/c/src/two_pointers/move_zeroes.c',
  'libraries/c/src/two_pointers/pair_with_target_sum.c',
  'libraries/c/src/sliding_window/maximum_sum_subarray_k.c',
  'libraries/c/src/sliding_window/sliding_window_maximum.c',
  'libraries/c/src/strings/knuth_morris_pratt.c',
  'libraries/c/src/strings/manachers_algorithm.c',
];

function resolveEmcc() {
  const candidates = [];
  if (process.env.EMCC) candidates.push(process.env.EMCC);
  if (process.env.EMSDK) {
    candidates.push(path.join(process.env.EMSDK, 'upstream', 'emscripten', process.platform === 'win32' ? 'emcc.bat' : 'emcc'));
  }
  candidates.push(process.platform === 'win32' ? 'emcc.bat' : 'emcc');
  if (process.platform === 'win32') candidates.push('emcc');

  for (const cmd of candidates) {
    const res = spawnSync(cmd, ['--version'], { encoding: 'utf8', shell: false });
    if (res.status === 0) {
      return { cmd, version: (res.stdout || '').split(/\r?\n/)[0].trim() };
    }
  }
  return null;
}

function main() {
  const emcc = resolveEmcc();
  if (!emcc) {
    const message = '[build-wasm] Emscripten (emcc) is not available on this host.';
    if (requireEmcc) {
      console.error(`${message} Failing because --require-emcc was specified.`);
      process.exit(1);
    }
    console.log(`${message} Skipping native WASM compilation (no fake artifact generated).`);
    process.exit(0);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const optFlags =
    mode === 'debug'
      ? ['-O0', '-g3', '-sASSERTIONS=2', '-sSAFE_HEAP=1']
      : ['-O3', '-flto', '-sASSERTIONS=0'];

  const emccArgs = [
    '-std=c99',
    '-Wall',
    '-Wextra',
    '-Werror',
    ...optFlags,
    `-I${path.join(ROOT, 'libraries', 'wasm', 'include')}`,
    `-I${path.join(ROOT, 'libraries', 'c', 'include')}`,
    `-I${path.join(ROOT, 'implementations', 'c')}`,
    ...WASM_SOURCE_FILES.map((rel) => path.join(ROOT, rel)),
    '-sMODULARIZE=1',
    '-sEXPORT_ES6=1',
    '-sEXPORT_NAME=createAlgoLensWasm',
    '-sALLOW_MEMORY_GROWTH=1',
    '-sENVIRONMENT=web,worker,node',
    `-sEXPORTED_FUNCTIONS=${JSON.stringify(WASM_EXPORTED_FUNCTIONS)}`,
    '-sEXPORTED_RUNTIME_METHODS=["HEAP8","HEAPU8","HEAP32","HEAPU32"]',
    '-o',
    OUT_JS,
  ];

  console.log(`[build-wasm] Compiling WebAssembly (${mode}) with ${emcc.version}...`);
  const res = spawnSync(emcc.cmd, emccArgs, { cwd: ROOT, stdio: 'inherit', shell: false });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }

  const wasmBytes = fs.readFileSync(OUT_WASM);
  const jsBytes = fs.readFileSync(OUT_JS);
  const wasmSha256 = crypto.createHash('sha256').update(wasmBytes).digest('hex');
  const jsSha256 = crypto.createHash('sha256').update(jsBytes).digest('hex');
  const manifest = {
    version: '1.5.0',
    abiVersion: '0x010500',
    mode,
    emccVersion: emcc.version,
    builtAt: new Date().toISOString(),
    wasmFile: 'algolens_wasm.wasm',
    jsFile: 'algolens_wasm.js',
    wasmSizeBytes: wasmBytes.length,
    jsSizeBytes: jsBytes.length,
    wasmSha256,
    jsSha256,
    exports: WASM_EXPORTED_FUNCTIONS,
  };
  fs.writeFileSync(OUT_MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  fs.writeFileSync(
    OUT_CHECKSUMS,
    `${wasmSha256}  algolens_wasm.wasm\n${jsSha256}  algolens_wasm.js\n`,
    'utf8'
  );
  console.log(
    `[build-wasm] Built algolens_wasm.wasm (${wasmBytes.length} bytes) & algolens_wasm.js (${jsBytes.length} bytes).`
  );
}

main();
