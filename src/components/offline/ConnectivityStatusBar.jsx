import { useEffect, useState } from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { applyServiceWorkerUpdate, registerAppServiceWorker } from '../../offline/swPolicy.js';

export function ConnectivityStatusBar() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [swRegistration, setSwRegistration] = useState(null);
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    registerAppServiceWorker({
      onUpdateAvailable: (reg) => {
        setSwRegistration(reg);
        setUpdateReady(true);
      },
    }).catch(() => {});

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleApplyUpdate = () => {
    if (applyServiceWorkerUpdate(swRegistration)) {
      setUpdateReady(false);
      window.location.reload();
    }
  };

  return (
    <div className="flex items-center gap-2 text-[11px]">
      {updateReady && (
        <button
          type="button"
          onClick={handleApplyUpdate}
          title="A new version of AlgoLens is ready. Save your work and click to reload."
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-600/20 border border-cyan-500/40 text-cyan-300 light:text-cyan-800 hover:bg-cyan-600/30"
        >
          <RefreshCw className="w-3 h-3" />
          <span className="hidden sm:inline">Update Ready</span>
        </button>
      )}
      <span
        data-testid="connectivity-indicator"
        title={
          isOnline
            ? 'Online — Cloud sync and local execution available'
            : 'Offline — Local execution available; cloud sync unavailable'
        }
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
          isOnline
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 light:text-emerald-700'
            : 'border-amber-500/40 bg-amber-500/10 text-amber-300 light:text-amber-800'
        }`}
      >
        {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
        <span className="hidden lg:inline">{isOnline ? 'Online' : 'Offline (Local Ready)'}</span>
      </span>
    </div>
  );
}
