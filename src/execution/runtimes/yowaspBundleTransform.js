import { computeSha256Hex, verifyAssetIntegrity } from './runtimeIntegrity.js';

/** Derive a review candidate from source bytes that match the existing upstream pin. */
export async function computeYoWaspBundleTransformCandidate(bytes, asset, syntheticBase) {
  const source = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const originalCheck = await verifyAssetIntegrity(source, asset.sha256, asset.bytes);
  if (!originalCheck.ok) {
    throw new Error(`Refusing to transform unverified YoWASP bundle: ${originalCheck.reason}`);
  }

  const text = new TextDecoder('utf-8', { fatal: true }).decode(source);
  const urlPattern = /\bimport\.meta\.url\b/g;
  const matchCount = [...text.matchAll(urlPattern)].length;
  if (matchCount === 0 || !/^https:\/\/algolens-verified\.invalid\//.test(syntheticBase)) {
    throw new Error('YoWASP bundle URL transformation did not match the pinned format.');
  }

  const transformed = new TextEncoder().encode(
    text.replace(urlPattern, JSON.stringify(`${syntheticBase.replace(/\/$/, '')}/bundle.js`))
  );
  const transformedSha256 = await computeSha256Hex(transformed);
  return {
    originalSha256: originalCheck.actualSha256,
    transformedSha256,
    replacementCount: matchCount,
    bytes: transformed,
  };
}

/** Verify original and independently pinned transformed bytes before execution. */
export async function transformVerifiedYoWaspBundle(bytes, asset, syntheticBase) {
  if (!/^[a-f0-9]{64}$/.test(String(asset?.transformedSha256 || ''))) {
    throw new Error('No independent transformed YoWASP SHA-256 digest is pinned; C/C++ execution remains disabled.');
  }
  const candidate = await computeYoWaspBundleTransformCandidate(bytes, asset, syntheticBase);
  if (candidate.transformedSha256 !== asset.transformedSha256) {
    throw new Error('Transformed YoWASP bundle failed its independently pinned SHA-256 check.');
  }
  return candidate;
}
