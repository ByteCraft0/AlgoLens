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
    window.parent.postMessage(Object.assign({ __algolensJava: true, channelId: CHANNEL_ID }, msg), '*');
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.__algolensJava !== true || data.channelId !== CHANNEL_ID) return;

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

    if (data.type === 'run') {
      if (!worker) {
        if (typeof data.workerCode !== 'string' || !data.workerCode) {
          sendParent({ type: 'java-error', error: 'Missing Java worker source.' });
          return;
        }
        var blob = new Blob([data.workerCode], { type: 'application/javascript' });
        var url = URL.createObjectURL(blob);
        var urlRevoked = false;
        function revokeWorkerUrl() {
          if (!urlRevoked) {
            urlRevoked = true;
            try {
              URL.revokeObjectURL(url);
            } catch {
              // Ignore URL revocation errors
            }
          }
        }
        worker = new Worker(url);
        worker.onmessage = function (wev) {
          revokeWorkerUrl();
          sendParent(wev.data);
        };
        worker.onerror = function (werr) {
          revokeWorkerUrl();
          sendParent({ type: 'java-error', error: (werr && werr.message) || 'Java worker crashed.' });
        };
      }
      var runPayload = Object.assign({}, data);
      delete runPayload.workerCode;
      worker.postMessage(runPayload);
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
