#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? null : process.argv[i + 1] || null;
}

const packageDirArg = arg('package-dir');
if (!packageDirArg) throw new Error('Usage: node scripts/audit-pyodide-distribution.mjs --package-dir <extracted-pyodide-package-directory>');
const packageDir = path.resolve(packageDirArg);
const expectedVersion = '0.27.4';
const metadata = JSON.parse(await fs.readFile(path.join(packageDir, 'package.json'), 'utf8'));
if (metadata.name !== 'pyodide' || metadata.version !== expectedVersion) {
  throw new Error(`Unexpected Pyodide distribution: ${metadata.name}@${metadata.version}; expected pyodide@${expectedVersion}.`);
}

// Pyodide 0.27.4 core loader graph. Packages remain disabled in AlgoLens until a
// package allowlist and all required wheel bytes have their own verified manifest.
const coreAssets = [
  'pyodide.js',
  'pyodide.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
  'package.json',
];
const files = [];
for (const relativePath of coreAssets) {
  const bytes = await fs.readFile(path.join(packageDir, relativePath));
  files.push({ path: relativePath, bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') });
}
const lock = JSON.parse(await fs.readFile(path.join(packageDir, 'pyodide-lock.json'), 'utf8'));
const packageNames = Object.keys(lock.packages || {});
const dynamicPackageFiles = [];
for (const [name, pkg] of Object.entries(lock.packages || {})) {
  if (pkg.file_name) dynamicPackageFiles.push({ name, file: pkg.file_name, sha256: pkg.sha256 || null });
}

const result = {
  package: `${metadata.name}@${metadata.version}`,
  sourceDistributionInspected: true,
  candidateCoreAssetManifest: files,
  lockedPackageCount: packageNames.length,
  lockedPackageAssets: dynamicPackageFiles.length,
  runtimePolicy: 'No Pyodide package downloads are allowed until an explicit package allowlist and independently pinned complete package asset graph are reviewed.',
  reviewRequired: true,
  warning: 'These hashes are candidate values from this local archive. Independently authenticate the exact archive and review the loader dependency graph before pinning any value.',
};
console.log(JSON.stringify(result, null, 2));
process.exitCode = 2;
