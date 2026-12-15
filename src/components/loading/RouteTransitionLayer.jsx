import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCompanionPreferences } from '../../hooks/useCompanionPreferences.js';
import { useAdaptiveLoading } from '../../loading/AdaptiveLoadingContext.jsx';

const STYLE_CLASS_MAP = {
  fade: 'algolens-route-fade',
  'fade-slide': 'algolens-route-fade-slide',
  'soft-reveal': 'algolens-route-soft-reveal',
};

/**
 * Premium, zero-fake-lag route transition layer.
 * Animates the primary content area (opacity, 14px vertical lift, optional soft reveal)
 * while keeping Sidebar/Header stationary and content immediately interactive.
 * Removes the animation class once settled so no permanent transform stacking context remains.
 */
export function RouteTransitionLayer({ children }) {
  const location = useLocation();
  const {
    routeTransitionsEnabled,
    routeTransitionStyle,
    routeTransitionSpeed,
    routeTransitionDurationMs,
    reducedMotion,
  } = useCompanionPreferences();
  const { snapshot } = useAdaptiveLoading();
  const [transitioning, setTransitioning] = useState(false);

  const hasGenuineLoading = Boolean(snapshot?.activeCount > 0 || snapshot?.isLoading);

  useEffect(() => {
    if (!routeTransitionsEnabled) {
      setTransitioning(false);
      return undefined;
    }

    const duration = reducedMotion ? 110 : routeTransitionDurationMs;
    setTransitioning(true);
    const id = setTimeout(() => {
      setTransitioning(false);
    }, duration);
    return () => clearTimeout(id);
  }, [location.pathname, routeTransitionsEnabled, routeTransitionDurationMs, reducedMotion]);

  const activeStyleClass = !routeTransitionsEnabled
    ? ''
    : reducedMotion
      ? 'algolens-route-reduced'
      : STYLE_CLASS_MAP[routeTransitionStyle] || 'algolens-route-fade-slide';

  const durationMs = !routeTransitionsEnabled
    ? 0
    : reducedMotion
      ? 110
      : routeTransitionDurationMs;

  return (
    <div
      key={location.pathname}
      data-testid="route-transition-layer"
      data-transitioning={transitioning ? 'true' : 'false'}
      data-transition-style={routeTransitionStyle}
      data-transition-speed={routeTransitionSpeed}
      style={{ '--route-transition-ms': `${durationMs}ms` }}
      className={[
        'relative h-full',
        transitioning ? activeStyleClass : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {hasGenuineLoading && routeTransitionsEnabled && (
        <div
          aria-hidden="true"
          data-testid="route-transition-pulse"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] z-30 overflow-hidden bg-cyan-500/10"
        >
          <div className="h-full w-1/2 bg-cyan-400/80 algolens-nav-progress" />
        </div>
      )}
      {children}
    </div>
  );
}
