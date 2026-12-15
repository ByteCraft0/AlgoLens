#!/usr/bin/env node
/**
 * Bundle Budget Verification Script (P02.7)
 * Inspects `dist/index.html` and `dist/assets/*` against AlgoLens P02 performance budgets.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');
const INDEX_HTML = path.join(DIST_DIR, 'index.html');

const BUDGETS = {
  mainAppJsRawKb: 220,
  initialJsRawKb: 400,
  initialJsGzipKb: 110,
  mainCssRawKb: 125,
};

function fileSizes(filePath) {
  const buf = fs.readFileSync(filePath);
  const gz = zlib.gzipSync(buf, { level: 9 });
  return {
    rawBytes: buf.length,
    gzipBytes: gz.length,
    rawKb: Number((buf.length / 1024).toFixed(2)),
    gzipKb: Number((gz.length / 1024).toFixed(2)),
  };
}

function main() {
  if (!fs.existsSync(INDEX_HTML) || !fs.existsSync(ASSETS_DIR)) {
    console.error('[check-bundle-budgets] dist/ not found. Run `npm run build` first.');
    process.exit(1);
  }

  const html = fs.readFileSync(INDEX_HTML, 'utf8');
  const scriptMatches = Array.from(html.matchAll(/src="[^"]*\/assets\/([^"/]+\.js)"/g)).map((m) => m[1]);
  const preloadMatches = Array.from(html.matchAll(/href="[^"]*\/assets\/([^"/]+\.js)"/g)).map((m) => m[1]);
  const cssMatches = Array.from(html.matchAll(/href="[^"]*\/assets\/([^"/]+\.css)"/g)).map((m) => m[1]);

  const initialJsFiles = Array.from(new Set([...scriptMatches, ...preloadMatches]));
  const entryJsFile = scriptMatches.find((f) => f.startsWith('index-')) || scriptMatches[0];
  const mainCssFile = cssMatches.find((f) => f.startsWith('index-')) || cssMatches[0];

  if (!entryJsFile || !mainCssFile) throw new Error('Could not identify the built JS and CSS entries.');
  const entrySizes = fileSizes(path.join(ASSETS_DIR, entryJsFile));
  const cssSizes = fileSizes(path.join(ASSETS_DIR, mainCssFile));

  let initialJsRawKb = 0;
  let initialJsGzipKb = 0;
  const initialBreakdown = [];
  for (const file of initialJsFiles) {
    const s = fileSizes(path.join(ASSETS_DIR, file));
    initialJsRawKb += s.rawKb;
    initialJsGzipKb += s.gzipKb;
    initialBreakdown.push({ file, ...s });
  }
  initialJsRawKb = Number(initialJsRawKb.toFixed(2));
  initialJsGzipKb = Number(initialJsGzipKb.toFixed(2));

  // Verify deferred heavy chunks are NOT in initial HTML preload/entry
  const forbiddenInitial = initialJsFiles.filter((f) =>
    /^(monaco|supabase|wasm|AlgorithmWorkspace|TreeHashWorkspace|GraphWorkspace|AdvancedWorkspace)/i.test(f)
  );

  const allAssets = fs.readdirSync(ASSETS_DIR);
  const monacoAsset = allAssets.find((f) => f.startsWith('monaco-') && f.endsWith('.js'));
  const supabaseAsset = allAssets.find((f) => f.startsWith('supabase-') && f.endsWith('.js'));
  const vendorAsset = allAssets.find((f) => f.startsWith('vendor-') && f.endsWith('.js'));

  const report = {
    mainEntryJs: { file: entryJsFile, ...entrySizes, budgetRawKb: BUDGETS.mainAppJsRawKb, pass: entrySizes.rawKb <= BUDGETS.mainAppJsRawKb },
    initialJsTotal: {
      files: initialBreakdown,
      rawKb: initialJsRawKb,
      gzipKb: initialJsGzipKb,
      budgetRawKb: BUDGETS.initialJsRawKb,
      budgetGzipKb: BUDGETS.initialJsGzipKb,
      passRaw: initialJsRawKb <= BUDGETS.initialJsRawKb,
      passGzip: initialJsGzipKb <= BUDGETS.initialJsGzipKb,
    },
    mainCss: {
      file: mainCssFile,
      ...cssSizes,
      budgetRawKb: BUDGETS.mainCssRawKb,
      pass: cssSizes.rawKb <= BUDGETS.mainCssRawKb,
    },
    deferredChunks: {
      vendor: vendorAsset ? fileSizes(path.join(ASSETS_DIR, vendorAsset)) : null,
      supabase: supabaseAsset ? fileSizes(path.join(ASSETS_DIR, supabaseAsset)) : null,
      monaco: monacoAsset ? fileSizes(path.join(ASSETS_DIR, monacoAsset)) : null,
    },
    forbiddenInitialChunks: forbiddenInitial,
    totalAssetFiles: allAssets.length,
  };

  console.log(JSON.stringify(report, null, 2));

  const hardFailures = [];
  if (!report.mainEntryJs.pass) {
    hardFailures.push(`Main entry JS (${entrySizes.rawKb} kB) exceeded ${BUDGETS.mainAppJsRawKb} kB`);
  }
  if (!report.initialJsTotal.passRaw) {
    hardFailures.push(`Initial JS raw (${initialJsRawKb} kB) exceeded ${BUDGETS.initialJsRawKb} kB`);
  }
  if (!report.initialJsTotal.passGzip) {
    hardFailures.push(`Initial JS gzip (${initialJsGzipKb} kB) exceeded ${BUDGETS.initialJsGzipKb} kB`);
  }
  if (forbiddenInitial.length > 0) {
    hardFailures.push(`Deferred chunks leaked into initial HTML: ${forbiddenInitial.join(', ')}`);
  }
  if (process.argv.includes('--strict-css') && !report.mainCss.pass) {
    hardFailures.push(`Main CSS (${cssSizes.rawKb} kB) exceeded ${BUDGETS.mainCssRawKb} kB`);
  } else if (!report.mainCss.pass) {
    console.warn(`[check-bundle-budgets] Note: Main CSS is ${cssSizes.rawKb} kB raw (${cssSizes.gzipKb} kB gzip) vs ${BUDGETS.mainCssRawKb} kB raw target (dual-theme Tailwind utilities).`);
  }

  if (hardFailures.length > 0) {
    console.error('[check-bundle-budgets] FAILED:\n - ' + hardFailures.join('\n - '));
    process.exit(1);
  }
  console.log('[check-bundle-budgets] Core JS & deferred isolation budgets PASSED.');
}

main();
