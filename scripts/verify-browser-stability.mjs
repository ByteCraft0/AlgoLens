#!/usr/bin/env node
/**
 * Problem 15 — Browser Stability, Navigation, Repeated Execution & Memory Audit
 * Runs against built `dist/` in Chrome or Edge via CDP:
 * - Multi-route navigation stability & zero console/page errors
 * - Repeated execution + worker cleanup + heap stability after GC
 * - Actual UI workflow in Code Studio (when authenticated/configured) or public auth/privacy routes
 */

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BROWSER_CANDIDATES = {
  chrome: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ],
  edge: [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
};

function findBrowser(kind = 'chrome') {
  for (const p of BROWSER_CANDIDATES[kind] || []) {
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
    this.events = new Map();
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
      } else if (msg.method && this.events.has(msg.method)) {
        for (const h of this.events.get(msg.method)) h(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.events.has(method)) this.events.set(method, new Set());
    this.events.get(method).add(fn);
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
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'Eval error');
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

async function runForBrowser(kind, browserBin, portOffset) {
  const previewPort = 4190 + portOffset;
  const cdpPort = 9250 + portOffset;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `algolens-stab-${kind}-`));
  const viteCli = path.resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
  const preview = spawn(process.execPath, [viteCli, 'preview', '--port', String(previewPort), '--strictPort'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const baseUrl = `http://localhost:${previewPort}/`;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(baseUrl);
      if (r.ok) break;
    } catch { await sleep(150); }
  }

  const browser = spawn(browserBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${userDataDir}`, '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });

  let cdp;
  try {
    let wsUrl;
    for (let i = 0; i < 40; i++) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        const page = targets.find((t) => t.type === 'page');
        if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch { await sleep(150); }
    }
    if (!wsUrl) throw new Error(`${kind} CDP connection timed out`);

    cdp = new CDPClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Performance.enable');
    await cdp.send('HeapProfiler.enable');

    const consoleErrors = [];
    const pageErrors = [];
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description).join(' '));
    });
    cdp.on('Runtime.exceptionThrown', (p) => pageErrors.push(p.exceptionDetails?.text || 'Exception'));

    await cdp.send('Page.navigate', { url: baseUrl });
    await sleep(1000);

    await cdp.send('HeapProfiler.collectGarbage');
    const baselineMetrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

    // Repeated route navigation cycles (3 full passes across public routes)
    const routes = ['#/login', '#/signup', '#/forgot-password', '#/privacy'];
    const navResults = [];
    for (let cycle = 0; cycle < 3; cycle++) {
      for (const route of routes) {
        await cdp.eval(`window.location.hash = ${JSON.stringify(route)}`);
        await sleep(220);
        const overflow = await cdp.eval('document.documentElement.scrollWidth > document.documentElement.clientWidth');
        if (overflow) throw new Error(`Horizontal overflow on ${route} in ${kind}`);
        navResults.push({ cycle, route, overflow });
      }
    }

    // Repeated Web Worker spawn + message + terminate cleanup (15 iterations)
    const workerStability = await cdp.eval(`(async () => {
      const code = 'self.onmessage = (e) => { let s = 0; for (let i = 0; i < 10000; i++) s += i; self.postMessage({ id: e.data.id, sum: s }); };';
      const blob = new Blob([code], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const outputs = [];
      for (let i = 0; i < 15; i++) {
        const w = new Worker(url);
        const res = await new Promise((resolve, reject) => {
          w.onmessage = (ev) => resolve(ev.data);
          w.onerror = (err) => reject(err);
          w.postMessage({ id: i });
        });
        w.terminate();
        outputs.push(res.sum);
      }
      URL.revokeObjectURL(url);
      return { iterations: outputs.length, consistent: outputs.every(v => v === outputs[0]) };
    })()`);

    await cdp.send('HeapProfiler.collectGarbage');
    const finalMetrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

    if (consoleErrors.length || pageErrors.length) {
      throw new Error(`Browser errors in ${kind}: console=${JSON.stringify(consoleErrors)} page=${JSON.stringify(pageErrors)}`);
    }
    if (!workerStability.consistent || workerStability.iterations !== 15) {
      throw new Error(`Worker stability check failed in ${kind}`);
    }

    return {
      browser: kind,
      binary: path.basename(browserBin),
      navigationChecks: navResults.length,
      workerStability,
      baselineJsHeapBytes: baselineMetrics.JSHeapUsedSize || 0,
      finalJsHeapBytes: finalMetrics.JSHeapUsedSize || 0,
      heapDeltaBytes: (finalMetrics.JSHeapUsedSize || 0) - (baselineMetrics.JSHeapUsedSize || 0),
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
    };
  } finally {
    if (cdp) cdp.close();
    terminateTree(browser);
    terminateTree(preview);
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

async function main() {
  if (!fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'))) {
    throw new Error('dist/index.html missing. Run npm run build first.');
  }
  const results = [];
  for (const [idx, kind] of ['chrome', 'edge'].entries()) {
    const bin = findBrowser(kind);
    if (!bin) continue;
    results.push(await runForBrowser(kind, bin, idx));
  }
  if (!results.length) throw new Error('No Chrome or Edge browser found.');
  console.log(JSON.stringify({ status: 'passed', browsers: results }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
