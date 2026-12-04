#!/usr/bin/env node
/**
 * Unified Native Algorithm Library Verification Orchestrator (Phase 02.2.2).
 *
 * Verifies the standalone libraries under `libraries/` across:
 *   - C99 (`libalgolens.a`, CMake/CTest when available + direct gcc/ar)
 *   - C++17 (`libalgolens_cpp.a`, CMake/CTest when available + direct g++/ar)
 *   - Python 3 (`algolens` package + unittest fixtures)
 *   - JavaScript ESM (`@algolens/native-js` + node --test fixtures)
 *   - Java 17 (`org.algolens` JAR build + AlgoLensLibraryTest when JDK 17 is installed)
 *
 * Flags:
 *   --lang=c,cpp,python,java,javascript   Verify a subset of languages
 *   --require-all                         Fail non-zero if any required tool (including JDK/CMake) is missing
 *   --require-cmake                       Fail non-zero if CMake/CTest is missing
 *   --require-java                        Fail non-zero if javac/java/jar is missing
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { REGISTERED_SOURCE_ALGORITHM_IDS } from '../src/algorithms/sourceRegistry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const EXE_EXT = process.platform === 'win32' ? '.exe' : '';

const requireAll = process.argv.includes('--require-all') || process.env.CI === 'true';
const requireJava = requireAll || process.argv.includes('--require-java');
const requireCmake = requireAll || process.argv.includes('--require-cmake');

const langArg = process.argv.find((a) => a.startsWith('--lang='));
const ALL_LANGS = ['c', 'cpp', 'python', 'java', 'javascript'];
const selectedLangs = langArg
  ? langArg
      .slice('--lang='.length)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  : ALL_LANGS;

for (const lang of selectedLangs) {
  if (!ALL_LANGS.includes(lang)) {
    console.error(`Unsupported language "${lang}". Expected one of: ${ALL_LANGS.join(', ')}`);
    process.exit(1);
  }
}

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

function resolveWorkingPython() {
  for (const candidate of ['python', 'python3']) {
    const loc = commandPath(candidate);
    if (!loc) continue;
    try {
      const ver = execFileSync(loc, ['-B', '--version'], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
      if (/Python\s+3\./i.test(ver)) return loc;
    } catch {
      // Skip Windows Store alias
    }
  }
  return null;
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

function verifyContractsAndFixtures() {
  const contractsPath = path.join(repoRoot, 'libraries', 'contracts', 'algorithms.json');
  const fixturesPath = path.join(repoRoot, 'libraries', 'contracts', 'fixtures.json');
  const contracts = JSON.parse(fs.readFileSync(contractsPath, 'utf8'));
  const fixtures = JSON.parse(fs.readFileSync(fixturesPath, 'utf8'));

  if (contracts.algorithms.length !== 59) {
    throw new Error(`Expected 59 contract entries, found ${contracts.algorithms.length}`);
  }
  const contractIds = new Set(contracts.algorithms.map((a) => a.id));
  for (const id of REGISTERED_SOURCE_ALGORITHM_IDS) {
    if (!contractIds.has(id)) {
      throw new Error(`Missing contract specification for ${id}`);
    }
  }
  const fixtureCount =
    Object.keys(fixtures.sorting).length +
    Object.keys(fixtures.searching).length +
    Object.keys(fixtures.twoPointers).length;
  if (fixtureCount !== 59) {
    throw new Error(`Expected 59 fixture entries, found ${fixtureCount}`);
  }
  return { contracts: contracts.algorithms.length, fixtures: fixtureCount };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-libs-'));
const report = {
  contracts: null,
  languages: {},
};

try {
  console.log('=== 1. CROSS-LANGUAGE CONTRACTS & FIXTURES ===');
  report.contracts = verifyContractsAndFixtures();
  console.log(`Contracts: ${report.contracts.contracts}/59 | Fixtures: ${report.contracts.fixtures}/59`);

  const cmakePath = commandPath('cmake');
  const ctestPath = commandPath('ctest');

  if (selectedLangs.includes('c')) {
    console.log('\n=== 2. C99 STANDALONE LIBRARY (libalgolens.a) ===');
    const gccPath = commandPath('gcc');
    const arPath = commandPath('ar');
    if ((!gccPath || !arPath) && (!cmakePath || !ctestPath)) {
      throw new Error('Missing mandatory C toolchain (need cmake/ctest or gcc/ar).');
    }

    let libBytes = 0;
    let testOut = '';
    if (gccPath && arPath) {
      const cBuildDir = path.join(tmpDir, 'c_direct');
      fs.mkdirSync(cBuildDir, { recursive: true });
      const cSrcFiles = collectFiles(path.join(repoRoot, 'libraries', 'c', 'src'), '.c');
      const cObjs = [];
      for (let i = 0; i < cSrcFiles.length; i++) {
        const obj = path.join(cBuildDir, `obj_${i}.o`);
        execFileSync(
          gccPath,
          ['-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic', '-I', path.join(repoRoot, 'libraries', 'c', 'include'), '-c', cSrcFiles[i], '-o', obj],
          { stdio: 'pipe' }
        );
        cObjs.push(obj);
      }
      const libA = path.join(cBuildDir, 'libalgolens.a');
      execFileSync(arPath, ['rcs', libA, ...cObjs], { stdio: 'pipe' });
      libBytes = fs.statSync(libA).size;

      const testExe = path.join(cBuildDir, `test_algolens${EXE_EXT}`);
      execFileSync(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          path.join(repoRoot, 'libraries', 'c', 'tests', 'test_algolens.c'),
          libA, '-lm', '-o', testExe,
        ],
        { stdio: 'pipe' }
      );
      testOut = execFileSync(testExe, [], { encoding: 'utf8', stdio: 'pipe' }).trim();
      console.log(testOut);

      const exExe = path.join(cBuildDir, `example_c${EXE_EXT}`);
      execFileSync(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          path.join(repoRoot, 'libraries', 'c', 'examples', 'basic_usage.c'),
          libA, '-lm', '-o', exExe,
        ],
        { stdio: 'pipe' }
      );
      execFileSync(exExe, [], { stdio: 'pipe' });
    }

    let cmakeStatus = 'SKIPPED_UNAVAILABLE';
    if (cmakePath && ctestPath) {
      const cmBuild = path.join(tmpDir, 'c_cmake');
      execFileSync(cmakePath, ['-S', path.join(repoRoot, 'libraries', 'c'), '-B', cmBuild, '-DCMAKE_BUILD_TYPE=Release'], { stdio: 'pipe' });
      execFileSync(cmakePath, ['--build', cmBuild, '--config', 'Release'], { stdio: 'pipe' });
      execFileSync(ctestPath, ['--test-dir', cmBuild, '-C', 'Release', '--output-on-failure'], { stdio: 'pipe' });
      cmakeStatus = 'PASSED';
    } else if (requireCmake) {
      throw new Error('CMake/CTest is required in strict mode (--require-all / --require-cmake).');
    }

    report.languages.c = { status: 'PASSED', artifactBytes: libBytes, cmake: cmakeStatus, details: testOut || 'CMake/CTest PASSED' };
    console.log(`C99 Library: PASSED (libalgolens.a=${libBytes || 'cmake'} bytes, CMake=${cmakeStatus})`);
  }

  if (selectedLangs.includes('cpp')) {
    console.log('\n=== 3. C++17 STANDALONE LIBRARY (libalgolens_cpp.a) ===');
    const gxxPath = commandPath('g++');
    const arPath = commandPath('ar');
    if ((!gxxPath || !arPath) && (!cmakePath || !ctestPath)) {
      throw new Error('Missing mandatory C++ toolchain (need cmake/ctest or g++/ar).');
    }

    let libBytes = 0;
    let testOut = '';
    if (gxxPath && arPath) {
      const cppBuildDir = path.join(tmpDir, 'cpp_direct');
      fs.mkdirSync(cppBuildDir, { recursive: true });
      const cppSrcFiles = collectFiles(path.join(repoRoot, 'libraries', 'cpp', 'src'), '.cpp');
      const cppObjs = [];
      for (let i = 0; i < cppSrcFiles.length; i++) {
        const obj = path.join(cppBuildDir, `obj_${i}.o`);
        execFileSync(
          gxxPath,
          ['-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic', '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'), '-c', cppSrcFiles[i], '-o', obj],
          { stdio: 'pipe' }
        );
        cppObjs.push(obj);
      }
      const libCppA = path.join(cppBuildDir, 'libalgolens_cpp.a');
      execFileSync(arPath, ['rcs', libCppA, ...cppObjs], { stdio: 'pipe' });
      libBytes = fs.statSync(libCppA).size;

      const testExe = path.join(cppBuildDir, `test_algolens_cpp${EXE_EXT}`);
      execFileSync(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          path.join(repoRoot, 'libraries', 'cpp', 'tests', 'test_algolens_cpp.cpp'),
          libCppA, '-o', testExe,
        ],
        { stdio: 'pipe' }
      );
      testOut = execFileSync(testExe, [], { encoding: 'utf8', stdio: 'pipe' }).trim();
      console.log(testOut);

      const exExe = path.join(cppBuildDir, `example_cpp${EXE_EXT}`);
      execFileSync(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          path.join(repoRoot, 'libraries', 'cpp', 'examples', 'basic_usage.cpp'),
          libCppA, '-o', exExe,
        ],
        { stdio: 'pipe' }
      );
      execFileSync(exExe, [], { stdio: 'pipe' });
    }

    let cmakeStatus = 'SKIPPED_UNAVAILABLE';
    if (cmakePath && ctestPath) {
      const cmBuild = path.join(tmpDir, 'cpp_cmake');
      execFileSync(cmakePath, ['-S', path.join(repoRoot, 'libraries', 'cpp'), '-B', cmBuild, '-DCMAKE_BUILD_TYPE=Release'], { stdio: 'pipe' });
      execFileSync(cmakePath, ['--build', cmBuild, '--config', 'Release'], { stdio: 'pipe' });
      execFileSync(ctestPath, ['--test-dir', cmBuild, '-C', 'Release', '--output-on-failure'], { stdio: 'pipe' });
      cmakeStatus = 'PASSED';
    } else if (requireCmake) {
      throw new Error('CMake/CTest is required in strict mode (--require-all / --require-cmake).');
    }

    report.languages.cpp = { status: 'PASSED', artifactBytes: libBytes, cmake: cmakeStatus, details: testOut || 'CMake/CTest PASSED' };
    console.log(`C++17 Library: PASSED (libalgolens_cpp.a=${libBytes || 'cmake'} bytes, CMake=${cmakeStatus})`);
  }

  if (selectedLangs.includes('python')) {
    console.log('\n=== 4. PYTHON 3 STANDALONE PACKAGE (algolens) ===');
    const pythonBin = resolveWorkingPython();
    if (!pythonBin) {
      throw new Error('Missing mandatory Python 3 runtime.');
    }
    const pyEnv = { ...process.env, PYTHONPATH: path.join(repoRoot, 'libraries', 'python') };
    execFileSync(
      pythonBin,
      ['-B', '-m', 'unittest', 'discover', '-s', path.join(repoRoot, 'libraries', 'python', 'tests'), '-v'],
      { env: pyEnv, stdio: 'inherit' }
    );
    execFileSync(
      pythonBin,
      ['-B', path.join(repoRoot, 'libraries', 'python', 'examples', 'basic_usage.py')],
      { env: pyEnv, stdio: 'pipe' }
    );
    report.languages.python = { status: 'PASSED', python: pythonBin };
    console.log('Python 3 Package: PASSED (59/59 algorithms + fixtures)');
  }

  if (selectedLangs.includes('javascript')) {
    console.log('\n=== 5. JAVASCRIPT ESM LIBRARY (@algolens/native-js) ===');
    execFileSync(process.execPath, ['--test', path.join(repoRoot, 'libraries', 'javascript', 'tests', 'algolens.test.mjs')], {
      stdio: 'inherit',
    });
    execFileSync(process.execPath, [path.join(repoRoot, 'libraries', 'javascript', 'examples', 'basic_usage.mjs')], {
      stdio: 'pipe',
    });
    report.languages.javascript = { status: 'PASSED', node: process.version };
    console.log('JavaScript ESM Library: PASSED (59/59 algorithms + fixtures)');
  }

  if (selectedLangs.includes('java')) {
    console.log('\n=== 6. JAVA 17 STANDALONE LIBRARY (org.algolens JAR) ===');
    const javacPath = commandPath('javac');
    const javaPath = commandPath('java');
    const jarPath = commandPath('jar');
    let javaWorks = Boolean(javacPath && javaPath && jarPath);
    if (javaWorks) {
      try {
        execFileSync(javacPath, ['-version'], { stdio: 'pipe' });
        execFileSync(javaPath, ['-version'], { stdio: 'pipe' });
      } catch {
        javaWorks = false;
      }
    }

    if (javaWorks) {
      const stageDir = path.join(tmpDir, 'java_stage');
      const classesDir = path.join(tmpDir, 'java_classes');
      const testClassesDir = path.join(tmpDir, 'java_test_classes');
      const jarFile = path.join(tmpDir, 'algolens-1.2.2.jar');
      fs.mkdirSync(stageDir, { recursive: true });
      fs.mkdirSync(classesDir, { recursive: true });
      fs.mkdirSync(testClassesDir, { recursive: true });

      execFileSync(
        javaPath,
        [
          path.join(repoRoot, 'libraries', 'java', 'tools', 'StageNativeImpls.java'),
          path.join(repoRoot, 'implementations', 'java'),
          stageDir,
        ],
        { stdio: 'pipe' }
      );

      const stagedSources = collectFiles(stageDir, '.java');
      const facadeSources = collectFiles(path.join(repoRoot, 'libraries', 'java', 'src'), '.java');
      const sourceListPath = path.join(tmpDir, 'java_sources.txt');
      fs.writeFileSync(sourceListPath, [...stagedSources, ...facadeSources].join('\n'), 'utf8');

      execFileSync(javacPath, ['--release', '17', '-d', classesDir, `@${sourceListPath}`], { stdio: 'pipe' });
      execFileSync(jarPath, ['--create', '--file', jarFile, '-C', classesDir, '.'], { stdio: 'pipe' });
      const jarBytes = fs.statSync(jarFile).size;

      execFileSync(
        javacPath,
        [
          '--release', '17', '-cp', jarFile, '-d', testClassesDir,
          path.join(repoRoot, 'libraries', 'java', 'tests', 'AlgoLensLibraryTest.java'),
          path.join(repoRoot, 'libraries', 'java', 'examples', 'BasicUsage.java'),
        ],
        { stdio: 'pipe' }
      );

      const cpSep = process.platform === 'win32' ? ';' : ':';
      const testOut = execFileSync(
        javaPath,
        ['-cp', `${jarFile}${cpSep}${testClassesDir}`, 'org.algolens.tests.AlgoLensLibraryTest'],
        { encoding: 'utf8', stdio: 'pipe' }
      ).trim();
      console.log(testOut);
      execFileSync(
        javaPath,
        ['-cp', `${jarFile}${cpSep}${testClassesDir}`, 'org.algolens.examples.BasicUsage'],
        { stdio: 'pipe' }
      );

      report.languages.java = { status: 'PASSED', artifactBytes: jarBytes, details: testOut };
      console.log(`Java 17 Library: PASSED (algolens-1.2.2.jar=${jarBytes} bytes)`);
    } else {
      if (requireJava) {
        throw new Error('Java 17 toolchain (javac/java/jar) is missing while strict mode is enabled.');
      }
      report.languages.java = {
        status: 'UNAVAILABLE_LOCAL',
        reason: 'javac/jar/JDK 17 not installed locally; strict verification runs in GitHub Actions CI',
      };
      console.log('Java 17 Library: UNAVAILABLE locally (javac/jar missing; strictly enforced on CI)');
    }
  }

  console.log('\n=== NATIVE LIBRARY VERIFICATION SUMMARY ===');
  console.log(JSON.stringify(report, null, 2));
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
