'use strict';
(function () {
  var rawHash = String(window.location.hash || '').replace(/^#/, '');
  var CHANNEL_ID = '';
  try {
    CHANNEL_ID = decodeURIComponent(rawHash);
  } catch {
    CHANNEL_ID = '';
  }
  if (!CHANNEL_ID || !/^[-\w]{1,128}$/.test(CHANNEL_ID)) {
    return;
  }

  var worker = null;

  function sendParent(msg) {
    window.parent.postMessage(Object.assign({ __algolensPython: true, channelId: CHANNEL_ID }, msg), '*');
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.__algolensPython !== true || data.channelId !== CHANNEL_ID) return;

    if (data.type === 'terminate') {
      if (worker) {
        try {
          worker.terminate();
        } catch {
          // Ignore worker termination errors
        }
        worker = null;
      }
      return;
    }

    if (data.type === 'init') {
      if (typeof data.workerCode !== 'string' || !data.workerCode) {
        sendParent({ type: 'init-error', error: 'Missing Python worker source.' });
        return;
      }
      if (worker) {
        try {
          worker.terminate();
        } catch {
          // Ignore worker termination errors
        }
      }
      var blob = new Blob([data.workerCode], { type: 'application/javascript' });
      var url = URL.createObjectURL(blob);
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = function (wev) {
        sendParent(wev.data);
      };
      worker.onerror = function (werr) {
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

  window.addEventListener('pagehide', function () {
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Ignore worker termination errors
      }
      worker = null;
    }
  });

  sendParent({ type: 'iframe-booted' });
})();
