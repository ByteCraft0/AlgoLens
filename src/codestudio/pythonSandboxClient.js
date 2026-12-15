/**
 * Python runtime gate & opaque-origin sandbox client for AlgoLens.
 *
 * Production Pyodide execution runs only from SHA-256 verified core assets
 * (`pyodide.asm.js`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json`)
 * transferred into a `sandbox="allow-scripts"` opaque-origin iframe with strict CSP
 * (`connect-src 'none'`) and a disposable Blob Web Worker with a 128 MiB
 * `WebAssembly.Memory` ceiling and frozen-null `jsglobals`.
 */

export const PYODIDE_VERSION = '0.27.4';
export const PYTHON_VERSION = PYODIDE_VERSION;
export const PYODIDE_CDN_BASE = `https://cdn.jsdelivr.net/npm/pyodide@${PYODIDE_VERSION}/`;
export const PYTHON_RUNTIME_DISABLED_REASON =
  'Python execution is unavailable until the pinned Pyodide core assets are installed and SHA-256 verified.';

export const PYTHON_LIMITS = Object.freeze({
  MAX_SOURCE_LENGTH: 12000,
  MAX_PROJECT_SIZE: 64000,
  MAX_FILES: 10,
  MAX_INPUT_SIZE: 2000,
  MAX_OUTPUT_LINES: 200,
  MAX_OUTPUT_CHARS: 16384,
  MAX_RECURSION_DEPTH: 64,
  INIT_TIMEOUT_MS: 45000,
  EXEC_TIMEOUT_MS: 5000,
  WASM_INITIAL_PAGES: 320, // 20 MiB
  WASM_MAX_PAGES: 2048, // 128 MiB linear-memory ceiling
});

export const PYTHON_RUNTIME_STATUS = Object.freeze({
  IDLE: 'idle',
  INITIALIZING: 'initializing',
  READY: 'ready',
  RUNNING: 'running',
  ERROR: 'error',
  UNAVAILABLE: 'unavailable',
});

function createChannelId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `py-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function buildPythonWorkerSource(channelId) {
  return `
'use strict';
const CHANNEL_ID = ${JSON.stringify(channelId)};
const MAX_OUTPUT_CHARS = ${PYTHON_LIMITS.MAX_OUTPUT_CHARS};
const MAX_OUTPUT_LINES = ${PYTHON_LIMITS.MAX_OUTPUT_LINES};
const WASM_INITIAL_PAGES = ${PYTHON_LIMITS.WASM_INITIAL_PAGES};
const WASM_MAX_PAGES = ${PYTHON_LIMITS.WASM_MAX_PAGES};
const EXPECTED_BUILD_ID = '3688f170b8197d889daf1db299085c5cad369a4656ca9c57fbe1f8cdcc4c7cd3';

// Lock down network APIs inside the worker
self.fetch = () => Promise.reject(new Error('Network access is disabled inside AlgoLens Python sandbox.'));
try {
  self.XMLHttpRequest = function () { throw new Error('XMLHttpRequest is disabled in Python sandbox.'); };
  self.WebSocket = function () { throw new Error('WebSocket is disabled in Python sandbox.'); };
  self.EventSource = function () { throw new Error('EventSource is disabled in Python sandbox.'); };
} catch (_) {}

let pyodideApi = null;
let wasmMemory = null;
let pythonVersion = null;
let runnerFn = null;

function post(msg) {
  self.postMessage(Object.assign({ __algolensPython: true, channelId: CHANNEL_ID }, msg));
}

async function initPyodide(assets) {
  const t0 = performance.now();
  const asmBlob = new Blob([assets.asmJs], { type: 'application/javascript' });
  const asmUrl = URL.createObjectURL(asmBlob);
  try {
    self.importScripts(asmUrl);
  } finally {
    URL.revokeObjectURL(asmUrl);
  }
  try {
    self.importScripts = function () { throw new Error('importScripts is disabled after Pyodide bootstrap.'); };
  } catch (_) {}

  const lockText = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(assets.lockJson));
  const lockData = JSON.parse(lockText);
  const stdlibBytes = new Uint8Array(assets.stdlibZip);
  const wasmBytes = assets.wasm;

  wasmMemory = new WebAssembly.Memory({
    initial: WASM_INITIAL_PAGES,
    maximum: WASM_MAX_PAGES,
  });

  const safeJsGlobals = Object.freeze(Object.create(null));
  const settings = {
    noImageDecoding: true,
    noAudioDecoding: true,
    noWasmDecoding: false,
    wasmMemory,
    preRun: [
      (M) => {
        const r = M._py_version_major();
        const a = M._py_version_minor();
        M.FS.mkdirTree('/lib');
        M.FS.mkdirTree('/lib/python' + r + '.' + a + '/site-packages');
        M.FS.writeFile('/lib/python' + r + a + '.zip', stdlibBytes);
      },
      (M) => {
        M.FS.mkdirTree('/home/pyodide');
        M.FS.chdir('/home/pyodide');
      },
      (M) => {
        Object.assign(M.ENV, { HOME: '/home/pyodide', PYTHONINSPECT: '1' });
      },
    ],
    print: () => {},
    printErr: () => {},
    thisProgram: '/usr/bin/python',
    arguments: [],
    API: {
      config: {
        indexURL: 'https://algolens-verified.invalid/pyodide/',
        fullStdLib: false,
        jsglobals: safeJsGlobals,
        lockFileURL: 'https://algolens-verified.invalid/pyodide/pyodide-lock.json',
        args: [],
        env: { HOME: '/home/pyodide', PYTHONINSPECT: '1' },
        packages: [],
        enableRunUntilComplete: false,
        checkAPIVersion: true,
        BUILD_ID: EXPECTED_BUILD_ID,
      },
      lockFilePromise: Promise.resolve(lockData),
    },
    locateFile: (f) => 'https://algolens-verified.invalid/pyodide/' + f,
    instantiateWasm: (imports, receiveInstance) => {
      WebAssembly.instantiate(wasmBytes, imports).then(
        (res) => receiveInstance(res.instance, res.module),
        (err) => post({ type: 'init-error', error: String(err && err.message ? err.message : err) })
      );
      return {};
    },
  };

  await globalThis._createPyodideModule(settings);
  const py = settings.API.finalizeBootstrap(undefined, undefined);
  settings.API.sys.path.insert(0, '/home/pyodide');
  settings.API._pyodide.set_excepthook();
  await settings.API.packageIndexReady;
  settings.API.initializeStreams(undefined, () => {}, () => {});

  // Block dynamic package installation
  settings.API.loadPackage = async () => {
    throw new Error('Dynamic package downloading (loadPackage) is disabled in AlgoLens.');
  };
  if (py && typeof py.loadPackage === 'function') {
    py.loadPackage = settings.API.loadPackage;
  }

  py.runPython(\`
import sys, io, os, importlib, traceback, json
sys.modules['micropip'] = None
sys.setrecursionlimit(256)

class _AlgoLensBoundedWriter(io.TextIOBase):
    def __init__(self, limit):
        self._buf = []
        self._len = 0
        self._limit = limit
    def write(self, s):
        if not isinstance(s, str):
            s = str(s)
        if self._len < self._limit:
            rem = self._limit - self._len
            chunk = s[:rem]
            self._buf.append(chunk)
            self._len += len(chunk)
        return len(s)
    def getvalue(self):
        return ''.join(self._buf)

def _algolens_exec_job(payload_json):
    payload = json.loads(payload_json)
    source = payload.get('source', '')
    stdin_text = payload.get('rawInput', '')
    files = payload.get('sourceFiles', [])
    entry_file = payload.get('entryFile', 'main.py')
    max_chars = int(payload.get('maxChars', 16384))

    work_dir = '/home/pyodide'
    for name in os.listdir(work_dir):
        p = os.path.join(work_dir, name)
        if os.path.isfile(p) and name.endswith('.py'):
            try:
                os.remove(p)
            except OSError:
                pass

    for f in files:
        fname = f.get('name', '')
        if fname and fname.endswith('.py') and '/' not in fname and '..' not in fname:
            with open(os.path.join(work_dir, fname), 'w', encoding='utf-8') as fp:
                fp.write(f.get('content', ''))

    importlib.invalidate_caches()
    old_stdin, old_stdout, old_stderr = sys.stdin, sys.stdout, sys.stderr
    out_w = _AlgoLensBoundedWriter(max_chars)
    err_w = _AlgoLensBoundedWriter(max_chars)
    sys.stdin = io.StringIO(stdin_text)
    sys.stdout = out_w
    sys.stderr = err_w
    ok = True
    err_msg = None
    try:
        code = compile(source, entry_file, 'exec')
        ns = {'__name__': '__main__', '__file__': entry_file}
        exec(code, ns, ns)
    except SyntaxError as exc:
        ok = False
        err_msg = f'SyntaxError (line {exc.lineno or 1}): {exc.msg}'
        err_w.write(err_msg + chr(10))
    except BaseException as exc:
        ok = False
        tb = traceback.format_exc()
        err_msg = f'{type(exc).__name__}: {exc}'
        err_w.write(tb)
    finally:
        sys.stdin, sys.stdout, sys.stderr = old_stdin, old_stdout, old_stderr

    return json.dumps({
        'ok': ok,
        'stdout': out_w.getvalue(),
        'stderr': err_w.getvalue(),
        'error': err_msg,
        'version': sys.version.split()[0],
    })
\`);

  pyodideApi = py;
  runnerFn = py.globals.get('_algolens_exec_job');
  pythonVersion = String(py.runPython('import sys; sys.version.split()[0]') || '3.12');
  const initDurationMs = Math.round(performance.now() - t0);
  post({ type: 'ready', version: pythonVersion, initDurationMs });
}

self.onmessage = async (event) => {
  const data = event.data || {};
  if (data.channelId !== CHANNEL_ID) return;
  if (data.type === 'init') {
    try {
      await initPyodide(data.assets);
    } catch (err) {
      post({ type: 'init-error', error: String(err && err.message ? err.message : err) });
    }
    return;
  }
  if (data.type === 'run') {
    if (!runnerFn) {
      post({ type: 'result', jobId: data.jobId, ok: false, output: [], stderr: ['Pyodide not initialized.'], error: 'Pyodide not initialized.', durationMs: 0 });
      return;
    }
    const t0 = performance.now();
    try {
      const payloadJson = JSON.stringify({
        source: data.source || '',
        rawInput: data.rawInput || '',
        sourceFiles: data.sourceFiles || [],
        entryFile: data.entryFile || 'main.py',
        maxChars: MAX_OUTPUT_CHARS,
      });
      const resJson = runnerFn(payloadJson);
      const parsed = JSON.parse(resJson);
      const durationMs = Math.round(performance.now() - t0);
      const outLines = parsed.stdout ? parsed.stdout.replace(/\\r\\n/g, '\\n').replace(/\\n$/, '').split('\\n').slice(0, MAX_OUTPUT_LINES) : [];
      const errLines = parsed.stderr ? parsed.stderr.replace(/\\r\\n/g, '\\n').replace(/\\n$/, '').split('\\n').slice(0, MAX_OUTPUT_LINES) : [];
      post({
        type: 'result',
        jobId: data.jobId,
        ok: Boolean(parsed.ok),
        output: outLines,
        stderr: errLines,
        error: parsed.error || null,
        durationMs,
        pythonVersion: parsed.version || pythonVersion,
        wasmMemoryBytes: wasmMemory ? wasmMemory.buffer.byteLength : 0,
      });
    } catch (err) {
      post({
        type: 'result',
        jobId: data.jobId,
        ok: false,
        output: [],
        stderr: [String(err && err.message ? err.message : err)],
        error: String(err && err.message ? err.message : err),
        durationMs: Math.round(performance.now() - t0),
        pythonVersion,
        wasmMemoryBytes: wasmMemory ? wasmMemory.buffer.byteLength : 0,
      });
    }
  }
};
`;
}

function shouldUseIsolatedPythonDocument() {
  return (
    typeof window !== 'undefined' &&
    /^https?:$/i.test(window.location?.protocol || '') &&
    typeof navigator !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '')
  );
}

function resolvePythonSandboxUrl(channelId) {
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? String(import.meta.env.BASE_URL)
      : '/';
  const normalizedBase = rawBase === './' ? '/' : rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}sandboxes/python-sandbox.html#${encodeURIComponent(channelId)}`;
}

/**
 * Builds the strict CSP srcdoc for the opaque-origin Python sandbox iframe.
 * Returns an inert default-src 'none' document when no channelId is provided.
 */
export function buildSandboxSrcdoc(channelId = null) {
  if (!channelId || typeof channelId !== 'string') {
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'"></head><body>${PYTHON_RUNTIME_DISABLED_REASON}</body></html>`;
  }
  const workerSource = buildPythonWorkerSource(channelId);
  const csp = [
    "default-src 'none'",
    "script-src 'unsafe-inline' blob: 'wasm-unsafe-eval'",
    'worker-src blob:',
    "connect-src 'none'",
    "style-src 'none'",
    "img-src 'none'",
    "font-src 'none'",
    "object-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');

  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"></head><body><script>
'use strict';
(function() {
  var CHANNEL_ID = ${JSON.stringify(channelId)};
  var WORKER_CODE = ${JSON.stringify(workerSource)};
  var worker = null;

  function sendParent(msg) {
    window.parent.postMessage(Object.assign({ __algolensPython: true, channelId: CHANNEL_ID }, msg), '*');
  }

  window.addEventListener('message', function(event) {
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.__algolensPython !== true || data.channelId !== CHANNEL_ID) return;

    if (data.type === 'init') {
      if (worker) {
        try { worker.terminate(); } catch (_) {}
      }
      var blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
      var url = URL.createObjectURL(blob);
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = function(wev) {
        sendParent(wev.data);
      };
      worker.onerror = function(werr) {
        sendParent({ type: 'init-error', error: (werr && werr.message) || 'Python worker crashed.' });
      };
      worker.postMessage({ type: 'init', channelId: CHANNEL_ID, assets: data.assets }, [
        data.assets.asmJs,
        data.assets.wasm,
        data.assets.stdlibZip,
        data.assets.lockJson,
      ]);
      return;
    }

    if (data.type === 'run' && worker) {
      worker.postMessage(data);
    }
  });

  sendParent({ type: 'iframe-booted' });
})();
</script></body></html>`;
}

export function createPythonSandboxClient(options = {}) {
  const onStatusChange = options.onStatusChange || (() => {});
  const runtimeFactory = options.runtimeFactory || null;
  const runtimeManager = options.runtimeManager || null;
  const loadAssets = options.loadAssets || null;

  const hasFactory = typeof runtimeFactory === 'function';
  const hasAssetLoader = Boolean(runtimeManager || typeof loadAssets === 'function');
  const canCreateIframe = typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof Worker !== 'undefined';

  function isClientAvailable() {
    if (hasFactory) return true;
    if (!hasAssetLoader || !canCreateIframe) return false;
    if (runtimeManager) {
      const state = runtimeManager.getState?.('python-pyodide');
      return state?.status === 'ready';
    }
    return true;
  }

  let status = hasFactory
    ? PYTHON_RUNTIME_STATUS.IDLE
    : hasAssetLoader && canCreateIframe
      ? isClientAvailable()
        ? PYTHON_RUNTIME_STATUS.IDLE
        : PYTHON_RUNTIME_STATUS.UNAVAILABLE
      : PYTHON_RUNTIME_STATUS.UNAVAILABLE;
  let pythonVersion = null;
  let initDurationMs = null;
  let customRuntime = null;
  let iframeEl = null;
  let channelId = null;
  let messageListener = null;
  let initPromise = null;
  let seq = 0;
  let disposed = false;
  let activeJob = null;
  let runtimeGeneration = 0;
  let executionGeneration = 0;
  let terminationBlocked = false;
  let rejectInitialization = null;

  function ensureRuntimeOwner(generation) {
    if (
      disposed ||
      terminationBlocked ||
      generation !== runtimeGeneration
    ) {
      throw new DOMException(
        'Python initialization cancelled or superseded.',
        'AbortError'
      );
    }
  }

  function setStatus(nextStatus, extra = {}) {
    status = nextStatus;
    onStatusChange({ status, pythonVersion, initDurationMs, ...extra });
  }

  function settle(kind, value) {
    if (!activeJob || activeJob.settled) return;
    const job = activeJob;
    job.settled = true;
    activeJob = null;
    if (job.timeoutId) clearTimeout(job.timeoutId);
    if (kind === 'resolve') job.resolve(value);
    else job.reject(value);
  }

  function destroyIframe() {
    if (messageListener && typeof window !== 'undefined') {
      window.removeEventListener('message', messageListener);
      messageListener = null;
    }
    if (iframeEl) {
      try {
        iframeEl.remove();
      } catch {
        terminationBlocked = true;
      }
      iframeEl = null;
    }
    channelId = null;
    initPromise = null;
  }

  function disposeRuntime() {
    runtimeGeneration += 1;

    const reject = rejectInitialization;
    rejectInitialization = null;

    if (reject) {
      reject(new DOMException(
        'Python initialization cancelled.',
        'AbortError'
      ));
    }

    try {
      customRuntime?.dispose?.();
    } catch {
      terminationBlocked = true;
    }

    customRuntime = null;
    destroyIframe();

    return !terminationBlocked;
  }

  async function resolveVerifiedAssets() {
    const assetMap = typeof loadAssets === 'function'
      ? await loadAssets()
      : await runtimeManager.loadVerifiedAssets('python-pyodide');
    const getBuf = (filename) => {
      const u8 = assetMap.get(filename) || assetMap.get(`pyodide/${filename}`);
      if (!u8) throw new Error(`Missing verified Python asset: ${filename}`);
      const copy = new Uint8Array(u8.byteLength);
      copy.set(u8);
      return copy.buffer;
    };
    return {
      asmJs: getBuf('pyodide.asm.js'),
      wasm: getBuf('pyodide.asm.wasm'),
      stdlibZip: getBuf('python_stdlib.zip'),
      lockJson: getBuf('pyodide-lock.json'),
    };
  }

  async function initialize() {
    if (disposed) {
      throw new Error(
        'Python sandbox client disposed.'
      );
    }

    if (terminationBlocked) {
      throw new Error(
        'Previous Python runtime termination is unconfirmed.'
      );
    }

    const generation = runtimeGeneration;
    if (!isClientAvailable()) {
      setStatus(PYTHON_RUNTIME_STATUS.UNAVAILABLE, { error: PYTHON_RUNTIME_DISABLED_REASON });
      const error = new Error(PYTHON_RUNTIME_DISABLED_REASON);
      error.code = 'RUNTIME_UNAVAILABLE';
      throw error;
    }

    if (hasFactory) {
      if (pythonVersion && customRuntime) {
        return {
          version: pythonVersion,
          initDurationMs,
        };
      }

      if (initPromise) return initPromise;

      setStatus(PYTHON_RUNTIME_STATUS.INITIALIZING);

      const startedAt = performance.now();

      initPromise = (async () => {
      try {
        const candidate = await runtimeFactory();

        if (
          disposed ||
          generation !== runtimeGeneration
        ) {
          try {
            candidate?.dispose?.();
          } catch {
            terminationBlocked = true;
          }

          ensureRuntimeOwner(generation);
        }

        ensureRuntimeOwner(generation);

        customRuntime = candidate;
        pythonVersion = String(customRuntime?.version || '3.12').slice(0, 80);
        initDurationMs = customRuntime?.initDurationMs ?? Math.round(performance.now() - startedAt);
        setStatus(PYTHON_RUNTIME_STATUS.READY);
        return { version: pythonVersion, initDurationMs };
      } catch (error) {
        if (generation === runtimeGeneration) {
          disposeRuntime();

          setStatus(
            PYTHON_RUNTIME_STATUS.ERROR,
            {
              error: String(
                error?.message || error
              ).slice(0, 2000),
            }
          );
        }

        throw error;
      }
      })();

      return initPromise;
    }

    if (pythonVersion && iframeEl) return { version: pythonVersion, initDurationMs };
    if (initPromise) return initPromise;

    setStatus(PYTHON_RUNTIME_STATUS.INITIALIZING);
    initPromise = (async () => {
      try {
        const assets = await resolveVerifiedAssets();

        ensureRuntimeOwner(generation);

        const nextChannelId = createChannelId();
        channelId = nextChannelId;

        const useExternalSandboxDoc = shouldUseIsolatedPythonDocument();
        const iframe = document.createElement('iframe');
        iframe.setAttribute('data-testid', 'python-sandbox-iframe');
        iframe.setAttribute('sandbox', 'allow-scripts');
        iframe.style.display = 'none';
        iframe.setAttribute('aria-hidden', 'true');
        if (useExternalSandboxDoc) {
          iframe.src = resolvePythonSandboxUrl(nextChannelId);
        } else {
          iframe.srcdoc = buildSandboxSrcdoc(nextChannelId);
        }
        iframeEl = iframe;

        const readyResult = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            reject(new Error(`Pyodide initialization exceeded ${PYTHON_LIMITS.INIT_TIMEOUT_MS} ms timeout.`));
          }, PYTHON_LIMITS.INIT_TIMEOUT_MS);

          rejectInitialization = error => {
            clearTimeout(timer);
            reject(error);
          };

          messageListener = (event) => {
            if (
              disposed ||
              generation !== runtimeGeneration ||
              !iframeEl ||
              event.source !== iframeEl.contentWindow
            ) return;
            const data = event.data;
            if (!data || data.__algolensPython !== true || data.channelId !== nextChannelId) return;

            if (data.type === 'iframe-booted') {
              const initPayload = { __algolensPython: true, channelId: nextChannelId, type: 'init', assets };
              if (useExternalSandboxDoc) {
                initPayload.workerCode = buildPythonWorkerSource(nextChannelId);
              }
              iframeEl.contentWindow.postMessage(
                initPayload,
                '*',
                [assets.asmJs, assets.wasm, assets.stdlibZip, assets.lockJson]
              );
              return;
            }
            if (data.type === 'ready') {
              clearTimeout(timer);
              resolve({ version: String(data.version || '3.12'), initDurationMs: Number(data.initDurationMs) || 0 });
              return;
            }
            if (data.type === 'init-error') {
              clearTimeout(timer);
              reject(new Error(String(data.error || 'Pyodide initialization failed.')));
              return;
            }
            if (data.type === 'result' && activeJob && !activeJob.settled && data.jobId === activeJob.jobId) {
              setStatus(PYTHON_RUNTIME_STATUS.READY);
              settle('resolve', {
                ok: Boolean(data.ok),
                output: (Array.isArray(data.output) ? data.output : []).join('\n').slice(0, PYTHON_LIMITS.MAX_OUTPUT_CHARS).split(/\r?\n/).filter((l, idx, arr) => !(arr.length === 1 && l === '')).slice(0, PYTHON_LIMITS.MAX_OUTPUT_LINES),
                stderr: (Array.isArray(data.stderr) ? data.stderr : []).join('\n').slice(0, PYTHON_LIMITS.MAX_OUTPUT_CHARS).split(/\r?\n/).filter((l, idx, arr) => !(arr.length === 1 && l === '')).slice(0, PYTHON_LIMITS.MAX_OUTPUT_LINES),
                error: data.error ? String(data.error).slice(0, 2000) : null,
                durationMs: Number(data.durationMs) || 0,
                pythonVersion: String(data.pythonVersion || pythonVersion || '3.12'),
                initDurationMs,
                wasmMemoryBytes: Number(data.wasmMemoryBytes) || 0,
              });
            }
          };

          window.addEventListener('message', messageListener);
          document.body.appendChild(iframe);
        });

        ensureRuntimeOwner(generation);

        rejectInitialization = null;

        pythonVersion = readyResult.version;
        initDurationMs = readyResult.initDurationMs;
        setStatus(PYTHON_RUNTIME_STATUS.READY);
        return readyResult;
      } catch (err) {
        if (generation === runtimeGeneration) {
          disposeRuntime();

          setStatus(
            PYTHON_RUNTIME_STATUS.ERROR,
            {
              error: String(
                err?.message || err
              ).slice(0, 2000),
            }
          );
        }

        throw err;
      }
    })();

    return initPromise;
  }

  async function execute({ source, sourceFiles = [], entryFile = 'main.py', rawInput = '' } = {}) {
    if (disposed) throw new Error('Python sandbox client disposed.');
    if (!isClientAvailable()) {
      setStatus(PYTHON_RUNTIME_STATUS.UNAVAILABLE, { error: PYTHON_RUNTIME_DISABLED_REASON });
      return {
        ok: false,
        status: PYTHON_RUNTIME_STATUS.UNAVAILABLE,
        output: [],
        stderr: [],
        error: PYTHON_RUNTIME_DISABLED_REASON,
        durationMs: 0,
        pythonVersion: null,
      };
    }

    const safeSource = String(source ?? '');
    const safeInput = String(rawInput ?? '');
    const files = Array.isArray(sourceFiles) ? sourceFiles : [];
    if (new TextEncoder().encode(safeSource).byteLength > PYTHON_LIMITS.MAX_SOURCE_LENGTH) {
      return { ok: false, output: [], stderr: [], error: `Source exceeds maximum length of ${PYTHON_LIMITS.MAX_SOURCE_LENGTH} bytes.`, durationMs: 0, pythonVersion };
    }
    if (new TextEncoder().encode(safeInput).byteLength > PYTHON_LIMITS.MAX_INPUT_SIZE) {
      return { ok: false, output: [], stderr: [], error: `Input exceeds maximum length of ${PYTHON_LIMITS.MAX_INPUT_SIZE} bytes.`, durationMs: 0, pythonVersion };
    }
    const invalidFile = files.length > PYTHON_LIMITS.MAX_FILES || files.some((file) =>
      !file || typeof file.name !== 'string' || typeof file.content !== 'string' ||
      !/^[A-Za-z0-9._-]{1,64}$/.test(file.name) || file.name.startsWith('.') || file.name.includes('..') ||
      new TextEncoder().encode(file.content).byteLength > PYTHON_LIMITS.MAX_SOURCE_LENGTH
    );
    const projectBytes = invalidFile ? Infinity : files.reduce((sum, file) => sum + new TextEncoder().encode(file.content).byteLength, 0);
    if (invalidFile || projectBytes > PYTHON_LIMITS.MAX_PROJECT_SIZE) {
      return { ok: false, output: [], stderr: [], error: 'Python project exceeds file count, path, or total source size limits.', durationMs: 0, pythonVersion };
    }

    if (activeJob) {
      cancel('Superseded by new Python run.');
    }

    if (terminationBlocked) {
      throw new Error(
        'Previous Python runtime termination is unconfirmed.'
      );
    }

    const executionOwner = ++executionGeneration;

    const ensureExecutionOwner = () => {
      if (
        disposed ||
        terminationBlocked ||
        executionOwner !== executionGeneration
      ) {
        throw new DOMException(
          'Python execution cancelled or superseded.',
          'AbortError'
        );
      }
    };

    if (hasFactory) {
      if (!customRuntime) await initialize();

      ensureExecutionOwner();
      if (typeof customRuntime?.execute !== 'function') throw new Error('Injected Python test runtime is invalid.');

      setStatus(PYTHON_RUNTIME_STATUS.RUNNING);
      seq += 1;
      return new Promise((resolve, reject) => {
        const job = { jobId: `py-test-${seq}`, settled: false, timeoutId: null, resolve, reject };
        activeJob = job;
        job.timeoutId = setTimeout(() => {
          if (activeJob !== job || job.settled) return;
          disposeRuntime();
          setStatus(PYTHON_RUNTIME_STATUS.IDLE);
          settle('reject', new Error(`Python execution exceeded ${PYTHON_LIMITS.EXEC_TIMEOUT_MS} ms timeout.`));
        }, PYTHON_LIMITS.EXEC_TIMEOUT_MS);

        Promise.resolve()
          .then(() => {
            ensureExecutionOwner();

            return customRuntime.execute({
              source: safeSource,
              sourceFiles: files,
              rawInput: safeInput,
            });
          })
          .then((result) => {
            if (activeJob !== job || job.settled) return;
            setStatus(PYTHON_RUNTIME_STATUS.READY);
            settle('resolve', {
              ...result,
              output: (Array.isArray(result?.output) ? result.output : []).join('\n').slice(0, PYTHON_LIMITS.MAX_OUTPUT_CHARS).split(/\r?\n/).slice(0, PYTHON_LIMITS.MAX_OUTPUT_LINES),
              stderr: (Array.isArray(result?.stderr) ? result.stderr : []).join('\n').slice(0, PYTHON_LIMITS.MAX_OUTPUT_CHARS).split(/\r?\n/).slice(0, PYTHON_LIMITS.MAX_OUTPUT_LINES),
              error: result?.error ? String(result.error).slice(0, 2000) : null,
              pythonVersion,
              initDurationMs,
            });
          })
          .catch((error) => {
            if (activeJob !== job || job.settled) return;
            setStatus(PYTHON_RUNTIME_STATUS.READY);
            settle('reject', error);
          });
      });
    }

    if (!iframeEl || !pythonVersion) {
      await initialize();
    }

    ensureExecutionOwner();

    setStatus(PYTHON_RUNTIME_STATUS.RUNNING);
    seq += 1;
    const jobId = `py-job-${seq}`;
    return new Promise((resolve, reject) => {
      const job = { jobId, settled: false, timeoutId: null, resolve, reject };
      activeJob = job;
      job.timeoutId = setTimeout(() => {
        if (activeJob !== job || job.settled) return;
        disposeRuntime();
        pythonVersion = null;
        setStatus(PYTHON_RUNTIME_STATUS.IDLE);
        settle('reject', new Error(`Python execution exceeded ${PYTHON_LIMITS.EXEC_TIMEOUT_MS} ms timeout.`));
      }, PYTHON_LIMITS.EXEC_TIMEOUT_MS);

      iframeEl.contentWindow.postMessage(
        {
          __algolensPython: true,
          channelId,
          type: 'run',
          jobId,
          source: safeSource,
          sourceFiles: files,
          entryFile,
          rawInput: safeInput,
        },
        '*'
      );
    });
  }

  function cancel(
    reason = 'Python execution cancelled by user.'
  ) {
    executionGeneration += 1;

    const confirmed = disposeRuntime();

    pythonVersion = null;

    if (activeJob) {
      const error = new Error(
        confirmed
          ? reason
          : 'Python runtime termination is unconfirmed.'
      );

      error.name = 'AbortError';
      error.cancellationConfirmed = confirmed;

      settle('reject', error);
    }

    setStatus(
      terminationBlocked
        ? PYTHON_RUNTIME_STATUS.ERROR
        : isClientAvailable()
          ? PYTHON_RUNTIME_STATUS.IDLE
          : PYTHON_RUNTIME_STATUS.UNAVAILABLE
    );

    return {
      confirmed,
      mode: confirmed
        ? hasFactory
          ? 'test_disposed'
          : 'local_iframe_destroyed'
        : 'unconfirmed',
    };
  }

  function resetEnvironment() {
    const result = cancel();

    initDurationMs = null;

    return result;
  }

  function dispose() {
    disposed = true;

    return cancel();
  }

  return {
    getStatus: () => status,
    getVersion: () => pythonVersion,
    getInitDurationMs: () => initDurationMs,
    isAvailable: () => isClientAvailable(),
    initialize,
    execute,
    cancel,
    resetEnvironment,
    dispose,
  };
}
