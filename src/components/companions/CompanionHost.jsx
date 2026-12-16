import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import './companionAnimations.css';
import { useCompanionPreferences } from '../../hooks/useCompanionPreferences.js';
import { getCompanionById } from './companionRegistry.js';
import { CompanionSvgArtwork } from './CompanionSvgArtwork.jsx';
import {
  COMPANION_STATES,
  createCompanionController,
} from './companionStateMachine.js';

const EXCLUDED_AUTH_PREFIXES = [
  '/login',
  '/signup',
  '/verify',
  '/forgot-password',
  '/reset-password',
  '/auth',
  '/privacy',
  '/terms',
  '/support',
];

const LEARNING_ROUTE_PREFIXES = [
  '/dashboard',
  '/algorithms',
  '/workspace',
  '/practice',
  '/roadmap',
  '/resources',
  '/compare',
  '/race',
  '/stress-test',
  '/complexity',
  '/progress',
  '/learning',
  '/saved',
];

export function isCompanionRouteSupported(pathname = '/', placement = 'dashboard') {
  const path = String(pathname || '/').toLowerCase();
  if (EXCLUDED_AUTH_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
    return false;
  }
  if (placement === 'all') {
    return true;
  }
  if (placement === 'learning') {
    if (path === '/' || path === '') return true;
    return LEARNING_ROUTE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  }
  // 'dashboard'
  return path === '/' || path === '' || path === '/dashboard';
}

export function hasSafeCompanionSpace(pathname = '/', width = 1024, height = 768, surface = null) {
  if (surface) {
    return width >= 768 && height >= 500;
  }
  const path = String(pathname || '/').toLowerCase();
  if (path.startsWith('/code-studio')) {
    return width >= 1440 && height >= 760;
  }
  return width >= 1024 && height >= 620;
}

/**
 * Centralized Option B ("Soft Premium Interactive Companion") host.
 * Mounts once in AppShell to persist across supported routes without duplicate instances,
 * and also supports standalone surface props for unit tests.
 */
export function CompanionHost({
  global = false,
  surface = null,
  compact = false,
  celebrateSignal = 0,
  className = '',
}) {
  const location = useLocation();
  const prefs = useCompanionPreferences();
  const {
    companionEnabled,
    companionType,
    companionIntensity,
    companionPlacement,
    companionCursorTrackingEnabled,
    companionHoverReactionsEnabled,
    companionClickReactionsEnabled,
    companionNavigationReactionsEnabled,
    companionExecutionReactionsEnabled,
    companionAchievementReactionsEnabled,
    reducedMotion,
  } = prefs;

  const companion = useMemo(() => getCompanionById(companionType), [companionType]);

  const shouldRender = useMemo(() => {
    if (!companionEnabled) return false;
    if (surface) {
      if (surface === 'dashboard') return true;
      if (companionPlacement === 'all') return true;
      if (
        companionPlacement === 'learning' &&
        (surface === 'progress' || surface === 'practice' || surface === 'learning')
      ) {
        return true;
      }
      return false;
    }
    return isCompanionRouteSupported(location.pathname, companionPlacement);
  }, [companionEnabled, surface, companionPlacement, location.pathname]);

  const isCodeStudio = location.pathname.startsWith('/code-studio');
  const effectiveCompact = Boolean(compact || isCodeStudio || global);

  const [behaviourState, setBehaviourState] = useState(COMPANION_STATES.IDLE);
  const [moodIdx, setMoodIdx] = useState(0);
  const [lookOffset, setLookOffset] = useState({ x: 0, y: 0 });
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.hidden) : false
  );
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const hasSafeSpace = hasSafeCompanionSpace(
    location.pathname,
    viewport.width,
    viewport.height,
    surface
  );

  const containerRef = useRef(null);
  const ctrlRef = useRef(null);
  const rafRef = useRef(null);
  const ambientTimerRef = useRef(null);
  const prevPathRef = useRef(location.pathname);

  // Initialize deterministic state machine once
  useEffect(() => {
    const ctrl = createCompanionController({
      onStateChange: setBehaviourState,
      preferences: prefs,
      supportedBehaviours: companion.supportedBehaviours,
    });
    ctrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync preferences and supported behaviours
  useEffect(() => {
    ctrlRef.current?.updatePreferences(prefs, companion.supportedBehaviours);
  }, [prefs, companion.supportedBehaviours]);

  // Pause when tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVis = () => setIsTabHidden(Boolean(document.hidden));
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Route navigation arrival reaction (without unmounting)
  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      if (shouldRender && companionNavigationReactionsEnabled && !reducedMotion) {
        ctrlRef.current?.trigger(COMPANION_STATES.ARRIVAL);
      }
    }
  }, [location.pathname, shouldRender, companionNavigationReactionsEnabled, reducedMotion]);

  // Ambient roaming / sitting / sleeping cycle
  useEffect(() => {
    if (!shouldRender || isTabHidden || reducedMotion || companionIntensity === 'off' || companionIntensity === 'minimal') {
      if (ambientTimerRef.current) clearInterval(ambientTimerRef.current);
      return undefined;
    }

    const candidates = ['Walking', 'Sitting', 'Sleeping', 'Thinking'].filter((b) =>
      companion.supportedBehaviours.includes(b)
    );
    if (candidates.length === 0) return undefined;

    let step = 0;
    ambientTimerRef.current = setInterval(() => {
      const next = candidates[step % candidates.length];
      step += 1;
      ctrlRef.current?.trigger(next);
    }, 9500);

    return () => {
      if (ambientTimerRef.current) clearInterval(ambientTimerRef.current);
    };
  }, [shouldRender, isTabHidden, reducedMotion, companionIntensity, companion.supportedBehaviours]);

  // Celebrations from props or global window events
  const handleCelebrationEvent = useCallback(
    (detail = {}) => {
      if (!shouldRender || companionIntensity === 'off') return;
      const kind = detail?.kind || 'execution';
      if (kind === 'achievement' && !companionAchievementReactionsEnabled) return;
      if (kind !== 'achievement' && !companionExecutionReactionsEnabled) return;

      if (detail?.level === 'error_recovery') {
        ctrlRef.current?.trigger(COMPANION_STATES.ERROR_RECOVERY, { force: true });
      } else {
        ctrlRef.current?.trigger(COMPANION_STATES.CELEBRATING, { force: true });
      }
    },
    [
      shouldRender,
      companionIntensity,
      companionExecutionReactionsEnabled,
      companionAchievementReactionsEnabled,
    ]
  );

  useEffect(() => {
    if (celebrateSignal > 0) {
      handleCelebrationEvent({ kind: 'execution', level: 'execution' });
    }
  }, [celebrateSignal, handleCelebrationEvent]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onCelebrate = (e) => handleCelebrationEvent(e?.detail || {});
    const onThinking = () => {
      if (shouldRender) ctrlRef.current?.trigger(COMPANION_STATES.THINKING);
    };
    window.addEventListener('algolens:companion-celebrate', onCelebrate);
    window.addEventListener('algolens:companion-thinking', onThinking);
    return () => {
      window.removeEventListener('algolens:companion-celebrate', onCelebrate);
      window.removeEventListener('algolens:companion-thinking', onThinking);
    };
  }, [handleCelebrationEvent, shouldRender]);

  // Cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Subtle cursor look tracking
  useEffect(() => {
    if (
      !shouldRender ||
      !companionCursorTrackingEnabled ||
      reducedMotion ||
      isTabHidden ||
      (companionIntensity !== 'normal' && companionIntensity !== 'expressive')
    ) {
      setLookOffset({ x: 0, y: 0 });
      return undefined;
    }

    const onMouseMove = (e) => {
      if (rafRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = (e.clientX - cx) / 260;
        const dy = (e.clientY - cy) / 260;
        const maxShift = companionIntensity === 'expressive' ? 2.4 : 1.5;
        setLookOffset({
          x: Math.max(-maxShift, Math.min(maxShift, dx * maxShift)),
          y: Math.max(-maxShift, Math.min(maxShift, dy * maxShift)),
        });
      });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [shouldRender, companionCursorTrackingEnabled, reducedMotion, isTabHidden, companionIntensity]);

  if (!shouldRender || (global && !hasSafeSpace)) {
    return null;
  }

  const handleInteract = () => {
    setMoodIdx((prev) => (prev + 1) % companion.moods.length);
    if (companionClickReactionsEnabled) {
      ctrlRef.current?.trigger(COMPANION_STATES.CLICK_REACTION, { force: true });
    }
  };

  const handleMouseEnter = () => {
    if (companionHoverReactionsEnabled && !reducedMotion) {
      ctrlRef.current?.trigger(COMPANION_STATES.CURIOUS);
    }
  };

  const isCelebrating =
    behaviourState === COMPANION_STATES.CELEBRATING ||
    behaviourState === COMPANION_STATES.CLICK_REACTION ||
    behaviourState === COMPANION_STATES.ERROR_RECOVERY;

  const intensityClass = `companion-intensity-${companionIntensity}`;
  const speciesClass = `companion-species-${companion.id}`;
  const stateClass = `companion-state-${behaviourState}`;
  const moodText = companion.moods[moodIdx % companion.moods.length];

  const globalPositionClass = global
    ? isCodeStudio
      ? 'fixed bottom-8 right-6 z-30 pointer-events-none'
      : 'fixed bottom-4 right-6 z-30 pointer-events-none'
    : 'relative inline-flex items-center justify-center';

  return (
    <div
      ref={containerRef}
      data-testid="companion-host"
      data-companion-type={companion.id}
      data-companion-intensity={companionIntensity}
      data-companion-state={behaviourState}
      data-companion-placement={companionPlacement}
      onMouseEnter={handleMouseEnter}
      className={[
        'select-none transition-opacity duration-200',
        globalPositionClass,
        intensityClass,
        speciesClass,
        stateClass,
        reducedMotion ? 'companion-reduced' : '',
        isTabHidden ? 'companion-paused' : '',
        isCelebrating ? 'companion-celebrating' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        onClick={handleInteract}
        aria-label={`${companion.name} (${companion.species}) companion — ${behaviourState}: ${moodText}. Click to interact.`}
        title={`${companion.name} (${companion.species}) · ${behaviourState}`}
        className="pointer-events-auto inline-flex items-center justify-center rounded-full p-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 hover:scale-105 active:scale-95 transition-transform duration-150 cursor-pointer bg-transparent"
      >
        <CompanionSvgArtwork
          type={companion.id}
          behaviourState={behaviourState}
          lookOffset={lookOffset}
          size={effectiveCompact ? 38 : 44}
        />
      </button>
    </div>
  );
}
