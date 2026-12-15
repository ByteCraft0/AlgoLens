#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { RUNTIME_MANIFEST, YOWASP_CLANG_VERSION } from '../src/execution/runtimes/runtimeManifest.js';
import { computeYoWaspBundleTransformCandidate } from '../src/execution/runtimes/yowaspBundleTransform.js';

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? null : process.argv[i + 1] || null;
}

const packageDir = path.resolve(arg('package-dir') || '');
if (!arg('package-dir')) throw new Error('Usage: node scripts/audit-yowasp-distribution.mjs --package-dir <extracted-package-directory>');
const metadata = JSON.parse(await fs.readFile(path.join(packageDir, 'package.json'), 'utf8'));
if (metadata.name !== '@yowasp/clang' || metadata.version !== YOWASP_CLANG_VERSION) {
  throw new Error(`Unexpected YoWASP package identity: ${metadata.name}@${metadata.version}; expected @yowasp/clang@${YOWASP_CLANG_VERSION}.`);
}
if (Object.keys(metadata.dependencies || {}).length > 0) {
  throw new Error(`Uninventoried package dependencies remain: ${Object.keys(metadata.dependencies).join(', ')}`);
}

const manifest = RUNTIME_MANIFEST['clang-wasi'];
const genDir = path.join(packageDir, 'gen');
const checked = [];
for (const asset of manifest.assets) {
  const diskPath = path.join(genDir, asset.relativePath);
  const bytes = new Uint8Array(await fs.readFile(diskPath));
  const { verifyAssetIntegrity } = await import('../src/execution/runtimes/runtimeIntegrity.js');
  const verified = await verifyAssetIntegrity(bytes, asset.sha256, asset.bytes);
  if (!verified.ok) throw new Error(`${asset.key}: ${verified.reason}`);
  checked.push({ path: `gen/${asset.relativePath}`, bytes: bytes.byteLength, sha256: verified.actualSha256 });
}

async function walk(dir, prefix = '') {
  const items = await fs.readdir(dir, { withFileTypes: true });
  const result = [];
  for (const item of items) {
    const relative = path.posix.join(prefix, item.name);
    if (item.isDirectory()) result.push(...await walk(path.join(dir, item.name), relative));
    else result.push(relative);
  }
  return result;
}
const expectedExecutable = new Set(manifest.assets.map((asset) => asset.relativePath));
const executableFiles = (await walk(genDir)).filter((file) => /\.(?:js|mjs|cjs|wasm|data|tar|zip)$/i.test(file));
const unexpectedFiles = executableFiles.filter((file) => !expectedExecutable.has(file));
const missingFiles = [...expectedExecutable].filter((file) => !executableFiles.includes(file));
if (unexpectedFiles.length || missingFiles.length) {
  throw new Error(`YoWASP executable asset set differs from the reviewed manifest. Unexpected: ${unexpectedFiles.join(', ') || 'none'}; missing: ${missingFiles.join(', ') || 'none'}.`);
}

const bundleAsset = manifest.assets.find((asset) => asset.key === 'clang/bundle.js');
const original = new Uint8Array(await fs.readFile(path.join(genDir, bundleAsset.relativePath)));
const candidate = await computeYoWaspBundleTransformCandidate(
  original,
  bundleAsset,
  'https://algolens-verified.invalid/clang-wasi/'
);
const result = {
  package: `${metadata.name}@${metadata.version}`,
  sourceDistributionVerified: true,
  assets: checked,
  executableAssetSetVerified: true,
  transformation: {
    replacementCount: candidate.replacementCount,
    originalSha256: candidate.originalSha256,
    transformedCandidateSha256: candidate.transformedSha256,
    independentlyReviewedPin: bundleAsset.transformedSha256 || null,
    reviewRequired: !bundleAsset.transformedSha256,
  },
  compilerWorkerMemory: 'Not bounded by the generated program WASM maximum; worker/process memory remains a separate resource.',
};
console.log(JSON.stringify(result, null, 2));
if (!bundleAsset.transformedSha256) process.exitCode = 2;
else if (bundleAsset.transformedSha256 !== candidate.transformedSha256) {
  throw new Error('The independently reviewed transformed digest does not match the reproducible candidate.');
}
