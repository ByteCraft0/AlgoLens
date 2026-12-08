import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runNativeCommand } from './native-command.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens packages '));
const destination = process.argv.slice(2).find((arg) => !arg.startsWith('--'));
const python = process.env.ALGOLENS_PYTHON || 'python';
const contract = path.join(root, 'libraries', 'contracts', 'algorithms.json');
const algorithms = JSON.parse(fs.readFileSync(contract, 'utf8')).algorithms;

function copy(relative, target) {
  fs.cpSync(path.join(root, relative), target, {
    recursive: true,
    filter: (source) => path.basename(source) !== '__pycache__',
  });
}

function copyImplementations(language, extension, target) {
  fs.mkdirSync(target, { recursive: true });
  const files = fs.readdirSync(path.join(root, 'implementations', language))
    .filter((name) => name.endsWith(extension));
  assert.equal(files.length, algorithms.length);
  for (const file of files) {
    copy(path.join('implementations', language, file), path.join(target, file));
  }
}

function run(command, args, cwd, stage) {
  return runNativeCommand(command, args, { cwd, stage, showOutput: true });
}

function npm(args, cwd, stage) {
  if (process.platform === 'win32') {
    // Invoke the CLI with Node so paths and arguments never pass through cmd.exe.
    const cli = process.env.npm_execpath ??
      path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    return run(process.execPath, [cli, ...args], cwd, stage);
  }
  return run('npm', args, cwd, stage);
}

function packagePython() {
  const source = path.join(temporary, 'python source');
  const packageDir = path.join(source, 'algolens');
  fs.mkdirSync(source);
  copy('libraries/python/pyproject.toml', path.join(source, 'pyproject.toml'));
  copy('libraries/python/README.md', path.join(source, 'README.md'));
  copy('libraries/python/algolens', packageDir);
  copyImplementations('python', '.py', path.join(packageDir, '_implementations'));
  fs.copyFileSync(contract, path.join(packageDir, 'algorithms.json'));
  const buildFlags = process.argv.includes('--no-build-isolation') ? ['--no-build-isolation'] : [];
  run(python, ['-m', 'pip', 'wheel', '--no-deps', ...buildFlags, source], temporary, 'Build Python wheel');
  const filename = fs.readdirSync(temporary).find((name) => name.endsWith('.whl'));
  assert.ok(filename, 'Python wheel was created');
  const wheel = path.join(temporary, filename);
  const env = path.join(temporary, 'isolated Python');
  run(python, ['-m', 'venv', env], temporary, 'Create isolated Python environment');
  const interpreter = process.platform === 'win32'
    ? path.join(env, 'Scripts', 'python.exe')
    : path.join(env, 'bin', 'python');
  run(interpreter, ['-m', 'pip', 'install', '--no-deps', '--no-index', wheel], env, 'Install Python wheel');
  run(interpreter, ['-I', '-c', `
from algolens import contracts, searching, sorting, strings, two_pointers
from algolens._loader import load_native_module
import algolens
from pathlib import Path
assert Path(algolens.__file__).is_relative_to(Path.cwd())
entries = contracts.load_algorithm_contracts()["algorithms"]
assert len(entries) == 184
for entry in entries:
    category, name = entry["publicApi"]["python"].split(".")[-2:]
    assert callable(getattr(getattr(algolens, category), name)), name
for source in (Path(algolens.__file__).parent / "_implementations").glob("*.py"):
    load_native_module(source.stem)
assert len(list((Path(algolens.__file__).parent / "_implementations").glob("*.py"))) == 184
assert algolens.graphs.dijkstra(3, [(0, 1, 2), (1, 2, 3)], False, 0)[2] == 5
assert algolens.data_structures.balanced_parentheses("{[()]}") is True
assert algolens.trees_hashing.avl_tree_insertion([30, 10, 20], [])["values"] == [10, 20, 30]
assert algolens.trees_hashing.hash_linear_probing(7, [("insert", -5), ("search", -5)])["found"] is True
assert algolens.sliding_window.find_all_anagrams("abab", "ab") == [0, 1, 2]
assert strings.knuth_morris_pratt("aaaaa", "aaa") == [0, 1, 2]
assert strings.manachers_algorithm("babad")["substring"] == "bab"
values = [3, 1, 2]
sorting.bubble_sort(values)
assert values == [1, 2, 3]
assert searching.binary_search_iterative(values, 2) == 1
assert two_pointers.sorted_squares([-3, 0, 2]) == [0, 4, 9]
assert algolens.advanced.fibonacci_dp(10) == 55
assert algolens.advanced.edit_distance("kitten", "sitting") == 3
print("Isolated Python wheel: 184 APIs, 184 implementations and 12 representative calls passed")
`], env, 'Verify installed Python APIs');
  return wheel;
}

function packageJavaScript() {
  const source = path.join(temporary, 'javascript source');
  const src = path.join(source, 'src');
  fs.mkdirSync(source);
  copy('libraries/javascript/src', src);
  copy('libraries/javascript/package.json', path.join(source, 'package.json'));
  copy('libraries/javascript/README.md', path.join(source, 'README.md'));
  copyImplementations('javascript', '.js', path.join(src, 'implementations'));
  fs.mkdirSync(path.join(source, 'contracts'));
  fs.copyFileSync(contract, path.join(source, 'contracts', 'algorithms.json'));
  for (const file of ['sorting.js', 'searching.js', 'twoPointers.js', 'slidingWindow.js', 'strings.js', 'dataStructures.js', 'treesHashing.js', 'graphs.js', 'advanced.js', 'contracts.js']) {
    const staged = path.join(src, file);
    const content = fs.readFileSync(staged, 'utf8')
      .replaceAll('../../../implementations/javascript/', './implementations/')
      .replace("here, '..', '..', 'contracts'", "here, '..', 'contracts'");
    fs.writeFileSync(staged, content);
  }
  npm(['pack', '--ignore-scripts', '--pack-destination', temporary], source, 'Pack JavaScript package');
  const filename = fs.readdirSync(temporary).find((name) => name.endsWith('.tgz'));
  assert.ok(filename, 'JavaScript tarball was created');
  const tarball = path.join(temporary, filename);
  const consumer = path.join(temporary, 'isolated JavaScript');
  fs.mkdirSync(consumer);
  fs.writeFileSync(path.join(consumer, 'package.json'), '{"private":true}');
  npm(['install', '--ignore-scripts', '--offline', '--no-audit', '--no-fund', tarball], consumer, 'Install JavaScript tarball');
  run(process.execPath, ['--input-type=module', '-e', `
import assert from 'node:assert/strict';
import * as api from '@algolens/native-js';
import { bubbleSort } from '@algolens/native-js/sorting';
import { binarySearchIterative } from '@algolens/native-js/searching';
import { sortedSquares } from '@algolens/native-js/two-pointers';
import { knuthMorrisPratt, manachersAlgorithm } from '@algolens/native-js/strings';
import { loadAlgorithmContracts } from '@algolens/native-js/contracts';
const { algorithms } = loadAlgorithmContracts();
assert.equal(new Set(algorithms.map(entry => entry.publicApi.javascript)).size, 184);
for (const entry of algorithms) {
  assert.equal(typeof api[entry.publicApi.javascript], 'function', entry.id);
}
assert.deepEqual(api.dijkstra(3, [[0, 1, 2], [1, 2, 3]], false, 0), [0, 2, 5]);
assert.equal(api.balancedParentheses('{[()]}'), true);
assert.deepEqual(api.avlTreeInsertion([30, 10, 20], []).values, [10, 20, 30]);
assert.equal(api.hashLinearProbing(7, [{ kind: 'insert', key: -5 }, { kind: 'search', key: -5 }]).found, true);
assert.deepEqual(api.findAllAnagrams("abab", "ab"), [0, 1, 2]);
assert.deepEqual(knuthMorrisPratt("aaaaa", "aaa"), [0, 1, 2]);
assert.equal(manachersAlgorithm("babad").substring, "bab");
const values = [3, 1, 2];
bubbleSort(values);
assert.deepEqual(values, [1, 2, 3]);
assert.equal(binarySearchIterative(values, 2), 1);
assert.deepEqual(sortedSquares([-3, 0, 2]), [0, 4, 9]);
assert.equal(api.fibonacciDp(10), 55);
assert.equal(api.editDistance('kitten', 'sitting'), 3);
console.log('Isolated JavaScript tarball: 184 named APIs and 12 representative calls passed');
`], consumer, 'Verify installed ESM APIs');
  return tarball;
}

try {
  const artifacts = [packagePython(), packageJavaScript()];
  if (destination) {
    fs.mkdirSync(destination, { recursive: true });
    for (const artifact of artifacts) fs.copyFileSync(artifact, path.join(destination, path.basename(artifact)));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = error.exitStatus ?? 1;
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
