import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './mascotAnimations.css';
import { WebByteMascot } from './WebByteMascot.jsx';
import { WebTransitionOverlay } from './WebTransitionOverlay.jsx';
import { MASCOT_STATES, isWebOverlayVisible } from './mascotStateMachine.js';

/**
 * Lazy-loaded Mascot Stage mounted in Developer Studio.
 * Portals WebByte to document.body at z-[60] so no RouteTransitionLayer or Monaco Editor
 * stacking context can trap or intercept its pointer hitbox.
 */
export const MascotStage = memo(function MascotStage({
  state,
  enabled = true,
  reducedMotion = false,
  intensity = 'standard',
  speed = 'balanced',
  idleEnabled = true,
  swingSeq = 0,
  onMascotClick,
}) {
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

  if (!enabled || state === MASCOT_STATES.HIDDEN) {
    return null;
  }

  const anchorNode = (
    <div
      data-testid="webbyte-anchor"
      className="hidden sm:block fixed top-14 right-3 z-[60] pointer-events-none select-none"
    >
      <WebByteMascot
        ref={wristRef}
        state={state}
        reducedMotion={reducedMotion}
        intensity={intensity}
        speed={speed}
        idleEnabled={idleEnabled}
        isTabHidden={isTabHidden}
        interactive
        swingSeq={swingSeq}
        onMascotClick={onMascotClick}
      />
    </div>
  );

  return (
    <>
      {typeof document !== 'undefined' && document.body
        ? createPortal(anchorNode, document.body)
        : anchorNode}

      <WebTransitionOverlay
        state={state}
        origin={origin}
        reducedMotion={reducedMotion}
        intensity={intensity}
      />
    </>
  );
});

export default MascotStage;
