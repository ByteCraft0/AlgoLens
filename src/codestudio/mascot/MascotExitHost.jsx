import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { MASCOT_STATES, MASCOT_TIMINGS, getScaledMascotDuration } from './mascotStateMachine.js';
import './mascotAnimations.css';

const LazyWebByteMascot = lazy(() =>
  import('./WebByteMascot.jsx').then((m) => ({ default: m.WebByteMascot }))
);

/**
 * Presentation-only exit host mounted in AppShell outside CodeStudioPage.
 * Plays WebByte's upward crawling exit (~2.1s) when leaving Developer Studio
 * without delaying navigation or intercepting destination controls.
 */
export function MascotExitHost() {
  const [exitConfig, setExitConfig] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const clearExit = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setExitConfig(null);
    };

    const onExit = (e) => {
      const detail = e?.detail || {};
      const speed = detail.speed || 'balanced';
      const intensity = detail.intensity || 'standard';
      const durationMs = getScaledMascotDuration(MASCOT_TIMINGS.EXITING_MS, speed);

      if (timerRef.current) clearTimeout(timerRef.current);
      setExitConfig({ intensity, speed, seq: Date.now() });
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setExitConfig(null);
      }, durationMs + 60);
    };

    window.addEventListener('algolens:mascot-exit', onExit);
    window.addEventListener('algolens:mascot-enter', clearExit);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      window.removeEventListener('algolens:mascot-exit', onExit);
      window.removeEventListener('algolens:mascot-enter', clearExit);
    };
  }, []);

  if (!exitConfig) return null;

  return (
    <div
      data-testid="webbyte-exit-host"
      aria-hidden="true"
      className="hidden sm:block fixed top-14 right-3 z-[60] pointer-events-none select-none"
    >
      <Suspense fallback={null}>
        <LazyWebByteMascot
          key={exitConfig.seq}
          state={MASCOT_STATES.EXITING}
          intensity={exitConfig.intensity}
          speed={exitConfig.speed}
          interactive={false}
        />
      </Suspense>
    </div>
  );
}
