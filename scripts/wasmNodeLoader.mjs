import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function resolveNodeWasmPaths(wasmDir = path.resolve(process.cwd(), 'public', 'wasm')) {
  const manifestPath = path.join(wasmDir, 'manifest.json');
  const modulePath = path.join(wasmDir, 'algolens_wasm.js');
  const binaryPath = path.join(wasmDir, 'algolens_wasm.wasm');
  return {
    wasmDir,
    manifestPath,
    modulePath,
    binaryPath,
    moduleFileUrl: pathToFileURL(modulePath).href,
  };
}

export function createNodeWasmRuntimeOptions(wasmDir = path.resolve(process.cwd(), 'public', 'wasm')) {
  const paths = resolveNodeWasmPaths(wasmDir);

  return {
    baseUrl: `${pathToFileURL(wasmDir).href}/`,
    fetchImpl: null,
    async manifestLoader() {
      await access(paths.manifestPath);
      const raw = await readFile(paths.manifestPath, 'utf8');
      return JSON.parse(raw);
    },
    async moduleLoader() {
      await access(paths.modulePath);
      await access(paths.binaryPath);
      const wasmBinary = new Uint8Array(await readFile(paths.binaryPath));
      let imported;
      try {
        imported = await import(/* @vite-ignore */ paths.moduleFileUrl);
      } catch {
        // Vitest's vite-node runner serves external/project paths via Vite's /@fs/ prefix
        const fsUrl = `/@fs/${paths.modulePath.replace(/\\/g, '/')}`;
        imported = await import(/* @vite-ignore */ fsUrl);
      }
      const factory = imported?.default;
      if (typeof factory !== 'function') {
        throw new Error(`WASM ES module (${paths.moduleFileUrl}) did not export a default Emscripten factory.`);
      }
      return factory({
        wasmBinary,
        locateFile(file) {
          if (file.endsWith('.wasm')) return paths.binaryPath;
          return file;
        },
      });
    },
  };
}
