import { spawn, execFile } from 'node:child_process';
import http from 'node:http';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Map();
for (let i = 2; i < process.argv.length; i += 1) {
  if (process.argv[i].startsWith('--')) args.set(process.argv[i].slice(2), process.argv[++i]);
}
const browserPath = args.get('browser-path');
const vitePort = Number(args.get('port') || 5179);
const yowaspDir = args.get('yowasp-dir') ? path.resolve(args.get('yowasp-dir')) : null;
const pyodideDir = args.get('pyodide-dir') ? path.resolve(args.get('pyodide-dir')) : null;
const javaDir = args.get('java-dir') ? path.resolve(args.get('java-dir')) : null;
const hasLocalRuntimes = Boolean(yowaspDir || pyodideDir || javaDir);
if (!browserPath) throw new Error('Pass --browser-path with an installed Chrome or Edge executable.');
if (typeof WebSocket !== 'function') throw new Error('This browser harness requires Node.js with built-in WebSocket support.');

async function getFreePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitFor(check, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await delay(150);
  }
  throw new Error(`${label} timed out after ${timeoutMs} ms${lastError ? `: ${lastError.message}` : '.'}`);
}

function createCdpClient(wsUrl, connectTimeoutMs = 10000) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 0;

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const slot = pending.get(message.id);
    if (!slot) return;
    pending.delete(message.id);
    clearTimeout(slot.timer);
    if (message.error) slot.reject(new Error(message.error.message));
    else slot.resolve(message.result);
  });

  ws.addEventListener('close', () => {
    for (const [id, slot] of pending.entries()) {
      clearTimeout(slot.timer);
      slot.reject(new Error('CDP WebSocket closed before response.'));
      pending.delete(id);
    }
  });

  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      try { ws.close(); } catch { /* ignore */ }
      reject(new Error(`CDP WebSocket connection timed out after ${connectTimeoutMs} ms.`));
    }, connectTimeoutMs);
    ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
    ws.addEventListener('error', (err) => {
      clearTimeout(timer);
      reject(new Error(err?.message || 'CDP WebSocket connection error.'));
    }, { once: true });
  });

  return {
    async send(method, params = {}, timeoutMs = 15000) {
      await ready;
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`CDP command ${method} timed out after ${timeoutMs} ms.`));
        }, timeoutMs);
        pending.set(id, { resolve, reject, timer });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      for (const [id, slot] of pending.entries()) {
        clearTimeout(slot.timer);
        pending.delete(id);
      }
      try { ws.close(); } catch { /* ignore */ }
    },
  };
}

async function terminateProcessTree(proc) {
  if (!proc || proc.exitCode !== null) return;
  try { proc.kill(); } catch { /* ignore */ }
  await Promise.race([new Promise((resolve) => proc.once('exit', resolve)), delay(2000)]);
  if (proc.exitCode === null && process.platform === 'win32' && proc.pid) {
    await new Promise((resolve) => {
      execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { windowsHide: true }, () => resolve());
    });
  }
}

const debuggingPort = await getFreePort();
const internalVitePort = hasLocalRuntimes ? await getFreePort() : vitePort;
const profilePath = path.join(os.tmpdir(), `algolens-runtime-acceptance-${process.pid}-${Date.now()}`);
if (!path.resolve(profilePath).startsWith(path.resolve(os.tmpdir()))) {
  throw new Error('Refusing to create a profile outside the temporary directory.');
}
await fs.mkdir(profilePath, { recursive: false });

let assetProxy = null;
if (hasLocalRuntimes) {
  const mimeFor = (name) =>
    name.endsWith('.wasm') ? 'application/wasm'
      : name.endsWith('.js') ? 'application/javascript'
        : name.endsWith('.json') ? 'application/json'
          : name.endsWith('.zip') ? 'application/zip'
            : name.endsWith('.tar') ? 'application/x-tar'
              : 'application/octet-stream';

  const resolveRuntimeFile = (rel) => {
    const clean = rel.replace(/^\/+/, '');
    if (clean.includes('..') || clean.includes('\\')) return null;
    if (clean.startsWith('teavm/') && javaDir) {
      const target = path.resolve(javaDir, clean);
      return target.startsWith(javaDir) ? target : null;
    }
    if ((clean.startsWith('pyodide') || clean === 'python_stdlib.zip') && pyodideDir) {
      const target = path.resolve(pyodideDir, clean);
      return target.startsWith(pyodideDir) ? target : null;
    }
    if (yowaspDir) {
      const target = path.resolve(yowaspDir, clean);
      return target.startsWith(yowaspDir) ? target : null;
    }
    return null;
  };

  assetProxy = http.createServer(async (req, res) => {
    const reqUrl = req.url || '/';
    if (reqUrl.startsWith('/__acceptance_runtimes__/')) {
      const rel = reqUrl.slice('/__acceptance_runtimes__/'.length).split('?')[0];
      const target = resolveRuntimeFile(rel);
      if (!target) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      try {
        const data = await fs.readFile(target);
        res.writeHead(200, {
          'Content-Type': mimeFor(target),
          'Content-Length': String(data.byteLength),
          'Cache-Control': 'no-store',
        });
        res.end(data);
      } catch {
        res.writeHead(404).end('Not Found');
      }
      return;
    }

    const proxyReq = http.request(
      {
        hostname: '127.0.0.1',
        port: internalVitePort,
        path: reqUrl,
        method: req.method,
        headers: { ...req.headers, host: `127.0.0.1:${internalVitePort}` },
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );
    proxyReq.on('error', (err) => {
      if (!res.headersSent) res.writeHead(502);
      res.end(String(err.message || err));
    });
    req.pipe(proxyReq);
  });

  await new Promise((resolve, reject) => {
    assetProxy.listen(vitePort, '127.0.0.1', resolve).once('error', reject);
  });
}

const viteEnv = { ...process.env };
if (hasLocalRuntimes) {
  viteEnv.VITE_RUNTIME_ASSETS_BASE_URL = `http://127.0.0.1:${vitePort}/__acceptance_runtimes__/`;
}

const viteEntry = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const vite = spawn(process.execPath, [viteEntry, '--host', '127.0.0.1', '--port', String(internalVitePort), '--strictPort'], {
  cwd: root, windowsHide: true, stdio: 'ignore', env: viteEnv,
});

let browser;
let pageCdp;
let browserCdp;
let exitCode = 1;
try {
  await waitFor(async () => {
    if (vite.exitCode !== null) throw new Error(`Vite exited with code ${vite.exitCode}.`);
    const response = await fetch(`http://127.0.0.1:${vitePort}/scripts/runtime-browser-acceptance.html`, {
      signal: AbortSignal.timeout(3000),
    });
    return response.ok;
  }, 30000, `Vite on 127.0.0.1:${vitePort}`);

  const targetUrl = `http://127.0.0.1:${vitePort}/scripts/runtime-browser-acceptance.html`;
  browser = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--disable-extensions', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${profilePath}`, `--remote-debugging-port=${debuggingPort}`, '--remote-allow-origins=*', targetUrl,
  ], { cwd: root, windowsHide: true, stdio: 'ignore' });

  const browserInfo = await waitFor(async () => {
    if (browser.exitCode !== null) throw new Error(`Browser exited with code ${browser.exitCode}.`);
    const response = await fetch(`http://127.0.0.1:${debuggingPort}/json/version`, { signal: AbortSignal.timeout(3000) });
    return response.ok ? response.json() : null;
  }, 30000, 'isolated browser DevTools endpoint');

  const targets = await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${debuggingPort}/json/list`, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    const items = await response.json();
    return items.find((item) => item.type === 'page' && item.url.startsWith(`http://127.0.0.1:${vitePort}/`)) || null;
  }, 30000, 'runtime acceptance page');

  pageCdp = createCdpClient(targets.webSocketDebuggerUrl, 10000);
  browserCdp = createCdpClient(browserInfo.webSocketDebuggerUrl, 10000);
  await pageCdp.send('Page.enable', {}, 10000);
  await pageCdp.send('Runtime.enable', {}, 10000);
  await pageCdp.send('Page.navigate', { url: targetUrl }, 15000);

  const overallDeadline = Date.now() + 120000;
  let lastReportedCount = -1;
  let lastStep = '';
  let summary = null;

  while (Date.now() < overallDeadline) {
    const evalRes = await pageCdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({
        status: document.documentElement.dataset.acceptanceStatus || 'pending',
        resultsText: document.querySelector('#results')?.textContent || '',
        progress: window.__runtimeHarnessProgress || null,
        errors: window.__runtimeHarnessErrors || [],
      })`,
    }, 5000);

    const state = evalRes?.result?.value;
    if (!state) {
      await delay(200);
      continue;
    }

    const progress = state.progress;
    if (progress && (progress.results.length !== lastReportedCount || progress.currentStep !== lastStep)) {
      lastReportedCount = progress.results.length;
      lastStep = progress.currentStep;
      const latest = progress.results[progress.results.length - 1];
      console.error(`[browser-harness] step=${lastStep} completed=${lastReportedCount}${latest ? ` last=${latest.name}:${latest.status}` : ''}`);
    }

    if (state.status !== 'pending') {
      let parsed = null;
      try { parsed = JSON.parse(state.resultsText); } catch { /* ignore */ }
      summary = parsed || { status: state.status, results: state.resultsText, errors: state.errors };
      break;
    }

    await delay(250);
  }

  if (!summary) {
    const diagRes = await pageCdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({
        status: 'timeout',
        currentStep: window.__runtimeHarnessProgress?.currentStep || 'unknown',
        completedResults: window.__runtimeHarnessProgress?.results || [],
        results: document.querySelector('#results')?.textContent || '',
        errors: window.__runtimeHarnessErrors || [],
      })`,
    }, 5000).catch(() => null);
    summary = diagRes?.result?.value || { status: 'timeout', currentStep: lastStep };
  }

  console.log(`Browser: ${browserInfo.Browser}`);
  console.log(`Profile: isolated temporary profile (removed on exit)`);
  console.log(JSON.stringify(summary, null, 2));
  if (summary.status === 'passed') exitCode = 0;
  else if (summary.status === 'blocked') exitCode = 2;
  else exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  exitCode = 1;
} finally {
  pageCdp?.close();
  if (browserCdp) {
    try { await browserCdp.send('Browser.close', {}, 5000); } catch { /* The browser may already have exited. */ }
    browserCdp.close();
  }
  await terminateProcessTree(browser);
  await terminateProcessTree(vite);
  if (assetProxy) {
    await new Promise((resolve) => assetProxy.close(() => resolve()));
  }
  const resolvedProfile = path.resolve(profilePath);
  const resolvedTemp = path.resolve(os.tmpdir());
  if (resolvedProfile.startsWith(resolvedTemp + path.sep)) {
    await fs.rm(resolvedProfile, { recursive: true, force: true, maxRetries: 6, retryDelay: 300 }).catch(() => {});
  }
}
process.exitCode = exitCode;
