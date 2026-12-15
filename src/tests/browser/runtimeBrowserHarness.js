import { createExecutionController } from '../../execution/executionController.js';
import { getLanguageCapabilities } from '../../execution/languageCapabilities.js';
import { RUNTIME_MANIFEST } from '../../execution/runtimes/runtimeManifest.js';
import { buildCacheKey, createIndexedDbCacheBackend, createRuntimeCache } from '../../execution/runtimes/runtimeCache.js';
import { computeSha256Hex, verifyAssetIntegrity } from '../../execution/runtimes/runtimeIntegrity.js';

const EXPECTED_LANGUAGES = ['js-subset', 'python', 'c', 'cpp', 'java'];
const ENTRY_NAMES = { 'js-subset': 'main.js', python: 'main.py', c: 'main.c', cpp: 'main.cpp', java: 'Main.java' };
const FIXTURES = {
  'js-subset': {
    sourceFiles: [{ name: 'main.js', content: 'console.log("JS:" + INPUT);' }],
    stdin: '"browser-acceptance"',
    expected: 'JS:browser-acceptance',
  },
  python: {
    sourceFiles: [
      { name: 'main.py', content: 'import helper\nprint(helper.echo(input()))' },
      { name: 'helper.py', content: 'def echo(value):\n    return "PY:" + value' },
    ],
    stdin: 'browser-acceptance\n',
    expected: 'PY:browser-acceptance',
  },
  c: {
    sourceFiles: [
      { name: 'main.c', content: '#include <stdio.h>\n#include "helper.h"\nint main(void) { char value[64]; if (!fgets(value, sizeof value, stdin)) return 1; printf("%s%s", runtime_prefix(), value); return 0; }' },
      { name: 'helper.h', content: 'static const char *runtime_prefix(void) { return "C:"; }' },
    ],
    stdin: 'browser-acceptance\n',
    expected: 'C:browser-acceptance',
  },
  cpp: {
    sourceFiles: [
      { name: 'main.cpp', content: '#include <iostream>\n#include <string>\n#include "helper.hpp"\nint main() { std::string value; std::getline(std::cin, value); std::cout << runtime_prefix() << value; }' },
      { name: 'helper.hpp', content: '#pragma once\ninline const char *runtime_prefix() { return "CPP:"; }' },
    ],
    stdin: 'browser-acceptance\n',
    expected: 'CPP:browser-acceptance',
  },
  java: {
    sourceFiles: [
      { name: 'Main.java', content: 'import java.util.Scanner; public class Main { public static void main(String[] args) { Scanner in = new Scanner(System.in); System.out.print(Helper.prefix() + in.nextLine()); } }' },
      { name: 'Helper.java', content: 'class Helper { static String prefix() { return "JAVA:"; } }' },
    ],
    stdin: 'browser-acceptance\n',
    expected: 'JAVA:browser-acceptance',
  },
};

const results = [];
let currentStep = 'initializing';
const publishProgress = (status = 'running') => {
  const payload = { status, currentStep, results: [...results] };
  window.__runtimeHarnessProgress = payload;
  const el = document.getElementById('results');
  if (el && status === 'running') {
    el.textContent = JSON.stringify(payload, null, 2);
  }
};
const record = (name, status, detail = '') => {
  results.push({ name, status, detail });
  publishProgress('running');
};
const assert = (condition, name, detail = '') => {
  if (!condition) throw new Error(`${name}: ${detail || 'assertion failed'}`);
  record(name, 'passed', detail);
};

function withDeadline(promise, timeoutMs, label) {
  let timerId = null;
  return Promise.race([
    promise.finally(() => {
      if (timerId !== null) clearTimeout(timerId);
    }),
    new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(new Error(`${label} exceeded ${timeoutMs} ms deadline.`));
      }, timeoutMs);
    }),
  ]);
}

async function verifyIntegrityAndCorruptCacheRecovery() {
  const good = new TextEncoder().encode('runtime-fixture');
  const correctHash = await computeSha256Hex(good);
  assert((await verifyAssetIntegrity(good, correctHash, good.byteLength)).ok, 'synthetic asset integrity');
  const wrongHash = await verifyAssetIntegrity(good, '0'.repeat(64), good.byteLength);
  assert(!wrongHash.ok, 'integrity mismatch rejection', wrongHash.reason);

  if (!globalThis.indexedDB) {
    record('IndexedDB corruption recovery', 'blocked', 'IndexedDB is unavailable in this browser.');
    return;
  }
  const backend = createIndexedDbCacheBackend(globalThis.indexedDB);
  const cache = createRuntimeCache({ backend });
  const runtimeId = `p08122-browser-fixture-${crypto.randomUUID()}`;
  const asset = { key: 'corrupt-fixture', filename: 'fixture.bin', bytes: good.byteLength, sha256: correctHash };
  const cacheKey = buildCacheKey(runtimeId, '1', asset.key);
  await backend.putRecord({ cacheKey, runtimeId, version: '1', assetKey: asset.key, data: new Uint8Array([0, 1, 2]) });
  const recovered = await cache.readVerifiedAsset(runtimeId, '1', asset);
  assert(recovered.hit === false && recovered.corrupted === true, 'corrupt cache rejection');
  assert((await backend.getRecord(cacheKey)) === null, 'corrupt cache deletion');
}

async function main() {
  if (!import.meta.env.DEV || location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
    throw new Error('This acceptance harness only runs on the local Vite development server.');
  }
  if (location.pathname !== '/scripts/runtime-browser-acceptance.html') {
    throw new Error('Unexpected browser harness route.');
  }

  const capabilities = getLanguageCapabilities();
  assert(EXPECTED_LANGUAGES.every((id) => capabilities[id]), 'five-language editor capability list');
  assert(isSecureContext && Boolean(crypto.subtle), 'local secure-context Web Crypto availability');
  await verifyIntegrityAndCorruptCacheRecovery();

  const controller = createExecutionController();
  const unavailable = [];
  try {
    for (const languageId of EXPECTED_LANGUAGES) {
      currentStep = `fixture:${languageId}`;
      publishProgress('running');
      const fixture = FIXTURES[languageId];
      const runtimeId = RUNTIME_MANIFEST[capabilities[languageId].runtimeId]?.id;
      const fixtureDeadlineMs = runtimeId === 'clang-wasi' ? 60000 : runtimeId ? 45000 : 15000;
      if (runtimeId && RUNTIME_MANIFEST[runtimeId].executionEnabled !== false) {
        const state = controller.getRuntimeManager().getState(runtimeId);
        if (state?.status !== 'ready') {
          await withDeadline(
            controller.getRuntimeManager().installRuntime(runtimeId),
            fixtureDeadlineMs,
            `${languageId} runtime install`
          );
        }
      }
      const result = await withDeadline(
        controller.run({
          languageId,
          entryFile: ENTRY_NAMES[languageId],
          sourceFiles: fixture.sourceFiles,
          stdin: fixture.stdin,
        }),
        fixtureDeadlineMs,
        `${languageId} fixture execution`
      );
      if (result.status === 'unavailable') {
        if (languageId === 'js-subset' || RUNTIME_MANIFEST[runtimeId]?.executionEnabled !== false) {
          throw new Error(`${languageId} is unexpectedly unavailable: ${result.error}`);
        }
        unavailable.push(languageId);
        record(`${languageId} production safety gate`, 'blocked', result.error || 'Runtime is disabled by policy.');
        continue;
      }
      assert(result.ok, `${languageId} execution`, result.error || result.stderr);
      assert(result.stdout.trim() === fixture.expected, `${languageId} stdin/stdout and multi-file fixture`, result.stdout);
    }

    const repeated = await controller.run({
      languageId: 'js-subset',
      entryFile: 'repeat.js',
      source: 'console.log("repeat-ok");',
    });
    assert(repeated.ok && repeated.stdout.trim() === 'repeat-ok', 'repeated JavaScript execution');

    // Python advanced security & functional checks (stdlib, recursion, isolation, 128 MiB OOM cap, syntax error)
    currentStep = 'python:security-and-stdlib';
    publishProgress('running');
    const pyAlgo = await withDeadline(
      controller.run({
        languageId: 'python',
        entryFile: 'algo.py',
        source: [
          'import math, json, heapq, js',
          'def fact(n): return 1 if n <= 1 else n * fact(n - 1)',
          'has_fetch = hasattr(js, "fetch") or hasattr(js, "localStorage") or hasattr(js, "parent")',
          'print(fact(6), sorted([3, 1, 2]), has_fetch)',
        ].join('\n'),
      }),
      30000,
      'python stdlib and isolation'
    );
    assert(pyAlgo.ok && pyAlgo.stdout.trim() === '720 [1, 2, 3] False', 'python stdlib, recursion, and frozen-null js isolation', pyAlgo.stdout || pyAlgo.error);

    const pySyntax = await withDeadline(
      controller.run({ languageId: 'python', entryFile: 'bad.py', source: 'def broken(:' }),
      15000,
      'python syntax error'
    );
    assert(!pySyntax.ok && pySyntax.status === 'compile_error', 'python syntax error reporting', pySyntax.error);

    const pyOom = await withDeadline(
      controller.run({ languageId: 'python', entryFile: 'oom.py', source: 'b = bytearray(200 * 1024 * 1024)' }),
      15000,
      'python 128 MiB memory limit'
    );
    assert(!pyOom.ok && /MemoryError/i.test(String(pyOom.error || pyOom.stderr)), 'python 128 MiB WebAssembly.Memory cap', pyOom.error || pyOom.stderr);

    // Java advanced security & functional checks (ArrayList/sort, compile error, org.teavm.jso rejection)
    currentStep = 'java:security-and-collections';
    publishProgress('running');
    const javaColl = await withDeadline(
      controller.run({
        languageId: 'java',
        entryFile: 'Main.java',
        source: [
          'import java.util.*;',
          'public class Main {',
          '  public static void main(String[] args) {',
          '    List<Integer> nums = new ArrayList<>(Arrays.asList(5, 2, 8, 1));',
          '    Collections.sort(nums);',
          '    System.out.print(nums.toString());',
          '  }',
          '}',
        ].join('\n'),
      }),
      30000,
      'java collections and sorting'
    );
    assert(javaColl.ok && javaColl.stdout.trim() === '[1, 2, 5, 8]', 'java ArrayList and Collections.sort', javaColl.stdout || javaColl.error);

    const javaJsoBlocked = await withDeadline(
      controller.run({
        languageId: 'java',
        entryFile: 'Main.java',
        source: 'import org.teavm.jso.JSBody;\npublic class Main { public static void main(String[] a) {} }',
      }),
      15000,
      'java org.teavm.jso rejection'
    );
    assert(!javaJsoBlocked.ok && /org\.teavm\.jso/i.test(String(javaJsoBlocked.error || '')), 'java org.teavm.jso policy rejection', javaJsoBlocked.error);

    const disposed = createExecutionController();
    disposed.dispose();
    const disposedRun = await disposed.run({ languageId: 'js-subset', entryFile: 'disposed.js', source: 'console.log(1);' });
    assert(disposedRun.status === 'cancelled', 'disposed controller cleanup');
  } finally {
    controller.dispose();
  }

  const blocked = unavailable.length > 0;
  return {
    status: blocked ? 'blocked' : 'passed',
    unavailableRuntimes: unavailable,
    message: blocked
      ? 'Browser safety gates are active. Restore verified runtimes and rerun before claiming five-language acceptance.'
      : 'All five language fixtures passed in this isolated local browser profile.',
    results,
  };
}

main()
  .then((summary) => {
    document.documentElement.dataset.acceptanceStatus = summary.status;
    document.getElementById('results').textContent = JSON.stringify(summary, null, 2);
  })
  .catch((error) => {
    const summary = { status: 'failed', error: error instanceof Error ? error.message : String(error), results };
    document.documentElement.dataset.acceptanceStatus = 'failed';
    document.getElementById('results').textContent = JSON.stringify(summary, null, 2);
  });
