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
import { runNativeCommand } from './native-command.mjs';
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

  if (contracts.algorithms.length !== 184) {
    throw new Error(`Expected 184 contract entries, found ${contracts.algorithms.length}`);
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
    Object.keys(fixtures.twoPointers).length +
    Object.keys(fixtures.slidingWindow).length +
    Object.keys(fixtures.strings).length +
    Object.keys(fixtures.dataStructures || {}).length +
    (fixtures.treesAndHashing?.length || 0) +
    Object.keys(fixtures.graphs || {}).length +
    Object.keys(fixtures.advanced || {}).length;
  if (fixtureCount !== 184) {
    throw new Error(`Expected 184 fixture entries, found ${fixtureCount}`);
  }
  return { contracts: contracts.algorithms.length, fixtures: fixtureCount };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens libs-'));
const report = {
  contracts: null,
  languages: {},
};

let stage = 'Contracts and fixtures';

function run(command, args, options) {
  return runNativeCommand(command, args, { cwd: repoRoot, stage, ...options });
}

function verifyCmake(language, cmake, ctest) {
  if (!cmake || !ctest) {
    return 'SKIPPED_UNAVAILABLE';
  }

  const configurations = requireAll ? ['Debug', 'Release'] : ['Release'];
  for (const configuration of configurations) {
    const build = path.join(tmpDir, language + ' ' + configuration);
    stage = language + ' CMake configure (' + configuration + ')';
    run(cmake, ['-S', path.join(repoRoot, 'libraries', language), '-B', build,
      '-DCMAKE_BUILD_TYPE=' + configuration]);
    stage = language + ' CMake build (' + configuration + ')';
    run(cmake, ['--build', build, '--config', configuration]);
    stage = language + ' CTest (' + configuration + ')';
    console.log(run(ctest, ['--test-dir', build, '-C', configuration,
      '--output-on-failure', '--no-tests=error', '--verbose']).trim());
  }
  return 'PASSED (' + configurations.join(', ') + ')';
}

try {
  console.log('=== 1. CROSS-LANGUAGE CONTRACTS & FIXTURES ===');
  report.contracts = verifyContractsAndFixtures();
  console.log(`Contracts: ${report.contracts.contracts}/184 | Fixtures: ${report.contracts.fixtures}/184`);

  const cmakePath = commandPath('cmake');
  const ctestPath = commandPath('ctest');
  const checksCompiledLibraries = selectedLangs.some((lang) => lang === 'c' || lang === 'cpp');
  if (checksCompiledLibraries && requireCmake && (!cmakePath || !ctestPath)) {
    throw new Error('CMake and CTest are required in strict mode.');
  }

  if (selectedLangs.includes('c')) {
    stage = 'C99 direct compiler verification (-O2)';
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
        run(
          gccPath,
          ['-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic', '-I', path.join(repoRoot, 'libraries', 'c', 'include'), '-c', cSrcFiles[i], '-o', obj]
        );
        cObjs.push(obj);
      }
      const libA = path.join(cBuildDir, 'libalgolens.a');
      run(arPath, ['rcs', libA, ...cObjs]);
      libBytes = fs.statSync(libA).size;

      const testExe = path.join(cBuildDir, `test_algolens${EXE_EXT}`);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          path.join(repoRoot, 'libraries', 'c', 'tests', 'test_algolens.c'),
          libA, '-lm', '-o', testExe,
        ]
      );
      testOut = run(testExe, []).trim();
      console.log(testOut);

      const exExe = path.join(cBuildDir, `example_c${EXE_EXT}`);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          path.join(repoRoot, 'libraries', 'c', 'examples', 'basic_usage.c'),
          libA, '-lm', '-o', exExe,
        ]
      );
      run(exExe, []);

      const stringFixtureC = path.join(cBuildDir, 'test_strings.c');
      const stringFixtureCExe = path.join(cBuildDir, `test_strings_c${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'string-fixtures.py'), 'c', stringFixtureC]);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          stringFixtureC, libA, '-lm', '-o', stringFixtureCExe,
        ]
      );
      run(stringFixtureCExe, []);

      const dsFixtureC = path.join(cBuildDir, 'test_ds.c');
      const dsFixtureCExe = path.join(cBuildDir, `test_ds_c${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'data-structure-fixtures.py'), 'c', dsFixtureC]);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          dsFixtureC, libA, '-lm', '-o', dsFixtureCExe,
        ]
      );
      run(dsFixtureCExe, []);

      const thFixtureC = path.join(cBuildDir, 'test_th.c');
      const thFixtureCExe = path.join(cBuildDir, `test_th_c${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'tree-hashing-fixtures.py'), 'c', thFixtureC]);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          thFixtureC, libA, '-lm', '-o', thFixtureCExe,
        ]
      );
      run(thFixtureCExe, []);

      const graphFixtureC = path.join(cBuildDir, 'test_graphs.c');
      const graphFixtureCExe = path.join(cBuildDir, `test_graphs_c${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'graph-fixtures.py'), 'c', graphFixtureC]);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          graphFixtureC, libA, '-lm', '-o', graphFixtureCExe,
        ]
      );
      run(graphFixtureCExe, []);

      const advFixtureC = path.join(cBuildDir, 'test_advanced.c');
      const advFixtureCExe = path.join(cBuildDir, `test_advanced_c${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'advanced-fixtures.py'), 'c', advFixtureC]);
      run(
        gccPath,
        [
          '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'c', 'include'),
          advFixtureC, libA, '-lm', '-o', advFixtureCExe,
        ]
      );
      run(advFixtureCExe, []);
    }

    const cmakeStatus = verifyCmake('c', cmakePath, ctestPath);

    report.languages.c = { status: 'PASSED', artifactBytes: libBytes, cmake: cmakeStatus, details: testOut || 'CMake/CTest PASSED' };
    console.log(`C99 Library: PASSED (libalgolens.a=${libBytes || 'cmake'} bytes, CMake=${cmakeStatus})`);
  }

  if (selectedLangs.includes('cpp')) {
    stage = 'C++17 direct compiler verification (-O2)';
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
        run(
          gxxPath,
          ['-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic', '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'), '-c', cppSrcFiles[i], '-o', obj]
        );
        cppObjs.push(obj);
      }
      const libCppA = path.join(cppBuildDir, 'libalgolens_cpp.a');
      run(arPath, ['rcs', libCppA, ...cppObjs]);
      libBytes = fs.statSync(libCppA).size;

      const testExe = path.join(cppBuildDir, `test_algolens_cpp${EXE_EXT}`);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          path.join(repoRoot, 'libraries', 'cpp', 'tests', 'test_algolens_cpp.cpp'),
          libCppA, '-o', testExe,
        ]
      );
      testOut = run(testExe, []).trim();
      console.log(testOut);

      const exExe = path.join(cppBuildDir, `example_cpp${EXE_EXT}`);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          path.join(repoRoot, 'libraries', 'cpp', 'examples', 'basic_usage.cpp'),
          libCppA, '-o', exExe,
        ]
      );
      run(exExe, []);

      const stringFixtureCpp = path.join(cppBuildDir, 'test_strings.cpp');
      const stringFixtureCppExe = path.join(cppBuildDir, `test_strings_cpp${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'string-fixtures.py'), 'cpp', stringFixtureCpp]);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          stringFixtureCpp, libCppA, '-o', stringFixtureCppExe,
        ]
      );
      run(stringFixtureCppExe, []);

      const dsFixtureCpp = path.join(cppBuildDir, 'test_ds.cpp');
      const dsFixtureCppExe = path.join(cppBuildDir, `test_ds_cpp${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'data-structure-fixtures.py'), 'cpp', dsFixtureCpp]);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          dsFixtureCpp, libCppA, '-o', dsFixtureCppExe,
        ]
      );
      run(dsFixtureCppExe, []);

      const thFixtureCpp = path.join(cppBuildDir, 'test_th.cpp');
      const thFixtureCppExe = path.join(cppBuildDir, `test_th_cpp${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'tree-hashing-fixtures.py'), 'cpp', thFixtureCpp]);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          thFixtureCpp, libCppA, '-o', thFixtureCppExe,
        ]
      );
      run(thFixtureCppExe, []);

      const graphFixtureCpp = path.join(cppBuildDir, 'test_graphs.cpp');
      const graphFixtureCppExe = path.join(cppBuildDir, `test_graphs_cpp${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'graph-fixtures.py'), 'cpp', graphFixtureCpp]);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          graphFixtureCpp, libCppA, '-o', graphFixtureCppExe,
        ]
      );
      run(graphFixtureCppExe, []);

      const advFixtureCpp = path.join(cppBuildDir, 'test_advanced.cpp');
      const advFixtureCppExe = path.join(cppBuildDir, `test_advanced_cpp${EXE_EXT}`);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'advanced-fixtures.py'), 'cpp', advFixtureCpp]);
      run(
        gxxPath,
        [
          '-std=c++17', '-O2', '-Wall', '-Wextra', '-Werror', '-pedantic',
          '-I', path.join(repoRoot, 'libraries', 'cpp', 'include'),
          advFixtureCpp, libCppA, '-o', advFixtureCppExe,
        ]
      );
      run(advFixtureCppExe, []);
    }

    const cmakeStatus = verifyCmake('cpp', cmakePath, ctestPath);

    report.languages.cpp = { status: 'PASSED', artifactBytes: libBytes, cmake: cmakeStatus, details: testOut || 'CMake/CTest PASSED' };
    console.log(`C++17 Library: PASSED (libalgolens_cpp.a=${libBytes || 'cmake'} bytes, CMake=${cmakeStatus})`);
  }

  if (selectedLangs.includes('python')) {
    stage = 'Python unittest and example';
    console.log('\n=== 4. PYTHON 3 STANDALONE PACKAGE (algolens) ===');
    const pythonBin = resolveWorkingPython();
    if (!pythonBin) {
      throw new Error('Missing mandatory Python 3 runtime.');
    }
    const pyEnv = { ...process.env, PYTHONPATH: path.join(repoRoot, 'libraries', 'python') };
    run(
      pythonBin,
      ['-B', '-m', 'unittest', 'discover', '-s', path.join(repoRoot, 'libraries', 'python', 'tests'), '-v'],
      { env: pyEnv, showOutput: true }
    );
    run(
      pythonBin,
      ['-B', path.join(repoRoot, 'libraries', 'python', 'examples', 'basic_usage.py')],
      { env: pyEnv }
    );
    const dsFixturePy = path.join(tmpDir, 'test_ds.py');
    run(pythonBin, [path.join(repoRoot, 'scripts', 'data-structure-fixtures.py'), 'python', dsFixturePy]);
    run(pythonBin, ['-B', dsFixturePy], { env: pyEnv });
    const thFixturePy = path.join(tmpDir, 'test_th.py');
    run(pythonBin, [path.join(repoRoot, 'scripts', 'tree-hashing-fixtures.py'), 'python', thFixturePy]);
    run(pythonBin, ['-B', thFixturePy], { env: pyEnv });
    const graphFixturePy = path.join(tmpDir, 'test_graphs.py');
    run(pythonBin, [path.join(repoRoot, 'scripts', 'graph-fixtures.py'), 'python', graphFixturePy]);
    run(pythonBin, ['-B', graphFixturePy], { env: pyEnv });
    const advFixturePy = path.join(tmpDir, 'test_advanced.py');
    run(pythonBin, [path.join(repoRoot, 'scripts', 'advanced-fixtures.py'), 'python', advFixturePy]);
    run(pythonBin, ['-B', advFixturePy], { env: pyEnv });
    report.languages.python = { status: 'PASSED', python: pythonBin };
    console.log('Python 3 Package: PASSED (184/184 algorithms + fixtures)');
  }

  if (selectedLangs.includes('javascript')) {
    stage = 'JavaScript tests and example';
    console.log('\n=== 5. JAVASCRIPT ESM LIBRARY (@algolens/native-js) ===');
    run(process.execPath, ['--test', path.join(repoRoot, 'libraries', 'javascript', 'tests', 'algolens.test.mjs')], {
      showOutput: true,
    });
    run(process.execPath, [path.join(repoRoot, 'libraries', 'javascript', 'examples', 'basic_usage.mjs')]);
    const dsFixtureJs = path.join(tmpDir, 'test_ds.mjs');
    run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'data-structure-fixtures.py'), 'javascript', dsFixtureJs]);
    run(process.execPath, [dsFixtureJs]);
    const thFixtureJs = path.join(tmpDir, 'test_th.mjs');
    run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'tree-hashing-fixtures.py'), 'javascript', thFixtureJs]);
    run(process.execPath, [thFixtureJs]);
    report.languages.javascript = { status: 'PASSED', node: process.version };
    console.log('JavaScript ESM Library: PASSED (184/184 algorithms + fixtures)');
  }

  if (selectedLangs.includes('java')) {
    stage = 'Java toolchain probe';
    console.log('\n=== 6. JAVA 17 STANDALONE LIBRARY (org.algolens JAR) ===');
    const javacPath = commandPath('javac');
    const javaPath = commandPath('java');
    const jarPath = commandPath('jar');
    let javaWorks = Boolean(javacPath && javaPath && jarPath);
    if (javaWorks) {
      try {
        run(javacPath, ['-version']);
        run(javaPath, ['-version']);
      } catch (error) {
        if (requireJava) throw error;
        javaWorks = false;
      }
    }

    if (javaWorks) {
      const stageDir = path.join(tmpDir, 'java_stage');
      const classesDir = path.join(tmpDir, 'java_classes');
      const testClassesDir = path.join(tmpDir, 'java_test_classes');
      const jarFile = path.join(tmpDir, 'algolens-5.0.0.jar');
      const manifestFile = path.join(tmpDir, 'MANIFEST.MF');
      fs.writeFileSync(manifestFile, 'Manifest-Version: 1.0\nImplementation-Title: AlgoLens Native Java Library\nImplementation-Version: 5.0.0\nAutomatic-Module-Name: org.algolens\n', 'utf8');
      fs.mkdirSync(stageDir, { recursive: true });
      fs.mkdirSync(classesDir, { recursive: true });
      fs.mkdirSync(testClassesDir, { recursive: true });

      stage = 'Java source staging';
      run(
        javaPath,
        [
          path.join(repoRoot, 'libraries', 'java', 'tools', 'StageNativeImpls.java'),
          path.join(repoRoot, 'implementations', 'java'),
          stageDir,
        ]
      );

      const stagedSources = collectFiles(stageDir, '.java');
      if (stagedSources.length !== report.contracts.contracts) {
        throw new Error(`Expected ${report.contracts.contracts} staged Java sources, found ${stagedSources.length}`);
      }
      const facadeSources = collectFiles(path.join(repoRoot, 'libraries', 'java', 'src'), '.java');
      const sourceListPath = path.join(tmpDir, 'java_sources.txt');
      const argfile = [...stagedSources, ...facadeSources]
        .map((source) => '"' + source.replaceAll('\\', '/').replaceAll('"', '\\"') + '"')
        .join('\n');
      fs.writeFileSync(sourceListPath, argfile, 'utf8');
      const windowTests = path.join(tmpDir, 'SlidingWindowFixtures.java');
      const stringTests = path.join(tmpDir, 'StringFixtures.java');
      const dsTests = path.join(tmpDir, 'DataStructureFixtures.java');
      const thTests = path.join(tmpDir, 'TreeHashingFixtures.java');
      const advTests = path.join(tmpDir, 'AdvancedFixtures.java');
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'sliding-window-fixtures.py'), 'java', windowTests]);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'string-fixtures.py'), 'java', stringTests]);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'data-structure-fixtures.py'), 'java', dsTests]);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'tree-hashing-fixtures.py'), 'java', thTests]);
      run(resolveWorkingPython(), [path.join(repoRoot, 'scripts', 'advanced-fixtures.py'), 'java', advTests]);
      stage = 'Java 17 compilation and JAR creation';

      run(javacPath, ['-encoding', 'UTF-8', '--release', '17', '-d', classesDir, `@${sourceListPath}`]);
      run(jarPath, ['--create', '--file', jarFile, '--manifest', manifestFile, '-C', classesDir, '.']);
      const jarBytes = fs.statSync(jarFile).size;

      run(
        javacPath,
        [
          '-encoding', 'UTF-8', '--release', '17', '-cp', jarFile, '-d', testClassesDir, windowTests, stringTests, dsTests, thTests, advTests,
          path.join(repoRoot, 'libraries', 'java', 'tests', 'AlgoLensLibraryTest.java'),
          path.join(repoRoot, 'libraries', 'java', 'examples', 'BasicUsage.java'),
        ]
      );

      stage = 'Java JAR runtime tests and example';
      const cpSep = path.delimiter;
      const testOut = run(
        javaPath,
        ['-cp', `${jarFile}${cpSep}${testClassesDir}`, 'org.algolens.tests.AlgoLensLibraryTest']
      ).trim();
      console.log(testOut);
      run(javaPath, ['-cp', jarFile + cpSep + testClassesDir, 'SlidingWindowFixtures']);
      run(javaPath, ['-cp', jarFile + cpSep + testClassesDir, 'StringFixtures']);
      run(javaPath, ['-cp', jarFile + cpSep + testClassesDir, 'DataStructureFixtures']);
      run(javaPath, ['-cp', jarFile + cpSep + testClassesDir, 'TreeHashingFixtures']);
      run(javaPath, ['-cp', jarFile + cpSep + testClassesDir, 'AdvancedFixtures']);
      run(
        javaPath,
        ['-cp', `${jarFile}${cpSep}${testClassesDir}`, 'org.algolens.examples.BasicUsage']
      );

      report.languages.java = { status: 'PASSED', artifactBytes: jarBytes, details: testOut };
      console.log(`Java 17 Library: PASSED (algolens-5.0.0.jar=${jarBytes} bytes)`);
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
} catch (error) {
  console.error(error.message);
  process.exitCode = error.exitStatus ?? 1;
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
