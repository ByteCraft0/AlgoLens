import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { verifyWasmArtifacts } from '../../scripts/verify-wasm-strict.mjs';

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

describe('verify-wasm-strict artifact and checksum validation', () => {
  it('validates matching manifest and checksums.sha256, and rejects missing, malformed, or mismatched artifacts', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-wasm-strict-'));
    try {
      const wasmBytes = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
      const jsBytes = Buffer.from('export default async function createAlgoLensWasm() { return {}; }\n');
      const wasmSha = sha256(wasmBytes);
      const jsSha = sha256(jsBytes);

      fs.writeFileSync(path.join(tmpDir, 'algolens_wasm.wasm'), wasmBytes);
      fs.writeFileSync(path.join(tmpDir, 'algolens_wasm.js'), jsBytes);
      fs.writeFileSync(
        path.join(tmpDir, 'manifest.json'),
        JSON.stringify({ version: '1.5.0', wasmSha256: wasmSha, jsSha256: jsSha })
      );
      fs.writeFileSync(
        path.join(tmpDir, 'checksums.sha256'),
        `${wasmSha}  algolens_wasm.wasm\n${jsSha}  algolens_wasm.js\n`
      );

      const verified = verifyWasmArtifacts(tmpDir);
      expect(verified.wasmSha256).toBe(wasmSha);
      expect(verified.jsSha256).toBe(jsSha);

      // Mismatched jsSha256 in manifest
      fs.writeFileSync(
        path.join(tmpDir, 'manifest.json'),
        JSON.stringify({ version: '1.5.0', wasmSha256: wasmSha, jsSha256: '0'.repeat(64) })
      );
      expect(() => verifyWasmArtifacts(tmpDir)).toThrow(/SHA-256 mismatch for algolens_wasm\.js/);

      // Restore valid manifest, break checksums.sha256 format
      fs.writeFileSync(
        path.join(tmpDir, 'manifest.json'),
        JSON.stringify({ version: '1.5.0', wasmSha256: wasmSha, jsSha256: jsSha })
      );
      fs.writeFileSync(path.join(tmpDir, 'checksums.sha256'), 'not-a-valid-checksum-line\n');
      expect(() => verifyWasmArtifacts(tmpDir)).toThrow(/Malformed line in checksums\.sha256/);

      // Mismatched hash inside checksums.sha256
      fs.writeFileSync(
        path.join(tmpDir, 'checksums.sha256'),
        `${'a'.repeat(64)}  algolens_wasm.wasm\n${jsSha}  algolens_wasm.js\n`
      );
      expect(() => verifyWasmArtifacts(tmpDir)).toThrow(/checksums\.sha256 mismatch for algolens_wasm\.wasm/);

      // Missing artifact
      fs.unlinkSync(path.join(tmpDir, 'checksums.sha256'));
      expect(() => verifyWasmArtifacts(tmpDir)).toThrow(/Missing required WASM artifact/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
