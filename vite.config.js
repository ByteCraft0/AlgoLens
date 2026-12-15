import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import { validatePublicBuildConfig } from './scripts/public-build-config.mjs';

/**
 * Strips missing upstream sourcemap reference from Monaco Editor's vendored marked.js.
 *
 * Upstream Issue:
 * monaco-editor bundles a pre-built UMD version of marked.js (at monaco-editor/esm/vs/base/common/marked/marked.js)
 * that contains a trailing '//# sourceMappingURL=marked.umd.js.map' comment. However, Microsoft's npm package
 * distribution does not include marked.umd.js.map. When Vite transforms modules, it attempts to load the missing map,
 * emitting a warning: "Sourcemap for .../marked.js points to missing source files".
 *
 * Scope & Safety:
 * - Strictly scoped: Only intercepts requests containing 'monaco-editor' and ending with 'marked.js'.
 * - Safe: Does not modify files on disk in node_modules; performs in-memory string replacement of the single comment.
 * - Targeted: Returns null for all other modules, leaving global sourcemap generation and debugging 100% unaffected.
 * - Offline-safe: Preserves offline Monaco bundling and production builds.
 *
 * Removal Conditions:
 * Remove this plugin when upstream monaco-editor either drops the dangling sourcemap directive or ships marked.umd.js.map.
 */
function monacoSourceMapPlugin() {
  return {
    name: 'monaco-sourcemap-fix',
    enforce: 'pre',
    load(id) {
      if (id.includes('monaco-editor') && id.endsWith('marked.js')) {
        const code = fs.readFileSync(id, 'utf-8');
        return {
          code: code.replace(/\/\/# sourceMappingURL=marked\.umd\.js\.map/, ''),
          map: { mappings: '' },
        };
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [monacoSourceMapPlugin(), react(), {
    name: 'validate-public-build-config',
    apply: 'build',
    configResolved(config) { validatePublicBuildConfig(config.env); },
  }],
  base: process.env.VITE_BASE_PATH || './',
  server: {
    host: 'localhost',
    port: 5173,
    cors: false,
    strictPort: false,
  },
  preview: {
    host: 'localhost',
    port: 4173,
    cors: false,
    strictPort: false,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.js'],
    include: ['src/tests/**/*.{test,spec}.{js,jsx,mjs,cjs}'],
    css: false,
    maxWorkers: 2,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: [
        'src/main.jsx',
        'src/tests/**',
        'libraries/**',
        'implementations/**',
      ],
    },
  },
  worker: {
    format: 'es',
  },
  build: {
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) {
            return 'vendor';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'vendor';
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase';
          }
          if (id.includes('node_modules/monaco-editor/') || id.includes('node_modules/@monaco-editor/')) {
            return 'monaco';
          }
          return undefined;
        },
      },
    },
  },
});
