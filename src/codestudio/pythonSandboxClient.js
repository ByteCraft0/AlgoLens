/**
 * @file pythonSandboxClient.js
 * Isolated Python 3 WebAssembly (Pyodide v0.27.4) execution client for P07.3 Developer Studio.
 *
 * Security & Isolation Architecture:
 * - Runs inside a hidden <iframe sandbox="allow-scripts"> (opaque null origin, NO allow-same-origin).
 * - Cannot access parent DOM, Supabase auth session, cookies, localStorage, sessionStorage, or indexedDB.
 * - Strict CSP in srcdoc restricts script/connect origins exclusively to pinned Pyodide 0.27.4 CDN.
 * - Locks down fetch/XHR/WebSocket/EventSource/sendBeacon immediately after Pyodide initialization.
 * - Externally enforced wall-clock execution timeout & cancellation via iframe destruction.
 * - Lazy-initialized ONLY when Python execution is explicitly requested.
 */

export const PYODIDE_VERSION = '0.27.4';
export const PYODIDE_CDN_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export const PYTHON_LIMITS = Object.freeze({
  MAX_SOURCE_LENGTH: 12000,
  MAX_INPUT_SIZE: 2000,
  MAX_OUTPUT_LINES: 200,
  MAX_OUTPUT_CHARS: 16384,
  MAX_RECURSION_DEPTH: 64,
  INIT_TIMEOUT_MS: 45000,
  EXEC_TIMEOUT_MS: 5000,
});

export const PYTHON_RUNTIME_STATUS = Object.freeze({
  IDLE: 'idle',
  INITIALIZING: 'initializing',
  READY: 'ready',
  RUNNING: 'running',
  ERROR: 'error',
});

function buildSandboxSrcdoc() {
  const csp = [
    "default-src 'none'",
    `script-src 'unsafe-inline' 'wasm-unsafe-eval' ${PYODIDE_CDN_BASE}`,
    `connect-src ${PYODIDE_CDN_BASE}`,
  ].join('; ');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="${csp}" />
</head>
<body>
<script>
(function () {
  var pyodide = null;
  var initPromise = null;
  var channelId = '';

  function post(msg) {
    window.parent.postMessage(Object.assign({ __algolensPython: true, channelId: channelId }, msg), '*');
  }

  function lockDownNetwork() {
    var blocked = function () {
      return Promise.reject(new Error('Network access is disabled in AlgoLens Python Sandbox.'));
    };
    try { window.fetch = blocked; } catch (_) {}
    try {
      window.XMLHttpRequest = function () {
        throw new Error('XMLHttpRequest is disabled in AlgoLens Python Sandbox.');
      };
    } catch (_) {}
    try {
      window.WebSocket = function () {
        throw new Error('WebSocket is disabled in AlgoLens Python Sandbox.');
      };
    } catch (_) {}
    try {
      window.EventSource = function () {
        throw new Error('EventSource is disabled in AlgoLens Python Sandbox.');
      };
    } catch (_) {}
    try {
      if (navigator && typeof navigator.sendBeacon === 'function') {
        navigator.sendBeacon = function () { return false; };
      }
    } catch (_) {}
  }

  function ensurePyodide() {
    if (pyodide) return Promise.resolve(pyodide);
    if (initPromise) return initPromise;

    initPromise = new Promise(function (resolve, reject) {
      var t0 = performance.now();
      var script = document.createElement('script');
      script.src = '${PYODIDE_CDN_BASE}pyodide.js';
      script.onload = async function () {
        try {
          pyodide = await window.loadPyodide({ indexURL: '${PYODIDE_CDN_BASE}' });
          lockDownNetwork();
          var pyVer = pyodide.runPython("import sys; sys.version.split()[0]");
          var initMs = Math.round(performance.now() - t0);
          pyodide.runPython([
            'import sys, io, traceback',
            '_algolens_ns = {"__name__": "__main__"}',
            'def _algolens_exec(code_str, stdin_str, max_chars, max_rec):',
            '    sys.setrecursionlimit(max_rec)',
            '    lines = str(stdin_str or "").splitlines()',
            '    idx = [0]',
            '    def _safe_input(prompt=""):',
            '        if prompt:',
            '            print(prompt, end="")',
            '        if idx[0] >= len(lines):',
            '            raise EOFError("EOF when reading a line")',
            '        val = lines[idx[0]]',
            '        idx[0] += 1',
            '        return val',
            '    out_buf = io.StringIO()',
            '    err_buf = io.StringIO()',
            '    old_out, old_err = sys.stdout, sys.stderr',
            '    sys.stdout, sys.stderr = out_buf, err_buf',
            '    _algolens_ns.clear()',
            '    _algolens_ns["__name__"] = "__main__"',
            '    _algolens_ns["input"] = _safe_input',
            '    ok = True',
            '    err_msg = None',
            '    try:',
            '        compiled = compile(code_str, "<studio.py>", "exec")',
            '        exec(compiled, _algolens_ns, _algolens_ns)',
            '    except SyntaxError as se:',
            '        ok = False',
            '        err_msg = f"SyntaxError (line {se.lineno}): {se.msg}"',
            '        traceback.print_exc(limit=4, file=err_buf)',
            '    except Exception as ex:',
            '        ok = False',
            '        err_msg = f"{type(ex).__name__}: {ex}"',
            '        traceback.print_exc(limit=6, file=err_buf)',
            '    finally:',
            '        sys.stdout, sys.stderr = old_out, old_err',
            '    return {',
            '        "ok": ok,',
            '        "stdout": out_buf.getvalue()[:max_chars],',
            '        "stderr": err_buf.getvalue()[:max_chars],',
            '        "error": err_msg,',
            '    }',
          ].join('\\n'));
          resolve({ version: String(pyVer), initDurationMs: initMs });
        } catch (err) {
          reject(err);
        }
      };
      script.onerror = function () {
        reject(new Error('Failed to load Pyodide WebAssembly runtime from CDN.'));
      };
      document.head.appendChild(script);
    });
    return initPromise;
  }

  window.addEventListener('message', async function (event) {
    if (event.source !== window.parent) return;
    var data = event.data || {};
    if (!data.__algolensHost) return;
    channelId = data.channelId || channelId;

    if (data.type === 'init') {
      try {
        var info = await ensurePyodide();
        post({ type: 'ready', jobId: data.jobId, version: info.version, initDurationMs: info.initDurationMs });
      } catch (err) {
        post({ type: 'init-error', jobId: data.jobId, error: err && err.message ? err.message : String(err) });
      }
      return;
    }

    if (data.type === 'exec') {
      try {
        var info2 = await ensurePyodide();
        var tStart = performance.now();
        var fn = pyodide.globals.get('_algolens_exec');
        var pyRes = fn(
          String(data.source || ''),
          String(data.rawInput || ''),
          ${PYTHON_LIMITS.MAX_OUTPUT_CHARS},
          ${PYTHON_LIMITS.MAX_RECURSION_DEPTH}
        );
        var jsRes = pyRes.toJs({ dict_converter: Object.fromEntries });
        if (typeof pyRes.destroy === 'function') pyRes.destroy();
        if (typeof fn.destroy === 'function') fn.destroy();
        var execMs = Number((performance.now() - tStart).toFixed(2));
        post({
          type: 'result',
          jobId: data.jobId,
          version: info2.version,
          initDurationMs: info2.initDurationMs,
          durationMs: execMs,
          ok: Boolean(jsRes.ok),
          stdout: String(jsRes.stdout || ''),
          stderr: String(jsRes.stderr || ''),
          error: jsRes.error || null,
        });
      } catch (err) {
        post({
          type: 'result',
          jobId: data.jobId,
          ok: false,
          stdout: '',
          stderr: '',
          error: err && err.message ? err.message : 'Python execution failed.',
        });
      }
    }
  });
})();
</script>
</body>
</html>`;
}

export function createPythonSandboxClient(options = {}) {
  const onStatusChange = options.onStatusChange || (() => {});
  const runtimeFactory = options.runtimeFactory || null;

  let status = PYTHON_RUNTIME_STATUS.IDLE;
  let pythonVersion = null;
  let initDurationMs = null;
  let iframe = null;
  let customRuntime = null;
  let channelId = '';
  let seq = 0;
  let disposed = false;
  let activeJob = null;

  function setStatus(nextStatus, extra = {}) {
    status = nextStatus;
    onStatusChange({ status, pythonVersion, initDurationMs, ...extra });
  }

  function destroySandbox() {
    if (iframe) {
      try {
        iframe.remove();
      } catch {
        // Ignore
      }
      iframe = null;
    }
    if (customRuntime?.dispose) {
      try {
        customRuntime.dispose();
      } catch {
        // Ignore
      }
    }
    customRuntime = null;
    channelId = '';
  }

  function settle(kind, value) {
    if (!activeJob || activeJob.settled) return;
    const job = activeJob;
    job.settled = true;
    activeJob = null;
    if (job.timeoutId) {
      clearTimeout(job.timeoutId);
      job.timeoutId = null;
    }
    if (kind === 'resolve') job.resolve(value);
    else job.reject(value);
  }

  function handleWindowMessage(event) {
    const msg = event?.data;
    if (!msg || !msg.__algolensPython || msg.channelId !== channelId) return;
    if (!activeJob || msg.jobId !== activeJob.jobId) return;

    if (msg.version) pythonVersion = msg.version;
    if (typeof msg.initDurationMs === 'number') initDurationMs = msg.initDurationMs;

    if (msg.type === 'ready') {
      setStatus(PYTHON_RUNTIME_STATUS.READY);
      settle('resolve', { version: pythonVersion, initDurationMs });
    } else if (msg.type === 'init-error') {
      setStatus(PYTHON_RUNTIME_STATUS.ERROR, { error: msg.error });
      destroySandbox();
      settle('reject', new Error(msg.error || 'Python runtime initialization failed.'));
    } else if (msg.type === 'result') {
      setStatus(PYTHON_RUNTIME_STATUS.READY);
      const stdoutLines = String(msg.stdout || '')
        .split(/\r?\n/)
        .filter((_, idx, arr) => idx < arr.length - 1 || arr[idx] !== '')
        .slice(0, PYTHON_LIMITS.MAX_OUTPUT_LINES);
      const stderrLines = String(msg.stderr || '')
        .split(/\r?\n/)
        .filter(Boolean)
        .slice(0, PYTHON_LIMITS.MAX_OUTPUT_LINES);

      settle('resolve', {
        ok: Boolean(msg.ok),
        output: stdoutLines,
        stderr: stderrLines,
        error: msg.error || null,
        durationMs: msg.durationMs ?? 0,
        pythonVersion,
        initDurationMs,
      });
    }
  }

  if (typeof window !== 'undefined' && !runtimeFactory) {
    window.addEventListener('message', handleWindowMessage);
  }

  function ensureIframe() {
    if (iframe) return iframe;
    if (typeof document === 'undefined') {
      throw new Error('Sandboxed Python iframe requires a browser document.');
    }
    channelId = `py-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const el = document.createElement('iframe');
    el.setAttribute('sandbox', 'allow-scripts');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-testid', 'python-sandbox-iframe');
    el.style.display = 'none';
    el.srcdoc = buildSandboxSrcdoc();
    document.body.appendChild(el);
    iframe = el;
    return iframe;
  }

  async function initialize() {
    if (disposed) throw new Error('Python sandbox client disposed.');
    if (pythonVersion && (iframe || customRuntime)) {
      return { version: pythonVersion, initDurationMs };
    }

    if (runtimeFactory) {
      setStatus(PYTHON_RUNTIME_STATUS.INITIALIZING);
      customRuntime = await runtimeFactory();
      pythonVersion = customRuntime.version || '3.12.7';
      initDurationMs = customRuntime.initDurationMs ?? 0;
      setStatus(PYTHON_RUNTIME_STATUS.READY);
      return { version: pythonVersion, initDurationMs };
    }

    setStatus(PYTHON_RUNTIME_STATUS.INITIALIZING);
    const frame = ensureIframe();
    seq += 1;
    const jobId = `py-init-${seq}`;

    return new Promise((resolve, reject) => {
      const job = { jobId, settled: false, timeoutId: null, resolve, reject };
      activeJob = job;

      job.timeoutId = setTimeout(() => {
        if (activeJob === job && !job.settled) {
          destroySandbox();
          setStatus(PYTHON_RUNTIME_STATUS.ERROR, { error: 'Python runtime initialization timed out.' });
          settle('reject', new Error('Python runtime initialization timed out.'));
        }
      }, PYTHON_LIMITS.INIT_TIMEOUT_MS);

      const postInit = () => {
        frame.contentWindow?.postMessage({ __algolensHost: true, channelId, type: 'init', jobId }, '*');
      };
      if (frame.contentDocument || frame.contentWindow) {
        frame.addEventListener('load', postInit, { once: true });
      }
    });
  }

  async function execute({ source, rawInput = '' }) {
    if (disposed) throw new Error('Python sandbox client disposed.');
    const safeSource = String(source || '');
    const safeInput = String(rawInput || '');

    if (safeSource.length > PYTHON_LIMITS.MAX_SOURCE_LENGTH) {
      return {
        ok: false,
        output: [],
        stderr: [],
        error: `Source exceeds maximum length of ${PYTHON_LIMITS.MAX_SOURCE_LENGTH} characters.`,
        durationMs: 0,
        pythonVersion,
      };
    }
    if (safeInput.length > PYTHON_LIMITS.MAX_INPUT_SIZE) {
      return {
        ok: false,
        output: [],
        stderr: [],
        error: `Input exceeds maximum length of ${PYTHON_LIMITS.MAX_INPUT_SIZE} characters.`,
        durationMs: 0,
        pythonVersion,
      };
    }

    if (activeJob) {
      destroySandbox();
      const err = new Error('Superseded by new Python run.');
      err.name = 'AbortError';
      settle('reject', err);
    }

    if (runtimeFactory) {
      if (!customRuntime) {
        await initialize();
      }
      setStatus(PYTHON_RUNTIME_STATUS.RUNNING);
      seq += 1;
      const jobId = `py-exec-${seq}`;
      return new Promise((resolve, reject) => {
        const job = { jobId, settled: false, timeoutId: null, resolve, reject };
        activeJob = job;
        job.timeoutId = setTimeout(() => {
          if (activeJob === job && !job.settled) {
            destroySandbox();
            setStatus(PYTHON_RUNTIME_STATUS.IDLE);
            settle('reject', new Error(`Python execution exceeded ${PYTHON_LIMITS.EXEC_TIMEOUT_MS} ms timeout.`));
          }
        }, PYTHON_LIMITS.EXEC_TIMEOUT_MS);

        Promise.resolve(customRuntime.execute({ source: safeSource, rawInput: safeInput }))
          .then((res) => {
            if (activeJob === job && !job.settled) {
              setStatus(PYTHON_RUNTIME_STATUS.READY);
              settle('resolve', { ...res, pythonVersion, initDurationMs });
            }
          })
          .catch((err) => {
            if (activeJob === job && !job.settled) {
              setStatus(PYTHON_RUNTIME_STATUS.READY);
              settle('reject', err);
            }
          });
      });
    }

    const needInit = !iframe || !pythonVersion;
    if (needInit) {
      await initialize();
    }

    setStatus(PYTHON_RUNTIME_STATUS.RUNNING);
    seq += 1;
    const jobId = `py-exec-${seq}`;

    return new Promise((resolve, reject) => {
      const job = { jobId, settled: false, timeoutId: null, resolve, reject };
      activeJob = job;

      job.timeoutId = setTimeout(() => {
        if (activeJob === job && !job.settled) {
          destroySandbox();
          setStatus(PYTHON_RUNTIME_STATUS.IDLE);
          settle('reject', new Error(`Python execution exceeded ${PYTHON_LIMITS.EXEC_TIMEOUT_MS} ms timeout and sandbox was terminated.`));
        }
      }, PYTHON_LIMITS.EXEC_TIMEOUT_MS);

      iframe.contentWindow?.postMessage(
        { __algolensHost: true, channelId, type: 'exec', jobId, source: safeSource, rawInput: safeInput },
        '*'
      );
    });
  }

  function cancel() {
    if (!activeJob) return;
    destroySandbox();
    setStatus(PYTHON_RUNTIME_STATUS.IDLE);
    const err = new Error('Python execution cancelled by user.');
    err.name = 'AbortError';
    settle('reject', err);
  }

  function resetEnvironment() {
    destroySandbox();
    pythonVersion = null;
    initDurationMs = null;
    setStatus(PYTHON_RUNTIME_STATUS.IDLE);
  }

  function dispose() {
    disposed = true;
    if (typeof window !== 'undefined' && !runtimeFactory) {
      window.removeEventListener('message', handleWindowMessage);
    }
    if (activeJob) {
      const err = new Error('Python sandbox disposed.');
      err.name = 'AbortError';
      settle('reject', err);
    }
    destroySandbox();
  }

  return {
    getStatus: () => status,
    getVersion: () => pythonVersion,
    getInitDurationMs: () => initDurationMs,
    initialize,
    execute,
    cancel,
    resetEnvironment,
    dispose,
  };
}
