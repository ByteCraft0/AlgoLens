import { Component, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useMotionPreference } from '../../hooks/useMotionPreference.js';
import { AlgorithmLoadingAnimation } from './AlgorithmLoadingAnimation.jsx';
import { LOADING_TIMING, resolveLoadingVariant } from './loadingRegistry.js';

const NavigationLoadingContext = createContext({
  isNavigating: false,
  startPending: () => () => {},
});

/**
 * Tracks active route/lazy-chunk pending states so top-header NavigationProgress
 * appears strictly when operations exceed the silent threshold (zero fake timers).
 */
export function NavigationLoadingProvider({ children }) {
  const activeTokensRef = useRef(new Set());
  const showTimerRef = useRef(null);
  const [isNavigating, setIsNavigating] = useState(false);

  const clearTimer = () => {
    if (showTimerRef.current !== null) {
      clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const startPending = useCallback((token) => {
    activeTokensRef.current.add(token);
    if (showTimerRef.current === null) {
      showTimerRef.current = setTimeout(() => {
        showTimerRef.current = null;
        if (activeTokensRef.current.size > 0) {
          setIsNavigating(true);
        }
      }, LOADING_TIMING.SILENT_THRESHOLD_MS);
    }

    return () => {
      activeTokensRef.current.delete(token);
      if (activeTokensRef.current.size === 0) {
        clearTimer();
        setIsNavigating(false);
      }
    };
  }, []);

  const value = useMemo(() => ({ isNavigating, startPending }), [isNavigating, startPending]);

  return (
    <NavigationLoadingContext.Provider value={value}>
      {children}
    </NavigationLoadingContext.Provider>
  );
}

export function useNavigationLoading() {
  return useContext(NavigationLoadingContext);
}

/**
 * Non-blocking 2.5px loading indicator anchored along the bottom of the top Header.
 */
export function NavigationProgress() {
  const { isNavigating } = useNavigationLoading();
  if (!isNavigating) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="navigation-progress-bar"
      className="absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden bg-cyan-500/15 pointer-events-none"
    >
      <div className="h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-400 to-indigo-400 algolens-nav-progress" />
    </div>
  );
}

/**
 * Skeleton placeholder matching the 6-section Personal Dashboard layout.
 */
export function DashboardSkeleton() {
  const { shouldAnimate } = useMotionPreference();
  const pulse = shouldAnimate ? 'algolens-skeleton-pulse' : '';

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="dashboard-skeleton"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5"
    >
      <span className="sr-only">Loading personal dashboard...</span>
      {/* Greeting skeleton */}
      <div className={`h-20 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
      {/* Daily progress row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-20 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
        ))}
      </div>
      {/* Continue Learning + Calendar side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-7 h-56 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
        <div className={`lg:col-span-5 h-56 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
      </div>
      {/* Resources row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-24 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
        ))}
      </div>
    </div>
  );
}

/**
 * Skeleton placeholder for Resources, Explore, and My Learning pages.
 */
export function ContentSkeleton() {
  const { shouldAnimate } = useMotionPreference();
  const pulse = shouldAnimate ? 'algolens-skeleton-pulse' : '';

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="content-skeleton"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-4"
    >
      <span className="sr-only">Loading page content...</span>
      <div className={`h-14 w-2/3 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`h-32 rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white ${pulse}`} />
        ))}
      </div>
    </div>
  );
}

/**
 * Intelligent Suspense fallback:
 * - <150ms: silent (zero flicker on cached routes)
 * - 150ms–420ms: activates thin header NavigationProgress
 * - >420ms: renders contextual skeleton or domain-specific algorithm animation
 */
export function ContextualRouteLoader({ variant = null }) {
  const location = useLocation();
  const { startPending } = useNavigationLoading();
  const resolvedVariant = variant || resolveLoadingVariant(location.pathname);
  const [showFullLoader, setShowFullLoader] = useState(false);

  useEffect(() => {
    const token = Symbol(`route-load-${resolvedVariant}`);
    const stopPending = startPending(token);
    const fullTimer = setTimeout(() => {
      setShowFullLoader(true);
    }, LOADING_TIMING.CONTEXTUAL_THRESHOLD_MS);

    return () => {
      clearTimeout(fullTimer);
      stopPending();
    };
  }, [resolvedVariant, startPending]);

  if (!showFullLoader) return null;

  if (resolvedVariant === 'dashboard') return <DashboardSkeleton />;
  if (resolvedVariant === 'resources' || resolvedVariant === 'content') {
    return <ContentSkeleton />;
  }
  return <AlgorithmLoadingAnimation variant={resolvedVariant} />;
}

/**
 * Error boundary for failed lazy chunk imports and route transitions with scoped Retry.
 */
export class LoadingErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unable to load the requested view.',
    };
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onRetry === 'function') {
      this.props.onRetry();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        data-testid="loading-error-fallback"
        className="max-w-lg mx-auto my-12 p-6 rounded-xl border border-rose-500/30 bg-[#161B22] light:bg-white text-center space-y-4 shadow-sm"
      >
        <div className="mx-auto w-10 h-10 rounded-full bg-rose-500/15 flex items-center justify-center text-rose-400 light:text-rose-600">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Module failed to load
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            {this.state.errorMessage}
          </p>
        </div>
        <button
          type="button"
          onClick={this.handleRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold transition-colors algolens-press"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry loading</span>
        </button>
      </div>
    );
  }
}
