import { Suspense, lazy } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AlertTriangle, RefreshCw, LogIn } from 'lucide-react';
import { useOptionalAuth } from '../../hooks/useAuth.js';
import { AppInitializationLoader } from '../loading/AlgorithmLoadingAnimation.jsx';

const LazyPolicyAcceptanceGate = lazy(() =>
  import('./PolicyAcceptanceGate.jsx').then((m) => ({ default: m.PolicyAcceptanceGate }))
);

const POLICY_GATE_EXEMPT_PATHS = new Set([
  '/account/settings',
  '/settings',
  '/account/security',
]);

/**
 * Mandatory route guard for all authenticated AlgoLens workspaces and learning pages.
 * - Never mounts protected children or AppShell while session resolution is pending.
 * - Fails closed when authentication is unavailable or unconfigured (no silent guest fallback).
 * - Preserves intended deep-link return destination across login redirects.
 */
export function ProtectedRoute({ children }) {
  const location = useLocation();
  const {
    isAuthenticated,
    isInitializing,
    authStatus,
    authError,
    configured,
    retrySessionInit,
    policyAcceptanceStatus,
  } = useOptionalAuth();

  if (isInitializing) {
    return (
      <AppInitializationLoader
        status="Initializing AlgoLens"
        detail="Restoring your authenticated session..."
      />
    );
  }

  if (!isAuthenticated && (authStatus === 'unavailable' || !configured)) {
    return (
      <div
        role="alert"
        data-testid="auth-unavailable-screen"
        className="min-h-dvh min-h-screen w-full bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] light:text-slate-900 flex items-center justify-center px-4"
      >
        <div className="max-w-md w-full rounded-2xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 space-y-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-400 light:text-amber-700 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold">Authentication Unavailable</h1>
              <p className="text-xs text-[#8B949E] light:text-slate-600">
                AlgoLens requires an active authenticated session.
              </p>
            </div>
          </div>

          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            {authError ||
              'Unable to initialize the authentication service. Verify your connection or configuration and try again.'}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={retrySessionInit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold transition-colors algolens-press"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#3D444D] light:border-slate-300 bg-[#212830] light:bg-slate-50 text-xs font-medium hover:border-cyan-500/50 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In Page</span>
            </Link>
            <div className="ml-auto flex flex-wrap items-center gap-3 text-xs">
              <Link
                to="/terms"
                className="text-cyan-400 light:text-cyan-700 hover:underline"
              >
                Terms of Use
              </Link>
              <Link
                to="/privacy"
                className="text-cyan-400 light:text-cyan-700 hover:underline"
              >
                Privacy &amp; Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const intended = `${location.pathname || '/dashboard'}${location.search || ''}`;
    const safeReturnTo =
      intended.startsWith('/login') || intended.startsWith('/signup') || intended === '/'
        ? '/dashboard'
        : intended;
    const query = safeReturnTo && safeReturnTo !== '/dashboard'
      ? `?returnTo=${encodeURIComponent(safeReturnTo)}`
      : '';
    return <Navigate to={`/login${query}`} replace />;
  }

  const normalizedPath = (location.pathname || '').replace(/\/+$/, '') || '/';
  const isExemptAccountAction = POLICY_GATE_EXEMPT_PATHS.has(normalizedPath);

  if (
    !isExemptAccountAction &&
    (policyAcceptanceStatus === 'checking' || policyAcceptanceStatus === 'unknown')
  ) {
    // Only wait if AuthProvider is actively checking policy status
    if (policyAcceptanceStatus === 'checking') {
      return (
        <AppInitializationLoader
          status="Verifying Account Policies"
          detail="Checking current eligibility and policy acceptance status..."
        />
      );
    }
  }

  if (
    !isExemptAccountAction &&
    (policyAcceptanceStatus === 'required' || policyAcceptanceStatus === 'error')
  ) {
    return (
      <Suspense
        fallback={
          <AppInitializationLoader
            status="Loading Policy Review"
            detail="Preparing eligibility and policy acknowledgment..."
          />
        }
      >
        <LazyPolicyAcceptanceGate />
      </Suspense>
    );
  }

  return children;
}
