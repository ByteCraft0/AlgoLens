#!/usr/bin/env node
/**
 * Unified Native Benchmark Orchestrator (Phase 02.2.2).
 *
 * Compiles/runs available native benchmark runners on identical seeded inputs
 * (seed=42, warmup=2, reps=7, reported in microseconds) inside a temporary directory.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const EXE_EXT = process.platform === 'win32' ? '.exe' : '';

function commandPath(cmd) {
  try {
    const checker = process.platform === 'win32' ? 'where.exe' : 'which';
    return execFileSync(checker, [cmd], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
      .trim()
      .split(/\r?\n/)[0];
  } catch {
    return null;
  }
}

function collectFiles(dir, ext) {
  const results = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) results.push(...collectFiles(full, ext));
    else if (ent.name.endsWith(ext)) results.push(full);
  }
  return results.sort();
}

function resolveWorkingPython() {
  for (const candidate of ['python', 'python3']) {
    const loc = commandPath(candidate);
    if (!loc) continue;
    try {
      const ver = execFileSync(loc, ['-B', '--version'], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
      if (/Python\s+3\./i.test(ver)) return loc;
    } catch {
      // skip
    }
  }
  return null;
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-bench-'));
const allResults = {};

try {
  const gccPath = commandPath('gcc');
  const gxxPath = commandPath('g++');
  const arPath = commandPath('ar');
  const pyBin = resolveWorkingPython();

  if (gccPath && arPath) {
    const cDir = path.join(tmpDir, 'c');
    fs.mkdirSync(cDir, { recursive: true });
    const cSrc = collectFiles(path.join(repoRoot, 'libraries', 'c', 'src'), '.c');
    const objs = cSrc.map((f, i) => {
      const o = path.join(cDir, `o_${i}.o`);
      execFileSync(gccPath, ['-std=c99', '-O2', '-I', path.join(repoRoot, 'libraries', 'c', 'include'), '-c', f, '-o', o], { stdio: 'pipe' });
      return o;
    });
    const lib = path.join(cDir, 'libalgolens.a');
    execFileSync(arPath, ['rcs', lib, ...objs], { stdio: 'pipe' });
    const exe = path.join(cDir, `bench_c${EXE_EXT}`);
    execFileSync(
      gccPath,
      ['-std=c99', '-O2', '-I', path.join(repoRoot, 'libraries', 'c', 'include'), path.join(repoRoot, 'libraries', 'c', 'benchmarks', 'benchmark_c.c'), lib, '-lm', '-o', exe],
      { stdio: 'pipe' }
    );
    allResults.c = JSON.parse(execFileSync(exe, [], { encoding: 'utf8', stdio: 'pipe' }));
  }

  if (gxxPath && arPath) {
    const cppDir = path.join(tmpDir, 'cpp');
    fs.mkdirSync(cppDir, { recursive: true });
    const cppSrc = collectFiles(path.join(repoRoot, 'libraries', 'cpp', 'src'), '.cpp');
    const objs = cppSrc.map((f, i) => {
      const o = path.join(cppDir, `o_${i}.o`);
      execFileSync(gxxPath, ['-std=c++17', '-O2', '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'), '-c', f, '-o', o], { stdio: 'pipe' });
      return o;
    });
    const lib = path.join(cppDir, 'libalgolens_cpp.a');
    execFileSync(arPath, ['rcs', lib, ...objs], { stdio: 'pipe' });
    const exe = path.join(cppDir, `bench_cpp${EXE_EXT}`);
    execFileSync(
      gxxPath,
      ['-std=c++17', '-O2', '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'), path.join(repoRoot, 'libraries', 'cpp', 'benchmarks', 'benchmark_cpp.cpp'), lib, '-o', exe],
      { stdio: 'pipe' }
    );
    allResults.cpp = JSON.parse(execFileSync(exe, [], { encoding: 'utf8', stdio: 'pipe' }));
  }

  if (pyBin) {
    const pyOut = execFileSync(
      pyBin,
      ['-B', path.join(repoRoot, 'libraries', 'python', 'benchmarks', 'benchmark_py.py')],
      { env: { ...process.env, PYTHONPATH: path.join(repoRoot, 'libraries', 'python') }, encoding: 'utf8', stdio: 'pipe' }
    );
    allResults.python = JSON.parse(pyOut);
  }

  const jsOut = execFileSync(
    process.execPath,
    [path.join(repoRoot, 'libraries', 'javascript', 'benchmarks', 'benchmark.mjs')],
    { encoding: 'utf8', stdio: 'pipe' }
  );
  allResults.javascript = JSON.parse(jsOut);

  const outJsonPath = process.argv.find((a) => a.startsWith('--out='));
  const serialized = JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      platform: `${process.platform}-${process.arch}`,
      note: 'Same seeded workloads (seed=42) measured in microseconds; language timings reflect local machine compiler/runtime characteristics only.',
      benchmarks: allResults,
    },
    null,
    2
  );
  if (outJsonPath) {
    fs.writeFileSync(outJsonPath.slice('--out='.length), serialized + '\n', 'utf8');
  } else {
    console.log(serialized);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
