#!/usr/bin/env node
/**
 * Local Production-Preview Browser Performance & Acceptance Audit (P02.1)
 * Requires `dist/` (`npm run build`) and local Chrome or Microsoft Edge.
 * Separately measures unauthenticated startup (/ -> /login or unavailable guard)
 * and, when public Supabase build config is present, mocked authenticated dashboard/workspace acceptance.
 */

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

function findBrowser() {
  for (const p of CHROME_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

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
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(msg.error.message));
          else entry.resolve(msg.result);
        }
      } else if (msg.method) {
        const handlers = this.events.get(msg.method);
        if (handlers) {
          for (const h of handlers) h(msg.params);
        }
      }
    });
  }

  on(method, handler) {
    if (!this.events.has(method)) this.events.set(method, new Set());
    this.events.get(method).add(handler);
    return () => this.events.get(method)?.delete(handler);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Eval exception');
    }
    return res.result?.value;
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function terminateTree(proc) {
  if (!proc?.pid) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      proc.kill('SIGKILL');
    }
  } catch {
    // ignore
  }
}

function makeFakeJwt(payloadObj) {
  const b64 = (obj) =>
    Buffer.from(JSON.stringify(obj), 'utf8')
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payloadObj)}.sig`;
}

async function main() {
  if (!fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'))) {
    console.error('[perf-audit] dist/index.html missing. Run `npm run build` first.');
    process.exit(1);
  }

  const browserBin = findBrowser();
  if (!browserBin) {
    console.error('[perf-audit] FAILED: No local Chrome/Chromium/Edge binary found.');
    process.exit(1);
  }

  const previewPort = 4181;
  const cdpPort = 9231;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'algolens-perf-'));

  const viteCli = path.resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
  const preview = spawn(process.execPath, [viteCli, 'preview', '--port', String(previewPort), '--strictPort'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const baseUrl = `http://localhost:${previewPort}/`;
  let previewReady = false;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(baseUrl);
      if (r.ok) {
        previewReady = true;
        break;
      }
    } catch {
      await sleep(200);
    }
  }
  if (!previewReady) {
    terminateTree(preview);
    throw new Error('Vite preview server failed to start.');
  }

  const chrome = spawn(
    browserBin,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let client;
  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        const page = targets.find((t) => t.type === 'page');
        if (page?.webSocketDebuggerUrl) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        await sleep(200);
      }
    }
    if (!wsUrl) throw new Error('Timed out connecting to Chrome CDP.');

    client = new CDPClient(wsUrl);
    await client.ready;
    await client.send('Page.enable');
    await client.send('Network.enable');
    await client.send('Runtime.enable');
    await client.send('Performance.enable');
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await client.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        window.__algolensPerf = { lcp: 0, cls: 0, fcp: 0, longTasks: [] };
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              window.__algolensPerf.lcp = Math.max(window.__algolensPerf.lcp, entry.startTime);
            }
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__algolensPerf.cls += entry.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.name === 'first-contentful-paint') window.__algolensPerf.fcp = entry.startTime;
            }
          }).observe({ type: 'paint', buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              window.__algolensPerf.longTasks.push({ start: Math.round(entry.startTime), duration: Math.round(entry.duration) });
            }
          }).observe({ type: 'longtask', buffered: true });
        } catch (e) {}
      `,
    });

    const requestedUrls = [];
    const consoleErrors = [];
    const pageErrors = [];

    client.on('Network.requestWillBeSent', (p) => {
      requestedUrls.push(p.request.url);
    });
    client.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        consoleErrors.push(p.args.map((a) => a.value ?? a.description).join(' '));
      }
    });
    client.on('Runtime.exceptionThrown', (p) => {
      pageErrors.push(p.exceptionDetails?.text || 'Exception');
    });

    // 1. Unauthenticated Cold Startup (/ -> auth gate, zero protected dashboard or Monaco/WASM)
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    requestedUrls.length = 0;
    await client.send('Page.navigate', { url: baseUrl });
    await sleep(1400);

    const cold = await client.eval(`({
      perf: window.__algolensPerf,
      hash: window.location.hash,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      h1: document.querySelector('h1')?.textContent?.trim() || '',
      hasDashboardCard: Boolean(document.querySelector('[data-testid="continue-learning-card"]')),
      hasGuestLink: Array.from(document.querySelectorAll('a,button')).some(el => /continue as guest/i.test(el.textContent || '')),
      resources: performance.getEntriesByType('resource').map(r => ({
        name: r.name.split('/').pop(),
        decodedBodySize: r.decodedBodySize,
        encodedBodySize: r.encodedBodySize,
      }))
    })`);

    const coldJs = cold.resources.filter((r) => r.name.endsWith('.js'));
    const coldCss = cold.resources.filter((r) => r.name.endsWith('.css'));
    const deferredOnUnauthStartup = requestedUrls.filter((u) => /monaco|supabase|wasm/i.test(u));

    // 2. Warm Unauthenticated Startup
    await client.send('Network.setCacheDisabled', { cacheDisabled: false });
    await client.send('Page.reload', { ignoreCache: false });
    await sleep(900);
    const warmPerf = await client.eval(`window.__algolensPerf`);

    // 3. Public Privacy route + 5 responsive viewport checks on public auth surface
    await client.eval(`window.location.hash = '#/privacy'`);
    await sleep(450);
    const privacyTitle = await client.eval(`document.querySelector('h1')?.textContent?.trim() || ''`);

    await client.eval(`window.location.hash = '#/login'`);
    await sleep(450);
    const viewports = [
      { width: 1920, height: 1080, mobile: false },
      { width: 1440, height: 900, mobile: false },
      { width: 1280, height: 720, mobile: false },
      { width: 768, height: 1024, mobile: false },
      { width: 390, height: 844, mobile: true },
    ];
    const viewportResults = [];
    for (const vp of viewports) {
      await client.send('Emulation.setDeviceMetricsOverride', { ...vp, deviceScaleFactor: 1 });
      await sleep(180);
      const overflow = await client.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`);
      viewportResults.push({ viewport: `${vp.width}x${vp.height}`, overflow });
    }
    await client.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    // Check reduced motion media emulation
    await client.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await sleep(120);
    const reducedMediaActive = await client.eval(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`);

    // 4. Mocked Authenticated Session Audit (only when Supabase URL is configured in dist)
    let authenticatedAudit = null;
    const isAuthConfigured = await client.eval(`!document.body.innerText.includes('Authentication service is not configured')`);
    if (isAuthConfigured) {
      const mockJwt = makeFakeJwt({
        sub: 'cdp-audit-user',
        aud: 'authenticated',
        role: 'authenticated',
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
      const mockSession = {
        access_token: mockJwt,
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: 'mock-refresh-token',
        user: {
          id: 'cdp-audit-user',
          aud: 'authenticated',
          role: 'authenticated',
          email: 'audit@example.invalid',
          email_confirmed_at: '2026-12-09T00:00:00Z',
          user_metadata: { display_name: 'Audit Learner' },
        },
      };

      // Intercept external Supabase network calls in CDP so zero live backend requests occur
      await client.send('Fetch.enable', { patterns: [{ urlPattern: '*supabase.co*' }] });
      client.on('Fetch.requestPaused', async (req) => {
        const corsHeaders = [
          { name: 'Content-Type', value: 'application/json' },
          { name: 'Access-Control-Allow-Origin', value: '*' },
          { name: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { name: 'Access-Control-Allow-Headers', value: 'authorization, x-client-info, apikey, content-type, x-supabase-api-version' },
        ];
        if (req.request.method === 'OPTIONS') {
          await client.send('Fetch.fulfillRequest', {
            requestId: req.requestId,
            responseCode: 204,
            responseHeaders: corsHeaders,
          }).catch(() => {});
          return;
        }
        const url = req.request.url;
        let body = '[]';
        if (url.includes('/auth/v1/token')) {
          body = JSON.stringify(mockSession);
        } else if (url.includes('/auth/v1/user')) {
          body = JSON.stringify(mockSession.user);
        } else if (url.includes('/rest/v1/profiles') || url.includes('/rest/v1/user_preferences')) {
          body = 'null';
        }
        await client.send('Fetch.fulfillRequest', {
          requestId: req.requestId,
          responseCode: 200,
          responseHeaders: corsHeaders,
          body: Buffer.from(body).toString('base64'),
        }).catch(() => {});
      });

      // Sign in cleanly through LoginPage form against CDP Fetch interceptor
      await client.eval(`
        (() => {
          const emailEl = document.getElementById('login-email');
          const pwdEl = document.getElementById('login-password');
          const setVal = (el, val) => {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(el, val);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          };
          if (emailEl && pwdEl) {
            setVal(emailEl, 'audit@example.invalid');
            setVal(pwdEl, 'correct-horse-battery');
          }
        })()
      `);
      await sleep(100);
      await client.eval(`document.querySelector('form button[type="submit"]')?.click()`);
      await sleep(2200);

      const authHash = await client.eval(`window.location.hash`);
      const dashHeading = await client.eval(`document.querySelector('h1')?.textContent?.trim() || ''`);
      const hasContinueCard = await client.eval(`Boolean(document.querySelector('[data-testid="continue-learning-card"]'))`);
      const hasCalendar = await client.eval(`Boolean(document.querySelector('[data-testid="monthly-activity-calendar"]'))`);

      // Traverse authenticated dedicated pages & workspaces across all 10 categories
      const authRoutes = [
        '#/dashboard',
        '#/algorithms',
        '#/learning',
        '#/resources',
        '#/labs',
        '#/compare',
        '#/saved',
        '#/settings',
        '#/help',
        '#/workspace/sorting/quick-sort-hoare',
        '#/workspace/searching/binary-search-iterative',
        '#/workspace/trees/avl-tree-insertion',
        '#/workspace/graphs/dijkstra',
        '#/workspace/advanced/n-queens',
      ];

      const authRouteResults = [];
      for (const hash of authRoutes) {
        await client.eval(`window.location.hash = ${JSON.stringify(hash)}`);
        await sleep(500);
        const st = await client.eval(`({
          h1: document.querySelector('h1')?.textContent?.trim() || '',
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        })`);
        authRouteResults.push({ route: hash, overflow: st.overflow, h1: st.h1 });
      }

      const monacoBeforeSource = requestedUrls.some((u) => /monaco/i.test(u));
      await client.eval(`window.location.hash = '#/workspace/sorting/bubble-sort'`);
      await sleep(450);
      await client.eval(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Source')?.click()`);
      await sleep(900);
      const monacoAfterSource = requestedUrls.some((u) => /monaco/i.test(u));

      await client.send('HeapProfiler.enable');
      await client.send('HeapProfiler.collectGarbage');
      const heapBefore = (await client.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0;
      const cycle = [
        '#/workspace/sorting/bubble-sort',
        '#/workspace/searching/binary-search-iterative',
        '#/workspace/trees/avl-tree-insertion',
        '#/workspace/graphs/dijkstra',
        '#/workspace/advanced/n-queens',
      ];
      for (let i = 0; i < 50; i++) {
        await client.eval(`window.location.hash = ${JSON.stringify(cycle[i % cycle.length])}`);
        await sleep(40);
      }
      await sleep(250);
      await client.send('HeapProfiler.collectGarbage');
      const heapAfter = (await client.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0;

      authenticatedAudit = {
        status: hasContinueCard ? 'VERIFIED' : 'AUTH_REDIRECT_FAILED',
        landedHash: authHash,
        dashboardHeading: dashHeading,
        hasContinueCard,
        hasCalendar,
        routesVisited: authRouteResults.length,
        anyRouteOverflow: authRouteResults.some((r) => r.overflow),
        allRoutesHaveHeading: authRouteResults.every((r) => Boolean(r.h1)),
        deferredMonaco: { beforeSourceTab: monacoBeforeSource, afterSourceTab: monacoAfterSource },
        memoryStability50Transitions: {
          heapBeforeMb: Number((heapBefore / (1024 * 1024)).toFixed(2)),
          heapAfterMb: Number((heapAfter / (1024 * 1024)).toFixed(2)),
          deltaMb: Number(((heapAfter - heapBefore) / (1024 * 1024)).toFixed(2)),
        },
      };
    } else {
      authenticatedAudit = { status: 'SKIPPED_UNCONFIGURED_SUPABASE_IN_DIST' };
    }

    const summary = {
      unauthenticatedStartup: {
        requestCount: cold.resources.length + 1,
        jsFiles: coldJs.map((f) => `${f.name} (${(f.decodedBodySize / 1024).toFixed(2)} kB raw / ${(f.encodedBodySize / 1024).toFixed(2)} kB gz)`),
        totalInitialJsRawKb: Number((coldJs.reduce((s, r) => s + r.decodedBodySize, 0) / 1024).toFixed(2)),
        totalInitialJsEncodedKb: Number((coldJs.reduce((s, r) => s + r.encodedBodySize, 0) / 1024).toFixed(2)),
        cssFiles: coldCss.map((f) => `${f.name} (${(f.decodedBodySize / 1024).toFixed(2)} kB)`),
        fcpMs: Math.round(cold.perf.fcp),
        lcpMs: Math.round(cold.perf.lcp),
        cls: Number(cold.perf.cls.toFixed(4)),
        longTasks: cold.perf.longTasks,
        overflow: cold.overflow,
        hash: cold.hash,
        heading: cold.h1,
        protectedDashboardFlashed: cold.hasDashboardCard,
        hasContinueAsGuest: cold.hasGuestLink,
        deferredOnUnauthStartup,
      },
      warmUnauthenticatedStartup: {
        fcpMs: Math.round(warmPerf.fcp),
        lcpMs: Math.round(warmPerf.lcp),
        cls: Number(warmPerf.cls.toFixed(4)),
      },
      publicPrivacyHeading: privacyTitle,
      viewports: viewportResults,
      reducedMediaActive,
      authenticatedAudit,
      consoleErrors,
      pageErrors,
    };

    console.log(JSON.stringify(summary, null, 2));

    if (
      consoleErrors.length > 0 ||
      pageErrors.length > 0 ||
      cold.hasDashboardCard ||
      cold.hasGuestLink ||
      deferredOnUnauthStartup.length > 0 ||
      viewportResults.some((v) => v.overflow) ||
      authenticatedAudit.status === 'AUTH_REDIRECT_FAILED' ||
      authenticatedAudit.anyRouteOverflow ||
      authenticatedAudit.allRoutesHaveHeading === false
    ) {
      process.exitCode = 1;
    }
  } finally {
    client?.close();
    terminateTree(chrome);
    terminateTree(preview);
    await sleep(300);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore Windows lock cleanup
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
