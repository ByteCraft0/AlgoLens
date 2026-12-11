import { useEffect, useRef, useState } from 'react';
import './mascotAnimations.css';
import { WebByteMascot } from './WebByteMascot.jsx';
import { WebTransitionOverlay } from './WebTransitionOverlay.jsx';
import { MASCOT_STATES, isWebOverlayVisible } from './mascotStateMachine.js';

/**
 * Lazy-loaded Mascot Stage mounted in Developer Studio.
 * Renders WebByte hanging from the upper-right edge of the viewport and the
 * non-blocking full-screen web-shooting overlay when execution begins.
 */
export function MascotStage({ state, enabled = true, reducedMotion = false }) {
  const wristRef = useRef(null);
  const [origin, setOrigin] = useState(() => ({
    x: typeof window !== 'undefined' ? window.innerWidth - 76 : 1180,
    y: 112,
  }));
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.hidden) : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVis = () => setIsTabHidden(Boolean(document.hidden));
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!isWebOverlayVisible(state) && state !== MASCOT_STATES.PREPARING_SHOT) return;
    if (wristRef.current && typeof wristRef.current.getBoundingClientRect === 'function') {
      const rect = wristRef.current.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        setOrigin({
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5,
        });
        return;
      }
    }
    if (typeof window !== 'undefined') {
      setOrigin({ x: window.innerWidth - 88, y: 112 });
    }
  }, [state]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <div
        data-testid="webbyte-anchor"
        className="hidden sm:block fixed top-14 right-3 z-30 pointer-events-none select-none"
        aria-hidden="true"
      >
        <WebByteMascot
          ref={wristRef}
          state={state}
          reducedMotion={reducedMotion}
          isTabHidden={isTabHidden}
        />
      </div>

      <WebTransitionOverlay
        state={state}
        origin={origin}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export default MascotStage;
