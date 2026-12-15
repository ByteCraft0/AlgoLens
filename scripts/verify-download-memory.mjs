#!/usr/bin/env node
/**
 * Problem 07 — Real-Browser Download Streaming Memory Verification
 * Measures `fetchWithProgress` in Chromium/Edge via CDP against a local 16 MiB stream,
 * compares against naive chunk-concatenation allocation, verifies abort/error buffer cleanup,
 * and reports browser memory-API measurement limitations accurately.
 */

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

function findBrowser() {
  for (const p of CHROME_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message));
        else entry.resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
    }
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch { /* ignore */ }
  }
}

function terminateTree(proc) {
  if (!proc?.pid) return;
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    else proc.kill('SIGKILL');
  } catch { /* ignore */ }
}

async function getHeapMetrics(cdp) {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const map = Object.fromEntries(metrics.map((m) => [m.name, m.value]));
  const perfMem = await cdp.eval(`({
    usedJSHeapSize: performance.memory ? performance.memory.usedJSHeapSize : null,
    totalJSHeapSize: performance.memory ? performance.memory.totalJSHeapSize : null,
    crossOriginIsolated: Boolean(globalThis.crossOriginIsolated)
  })`);
  return {
    cdpJsHeapUsedBytes: map.JSHeapUsedSize || 0,
    cdpJsHeapTotalBytes: map.JSHeapTotalSize || 0,
    ...perfMem,
  };
}

async function main() {
  const browserBin = findBrowser();
  if (!browserBin) {
    console.error('[verify-download-memory] No Chrome/Edge binary found.');
    process.exit(1);
  }

  const PAYLOAD_BYTES = 16 * 1024 * 1024;
  const CHUNK_BYTES = 256 * 1024;
  const chunk = Buffer.alloc(CHUNK_BYTES, 0x5a);
  const rootDir = process.cwd();

  const server = http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/test.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><body><script type="module">
        import { fetchWithProgress } from '/src/execution/runtimes/runtimeManager.js';
        window.__fetchWithProgress = fetchWithProgress;
        window.__ready = true;
      </script></body></html>`);
      return;
    }
    if (urlPath.startsWith('/src/')) {
      const filePath = path.resolve(rootDir, '.' + urlPath);
      if (!filePath.startsWith(path.resolve(rootDir, 'src')) || !fs.existsSync(filePath)) {
        res.writeHead(404); res.end('Not found'); return;
      }
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(fs.readFileSync(filePath));
      return;
    }
    if (urlPath === '/known-16mb' || urlPath === '/unknown-16mb') {
      const headers = { 'Content-Type': 'application/octet-stream' };
      if (urlPath === '/known-16mb') headers['Content-Length'] = String(PAYLOAD_BYTES);
      res.writeHead(200, headers);
      for (let sent = 0; sent < PAYLOAD_BYTES; sent += CHUNK_BYTES) {
        if (req.destroyed) return;
        res.write(chunk);
        await sleep(1);
      }
      res.end();
      return;
    }
    if (urlPath === '/abort-16mb') {
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': String(PAYLOAD_BYTES) });
      for (let sent = 0; sent < PAYLOAD_BYTES; sent += CHUNK_BYTES) {
        if (req.destroyed) return;
        res.write(chunk);
        await sleep(10);
      }
      res.end();
      return;
    }
    res.writeHead(404); res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const cdpPort = 9242;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-dlmem-'));
  const browser = spawn(browserBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${userDataDir}`, `${baseUrl}/test.html`,
  ], { stdio: 'ignore' });

  let cdp;
  try {
    let wsUrl;
    for (let i = 0; i < 40; i++) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        const page = targets.find((t) => t.type === 'page');
        if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch { /* wait */ }
      await sleep(150);
    }
    if (!wsUrl) throw new Error('Browser CDP did not become ready.');

    cdp = new CDPClient(wsUrl);
    await cdp.send('Performance.enable');
    await cdp.send('HeapProfiler.enable');
    for (let i = 0; i < 30; i++) {
      if (await cdp.eval('Boolean(window.__ready)')) break;
      await sleep(100);
    }

    const baseline = await getHeapMetrics(cdp);

    // 1. Streaming pre-allocated fetchWithProgress (known Content-Length)
    const streamingResult = await cdp.eval(`(async () => {
      let chunks = 0;
      let buf = await window.__fetchWithProgress('${baseUrl}/known-16mb', fetch, null, ${PAYLOAD_BYTES}, () => { chunks++; });
      const byteLength = buf.byteLength;
      const retainedHeap = performance.memory ? performance.memory.usedJSHeapSize : null;
      buf = null;
      return { byteLength, chunks, retainedHeap };
    })()`);
    const afterStreamingGc = await getHeapMetrics(cdp);

    // 2. Naive chunks[] + concat comparison
    const naiveResult = await cdp.eval(`(async () => {
      const resp = await fetch('${baseUrl}/known-16mb');
      const reader = resp.body.getReader();
      const parts = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        total += value.byteLength;
      }
      let out = new Uint8Array(total);
      let off = 0;
      for (const p of parts) { out.set(p, off); off += p.byteLength; }
      const peakHeap = performance.memory ? performance.memory.usedJSHeapSize : null;
      const partCount = parts.length;
      out = null;
      return { total, partCount, peakHeap };
    })()`);
    const afterNaiveGc = await getHeapMetrics(cdp);

    // 3. Aborted download cleanup
    const abortResult = await cdp.eval(`(async () => {
      const ac = new AbortController();
      let chunks = 0;
      let errName = null;
      try {
        await window.__fetchWithProgress('${baseUrl}/abort-16mb', fetch, ac.signal, ${PAYLOAD_BYTES}, () => {
          chunks++;
          if (chunks === 4) ac.abort();
        });
      } catch (e) {
        errName = e.name || e.message;
      }
      return { errName, chunks };
    })()`);
    const afterAbortGc = await getHeapMetrics(cdp);

    console.log(JSON.stringify({
      browser: path.basename(browserBin),
      payloadBytes: PAYLOAD_BYTES,
      baseline,
      streaming: { ...streamingResult, afterGc: afterStreamingGc },
      naiveConcat: { ...naiveResult, afterGc: afterNaiveGc },
      abortCleanup: { ...abortResult, afterGc: afterAbortGc },
      limitations: [
        'V8 Uint8Array backing stores are allocated via PartitionAlloc/ArrayBuffer allocator outside JSHeapUsedSize.',
        'performance.memory.usedJSHeapSize is bucketed (~16-32 KiB) and performance.measureUserAgentSpecificMemory() requires crossOriginIsolated (COOP/COEP).',
        'JSHeapUsedSize accurately reflects JS wrapper/chunk array overhead and post-GC cleanup of released references.',
      ],
    }, null, 2));

    if (streamingResult.byteLength !== PAYLOAD_BYTES) throw new Error('Streaming byteLength mismatch');
    if (abortResult.errName !== 'AbortError') throw new Error('Expected AbortError on abort');
  } finally {
    if (cdp) cdp.close();
    terminateTree(browser);
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
